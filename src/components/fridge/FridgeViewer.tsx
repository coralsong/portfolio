"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildFridge, type Door, type Drawer } from "./buildFridge";
import { buildGroceryBags } from "./groceryBags";
import { buildMilk } from "./milk";
import { buildYogurts } from "./yogurts";
import { buildIceCream } from "./iceCream";
import { buildCans, buildKimchi, buildPitcher, shelfPlacements } from "./groceries";
import { FREEZER } from "./buildFridge";
import type { FridgeItem } from "./items";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Api = { toggle: () => void; setAuto: (on: boolean) => void };

/** Product-photography style environment: grey sweep plus a few big softboxes. */
function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(12, 48, 24),
    new THREE.MeshBasicMaterial({ color: "#9a9b9d", side: THREE.BackSide }),
  );
  env.add(room);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshBasicMaterial({ color: "#c9c9c7" }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.2;
  env.add(floor);

  const softbox = (w: number, h: number, intensity: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(intensity), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0.5, 0);
    env.add(m);
  };
  softbox(3.2, 3.6, 5, [-3.2, 2.4, 3.4]); // key, front-left
  softbox(0.9, 4.5, 6, [3.8, 1.8, 1.2]); // strip, right
  softbox(4, 4, 3, [0, 6, 0.5]); // overhead
  softbox(1.4, 3, 2.5, [-2, 1.5, -4]); // rim

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.025);
  pmrem.dispose();
  env.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  });
  return rt;
}

function stepDoor(d: Door, dt: number) {
  // Damped spring towards the target angle, with a soft bounce off the seal when it shuts.
  const k = 13; // lower = slower swing
  const c = 2 * Math.sqrt(k) * 0.82;
  d.velocity += (k * (d.target - d.angle) - c * d.velocity) * dt;
  d.angle += d.velocity * dt;
  if (d.angle < 0) {
    d.angle = 0;
    if (d.velocity < 0) d.velocity = -d.velocity * 0.18;
  }
  if (d.angle > d.max) {
    d.angle = d.max;
    if (d.velocity > 0) d.velocity = -d.velocity * 0.15;
  }
  d.pivot.rotation.y = d.angle;
}

function stepDrawer(dr: Drawer, doorAngle: number, dt: number) {
  // The drawer can only come out once the fridge door has swung clear of it;
  // if the door closes while it's out, the door pushes it back in.
  const allowed = dr.max * THREE.MathUtils.clamp((doorAngle - 1.0) / 0.45, 0, 1);
  if (dr.target > allowed) dr.target = allowed;
  if (!dr.dragging) {
    const k = 70;
    const c = 2 * Math.sqrt(k);
    dr.velocity += (k * (dr.target - dr.slide) - c * dr.velocity) * dt;
    dr.slide += dr.velocity * dt;
  }
  dr.slide = THREE.MathUtils.clamp(dr.slide, 0, allowed);
  dr.group.position.z = dr.slide;
}

type Hover = { item: FridgeItem; x: number; y: number } | null;

export default function FridgeViewer({ items, name }: { items: FridgeItem[]; name: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [hover, setHover] = useState<Hover>(null);
  // read through refs so the 3D scene is only built once
  const itemsRef = useRef(items);
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);
  const api = useRef<Api | null>(null);
  const [auto, setAuto] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = mount.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    // Two quality levels: while anything moves (orbit, zoom, doors) we draw a cheaper frame,
    // and once it all settles we draw one full-quality frame. On an M1 Retina screen the full
    // frame costs ~70ms (mostly 4x MSAA + ambient occlusion at 2x), the motion frame ~12ms.
    const STILL_DPR = Math.min(Math.max(1, window.devicePixelRatio), 2);
    // motion resolution; stepped down automatically if the GPU still can't keep up
    const MOTION_DPR = [1.5, 1.25, 1].filter((s) => s <= STILL_DPR);
    if (MOTION_DPR.length === 0) MOTION_DPR.push(1);
    let motionIndex = 0;
    renderer.setPixelRatio(STILL_DPR);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Shadows only change when something in the scene moves (not when the camera orbits),
    // so they're re-rendered on demand rather than every frame.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    // The glass shelves / clear plastic are refracting a blurry background anyway.
    renderer.transmissionResolutionScale = 0.5;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f3f3f1");
    const envRT = studioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.9;

    const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
    camera.position.set(-1.15, 1.0, 2.05);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.08, 0.4, 0.05);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.rotateSpeed = 1.6; // drag to orbit
    controls.zoomSpeed = 0.7;
    controls.minDistance = 0.9;
    controls.maxDistance = 4;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();
    const BASE_DISTANCE = camera.position.distanceTo(controls.target);

    // Key light for crisp contact shadows
    const key = new THREE.DirectionalLight("#ffffff", 1.6);
    key.position.set(-0.7, 4.2, 1.8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -1.5;
    key.shadow.camera.right = 1.5;
    key.shadow.camera.top = 1.5;
    key.shadow.camera.bottom = -1.5;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 6;
    key.shadow.radius = 14;
    key.shadow.blurSamples = 24;
    key.shadow.bias = -0.0002;
    key.shadow.normalBias = 0.004;
    scene.add(key);

    // Seamless studio sweep: a bowl whose floor curves up into the walls, so there's no horizon line.
    const profile: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
    const R = 3.2, C = 1.6;
    profile.push(new THREE.Vector2(R, 0));
    for (let i = 1; i <= 16; i++) {
      const a = (i / 16) * (Math.PI / 2);
      profile.push(new THREE.Vector2(R + Math.sin(a) * C, C - Math.cos(a) * C));
    }
    profile.push(new THREE.Vector2(R + C, 8));
    const floor = new THREE.Mesh(
      new THREE.LatheGeometry(profile, 96),
      new THREE.MeshStandardMaterial({ color: "#f3f3f1", roughness: 0.95, side: THREE.DoubleSide }),
    );
    floor.receiveShadow = true;
    scene.add(floor);

    // Soft contact shadow right under the cabinet (what grounds a product shot)
    const cs = document.createElement("canvas");
    cs.width = cs.height = 128;
    const cg = cs.getContext("2d")!;
    const grd = cg.createRadialGradient(64, 64, 10, 64, 64, 64);
    grd.addColorStop(0, "rgba(0,0,0,0.55)");
    grd.addColorStop(0.55, "rgba(0,0,0,0.25)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    cg.fillStyle = grd;
    cg.fillRect(0, 0, 128, 128);
    const contactTex = new THREE.CanvasTexture(cs);
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.74),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, toneMapped: false }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(0, 0.0015, -0.01);
    scene.add(contact);

    const fridge = buildFridge();
    scene.add(fridge.root);
    const doors = [fridge.doors.fridge, fridge.doors.freezer];
    const drawer = fridge.crisper;

    // Items in the fridge (they ride along with the door/drawer they sit in)
    const milk = buildMilk();
    fridge.mounts.rightDoorBin.add(milk.group);
    milk.group.traverse((o) => (o.userData.door = "fridge")); // clicking the milk works the door

    // Yogurt cups on the top shelf: one per artwork; clicking one opens its page
    const yogurts = buildYogurts(itemsRef.current.filter((i) => i.kind !== "icecream"));
    fridge.mounts.topShelf.add(yogurts.group);

    // Ice cream pint in the freezer, left of centre (room for more next to it), turned a
    // little towards the usual viewpoint
    // Groceries: kimchi and water pitcher on the shelf, soda cans in the door's can rack
    const place = shelfPlacements();
    const kimchi = buildKimchi();
    kimchi.group.position.set(place.kimchi.x, place.kimchi.y, place.kimchi.z);
    kimchi.group.rotation.y = place.kimchi.ry;
    const pitcher = buildPitcher();
    pitcher.group.position.set(place.pitcher.x, place.pitcher.y, place.pitcher.z);
    pitcher.group.rotation.y = place.pitcher.ry;
    fridge.mounts.topShelf.add(kimchi.group, pitcher.group);
    const cans = buildCans(["rootbeer", "rootbeer", "grape", "grape"]);
    fridge.mounts.canRack.add(cans.group);
    cans.group.traverse((o) => (o.userData.door = "fridge")); // clicking a can works the door

    const iceItem = itemsRef.current.find((i) => i.kind === "icecream");
    const iceCream = iceItem ? buildIceCream(iceItem) : null;
    if (iceCream) {
      iceCream.group.position.set(-0.085, FREEZER.floorY, FREEZER.front - 0.06);
      iceCream.group.rotation.y = -0.35;
      fridge.mounts.topShelf.add(iceCream.group);
    }

    // Empty grocery bags on the right of the fridge (placeholders for future projects)
    const bags = buildGroceryBags();
    bags.group.position.z = fridge.root.position.z;
    scene.add(bags.group);

    // Post-processing: scene render → ambient occlusion → tone mapping
    const makeComposer = (motion: boolean) => {
      // the still frame gets MSAA; the motion frame skips it and does AO at half resolution
      const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: motion ? 0 : 4 });
      const composer = new EffectComposer(renderer, target);
      composer.addPass(new RenderPass(scene, camera));
      const gtao = new GTAOPass(scene, camera, 1, 1);
      gtao.updateGtaoMaterial({ radius: 0.22, distanceExponent: 1.3, thickness: 1, scale: 1.2, samples: motion ? 8 : 16 });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: motion ? 2 : 3, samples: motion ? 8 : 24 });
      gtao.blendIntensity = 0.85;
      if (motion) {
        const setSize = gtao.setSize.bind(gtao);
        gtao.setSize = (w: number, h: number) => setSize(Math.round(w / 2), Math.round(h / 2));
      }
      composer.addPass(gtao);
      composer.addPass(new OutputPass());
      return { composer, gtao, target };
    };
    const still = makeComposer(false);
    const moving = makeComposer(true);

    let dirty = true; // something changed and the frame needs rendering
    const resize = () => {
      dirty = true;
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h);
      still.composer.setPixelRatio(STILL_DPR);
      still.composer.setSize(w, h);
      moving.composer.setPixelRatio(MOTION_DPR[motionIndex]);
      moving.composer.setSize(w, h);
      camera.aspect = w / h;
      // pull back on tall/narrow screens so the fridge and its open doors fit
      // (part by moving back, the rest by widening the lens, so we stay inside the backdrop)
      const fit = Math.max(1, 1.5 / camera.aspect);
      const back = Math.min(fit, 1.5);
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      offset.setLength(BASE_DISTANCE * back);
      camera.position.copy(controls.target).add(offset);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(14)) * (fit / back)));
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    // ── animation ────────────────────────────────────────────────────
    // ?open shows the fridge with both doors open and stops the loop
    const startOpen = new URLSearchParams(window.location.search).has("open");
    let autoplay = !startOpen;
    if (startOpen) {
      doors.forEach((d) => (d.target = d.angle = d.max));
      queueMicrotask(() => setAuto(false));
      if (new URLSearchParams(window.location.search).has("drawer")) drawer.target = drawer.slide = drawer.max;
    }
    let cycle = 0;
    const CYCLE = 9;
    const schedule: [number, Door, boolean][] = [
      [0.3, fridge.doors.fridge, true],
      [0.75, fridge.doors.freezer, true],
      [4.4, fridge.doors.freezer, false],
      [4.9, fridge.doors.fridge, false],
    ];
    const setDoor = (d: Door, open: boolean) => (d.target = open ? d.max : 0);

    api.current = {
      toggle() {
        autoplay = false;
        const open = doors.some((d) => d.target > 0);
        setDoor(fridge.doors.fridge, !open);
        setTimeout(() => setDoor(fridge.doors.freezer, !open), open ? 0 : 350);
      },
      setAuto(on) {
        autoplay = on;
        cycle = 0;
      },
    };

    // click a door to open/close it; drag (or click) the crisper drawer to slide it
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    const castFrom = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
    };
    const pick = (e: PointerEvent) => {
      castFrom(e);
      const hit = raycaster.intersectObject(fridge.root, true)[0];
      if (!hit) return null;
      return {
        item: hit.object.userData.item as FridgeItem | undefined,
        door: hit.object.userData.door as "fridge" | "freezer" | undefined,
        drawer: hit.object.userData.drawer === true,
        point: hit.point,
      };
    };
    const dragPlane = new THREE.Plane();
    const planeHit = new THREE.Vector3();
    let drag: { startZ: number; startSlide: number } | null = null;

    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
      const hit = pick(e);
      if (hit?.drawer) {
        // drag along the drawer's runners: intersect a horizontal plane at the grab height
        dragPlane.set(new THREE.Vector3(0, 1, 0), -hit.point.y);
        drag = { startZ: hit.point.z, startSlide: drawer.slide };
        drawer.dragging = true;
        drawer.velocity = 0;
        e.stopImmediatePropagation(); // keep OrbitControls from starting an orbit
        renderer.domElement.setPointerCapture(e.pointerId);
        renderer.domElement.style.cursor = "grabbing";
        autoplay = false;
        setAuto(false);
      }
    };
    const onUp = (e: PointerEvent) => {
      const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : Infinity;
      if (drag) {
        drag = null;
        drawer.dragging = false;
        // a click (no drag) toggles it fully open/closed; a drag leaves it where you let go
        drawer.target = moved <= 5 ? (drawer.slide > drawer.max / 2 ? 0 : drawer.max) : drawer.slide;
        renderer.domElement.style.cursor = "grab";
        return;
      }
      if (moved > 5) return;
      const hit = pick(e);
      if (hit?.item) {
        if (hit.item.href) routerRef.current.push(hit.item.href);
        return;
      }
      if (!hit?.door) return;
      const d = fridge.doors[hit.door];
      setDoor(d, d.target === 0);
      autoplay = false;
      setAuto(false);
    };
    const onMove = (e: PointerEvent) => {
      if (drag) {
        castFrom(e);
        if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
          drawer.slide = THREE.MathUtils.clamp(drag.startSlide + (planeHit.z - drag.startZ), 0, drawer.max);
          drawer.target = drawer.slide;
        }
        return;
      }
      if (e.buttons) return;
      const hit = pick(e);
      renderer.domElement.style.cursor = hit?.item?.href || hit?.door ? "pointer" : "grab";
      if (hit?.item) {
        const r = renderer.domElement.getBoundingClientRect();
        setHover({ item: hit.item, x: e.clientX - r.left, y: e.clientY - r.top });
      } else setHover(null);
    };
    // capture phase so this runs before OrbitControls' own pointerdown listener
    renderer.domElement.addEventListener("pointerdown", onDown, { capture: true });
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointermove", onMove);

    const clock = new THREE.Clock();
    let lightLevel = 0;
    let first = true;
    // Moving state from the last frame, to tell whether anything needs re-rendering.
    let lastPose = "";
    // frame-time monitor for adaptive motion resolution
    let slowFrames = 0;
    let sampledFrames = 0;
    let renderedLast = false;
    let lastChange = 0;
    let stillPending = false;
    renderer.setAnimationLoop(() => {
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 1 / 30);

      if (autoplay) {
        const prev = cycle;
        cycle = (cycle + dt) % CYCLE;
        for (const [t, d, open] of schedule) {
          if ((prev < t && cycle >= t) || (cycle < prev && (t > prev || t <= cycle))) setDoor(d, open);
        }
      }
      doors.forEach((d) => stepDoor(d, dt));
      stepDrawer(drawer, fridge.doors.fridge.angle, dt);

      // interior light switches on as soon as the fridge door cracks open
      const on = fridge.doors.fridge.angle > 0.05 ? 1 : 0;
      lightLevel += (on - lightLevel) * Math.min(1, dt * 30);
      fridge.interiorLight.intensity = lightLevel * 0.32;
      fridge.lens.emissiveIntensity = lightLevel * 2.2;

      const pose = `${fridge.doors.fridge.angle.toFixed(5)}|${fridge.doors.freezer.angle.toFixed(5)}|${drawer.slide.toFixed(5)}|${lightLevel.toFixed(3)}`;
      if (pose !== lastPose) {
        lastPose = pose;
        renderer.shadowMap.needsUpdate = true;
        dirty = true;
      }
      if (controls.update()) dirty = true;

      // Adaptive motion resolution: if consecutive motion frames keep missing ~45fps, step the
      // pixel ratio down (never back up, to avoid flicker between levels).
      if (renderedLast && dirty && rawDt < 0.25) {
        sampledFrames++;
        if (rawDt > 1 / 45) slowFrames++;
        if (sampledFrames >= 40) {
          if (slowFrames > 24 && motionIndex < MOTION_DPR.length - 1) {
            motionIndex++;
            resize();
          }
          sampledFrames = slowFrames = 0;
        }
      }

      const now = performance.now();
      renderedLast = dirty;
      if (dirty) {
        dirty = false;
        lastChange = now;
        stillPending = true;
        (first ? still : moving).composer.render();
        if (first) stillPending = false;
      } else if (stillPending && now - lastChange > 150) {
        // everything has settled: one sharp, fully anti-aliased frame
        stillPending = false;
        still.composer.render();
      } else return; // nothing changed: skip the frame entirely
      if (first) {
        first = false;
        setReady(true);
      }
    });

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown, { capture: true });
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointermove", onMove);
      controls.dispose();
      fridge.dispose();
      bags.dispose();
      milk.dispose();
      yogurts.dispose();
      iceCream?.dispose();
      kimchi.dispose();
      pitcher.dispose();
      cans.dispose();
      envRT.dispose();
      for (const c of [still, moving]) {
        c.composer.dispose();
        c.gtao.dispose();
        c.target.dispose();
      }
      contact.geometry.dispose();
      contact.material.dispose();
      contactTex.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-[#f3f3f1] text-sm text-black">
      <div ref={mount} className="absolute inset-0" />
      {!ready && <p className="absolute inset-0 grid place-items-center text-black/60">Loading…</p>}
      {/* same header as the rest of the site */}
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-baseline justify-between p-4 md:p-6">
        <Link href="/" className="pointer-events-auto font-medium">
          {name}
        </Link>
        <nav className="pointer-events-auto flex gap-4">
          <Link href="/" className="hover:underline underline-offset-2">Work</Link>
          <Link href="/about" className="hover:underline underline-offset-2">About</Link>
          <Link href="/fridge/archive" className="hover:underline underline-offset-2">Archive</Link>
        </nav>
      </header>
      {hover && (
        <div
          className="pointer-events-none absolute bg-white px-2 py-1 leading-snug shadow-sm"
          style={{ left: hover.x + 14, top: hover.y + 14 }}
        >
          <p className="font-medium">{hover.item.title}</p>
          <p className="text-black/60">{hover.item.href ? hover.item.subtitle ?? "View artwork" : "Coming soon (add artworks in the Studio)"}</p>
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-4 sm:flex-row sm:items-end sm:justify-between md:p-6">
        <div className="text-black/60">
          <p className="mb-2">Open the fridge and click an item to see the artwork. Drag the crisper drawer to pull it out. Drag elsewhere to look around.</p>
          <p>© {name}</p>
        </div>
        <div className="pointer-events-auto flex gap-4">
          <button className="hover:underline underline-offset-2" onClick={() => {
              setAuto(false);
              api.current?.toggle();
            }}>
            Open / Close
          </button>
          <button
            className="hover:underline underline-offset-2"
            onClick={() => {
              const next = !auto;
              setAuto(next);
              api.current?.setAuto(next);
            }}
          >
            Auto: {auto ? "on" : "off"}
          </button>
        </div>
      </div>
    </div>
  );
}
