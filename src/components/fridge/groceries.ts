import * as THREE from "three";
import { TOP_SHELF } from "./buildFridge";
import { YOGURT_COLUMN } from "./yogurts";

/*
  Everyday groceries (no brands), modelled on the reference photos:
    • a clear kimchi container with a yellow-rimmed lid  – on the glass shelf, front middle
    • a water-filter pitcher (clear jug, white reservoir/lid/handle) – on the glass shelf, back right
    • 12 oz soda cans – two root beer, two grape – lying in the door's can rack
  Units: metres. Each builder returns a group whose origin is the centre of its base.
*/

export const SANS = `"Akzidenz-Grotesk Pro", "Akzidenz-Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif`;
const SERIF = `Georgia, "Times New Roman", serif`;

export type Built = { group: THREE.Group; dispose: () => void };

export function tracker() {
  const disposables: { dispose: () => void }[] = [];
  return {
    keep<T extends { dispose: () => void }>(x: T) {
      disposables.push(x);
      return x;
    },
    disposeAll() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Point on a superellipse ("squircle") of half-sizes a × b. */
export function squircle(t: number, a: number, b: number, n: number): [number, number] {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)];
}

type Section = { y: number; a: number; b: number; n: number; ox?: number };

/** Lofts superellipse cross-sections into a tube; optionally closes the bottom and/or top. */
export function loft(sections: Section[], { seg = 72, bottom = false, top = false } = {}) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const row = seg + 1;
  sections.forEach((s, i) => {
    for (let j = 0; j <= seg; j++) {
      const [x, z] = squircle((j / seg) * Math.PI * 2, s.a, s.b, s.n);
      pos.push(x + (s.ox ?? 0), s.y, z);
      uv.push(j / seg, i / (sections.length - 1));
    }
  });
  for (let i = 0; i < sections.length - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * row + j, b = a + row;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const cap = (s: Section, up: boolean) => {
    const c = pos.length / 3;
    pos.push(s.ox ?? 0, s.y, 0);
    uv.push(0.5, 0.5);
    for (let j = 0; j <= seg; j++) {
      const [x, z] = squircle((j / seg) * Math.PI * 2, s.a, s.b, s.n);
      pos.push(x + (s.ox ?? 0), s.y, z);
      uv.push(0.5 + x / (2 * s.a), 0.5 + z / (2 * s.b));
    }
    for (let j = 0; j < seg; j++) idx.push(...(up ? [c, c + 2 + j, c + 1 + j] : [c, c + 1 + j, c + 2 + j]));
  };
  if (bottom) cap(sections[0], false);
  if (top) cap(sections[sections.length - 1], true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ───────────────────────── kimchi container ───────────────────────── */

function kimchiTexture() {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = "#b8361b";
    g.fillRect(0, 0, 512, 512);
    // pale cabbage ribs with red seasoning on them
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * 512, y = Math.random() * 512;
      const len = 40 + Math.random() * 90, w = 8 + Math.random() * 14, a = Math.random() * Math.PI;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      const grd = g.createLinearGradient(0, -w, 0, w);
      grd.addColorStop(0, "rgba(242,196,140,0.9)");
      grd.addColorStop(0.5, "rgba(231,150,92,0.85)");
      grd.addColorStop(1, "rgba(196,70,34,0.6)");
      g.fillStyle = grd;
      g.beginPath();
      g.ellipse(0, 0, len / 2, w / 2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    // chilli flakes and scallion bits
    for (let i = 0; i < 900; i++) {
      g.fillStyle = Math.random() < 0.85 ? `rgba(${120 + Math.random() * 60},20,10,0.8)` : "rgba(90,140,60,0.8)";
      g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    // glossy brine
    g.fillStyle = "rgba(255,120,60,0.08)";
    g.fillRect(0, 0, 512, 512);
  });
}

export function buildKimchi(): Built {
  const t = tracker();
  const group = new THREE.Group();
  const L = 0.095, W = 0.062, H = 0.092; // half length, half width, height

  const clear = t.keep(
    new THREE.MeshPhysicalMaterial({ color: "#f4f8f8", roughness: 0.02, transmission: 1, thickness: 0.0015, ior: 1.49 }),
  );
  const lidYellow = t.keep(new THREE.MeshPhysicalMaterial({ color: "#f2b81d", roughness: 0.35, clearcoat: 0.3 }));
  const kimchiTex = t.keep(kimchiTexture());
  kimchiTex.wrapS = kimchiTex.wrapT = THREE.RepeatWrapping;
  const kimchi = t.keep(new THREE.MeshPhysicalMaterial({ map: kimchiTex, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 }));

  // slightly tapered clear tub, open at the top
  const tub = t.keep(
    loft(
      [
        { y: 0, a: L - 0.006, b: W - 0.006, n: 7 },
        { y: 0.004, a: L - 0.003, b: W - 0.003, n: 7 },
        { y: H, a: L, b: W, n: 7 },
      ],
      { bottom: true },
    ),
  );
  mesh(group, tub, clear, false).renderOrder = 3;

  // kimchi filling: sides plus a lumpy top surface
  const fillH = 0.062;
  const fillSides = t.keep(
    loft(
      [
        { y: 0.003, a: L - 0.008, b: W - 0.008, n: 7 },
        { y: fillH, a: L - 0.004, b: W - 0.004, n: 7 },
      ],
      { bottom: true },
    ),
  );
  mesh(group, fillSides, kimchi);
  const topGeo = t.keep(new THREE.PlaneGeometry((L - 0.004) * 2, (W - 0.004) * 2, 40, 28));
  topGeo.rotateX(-Math.PI / 2);
  const p = topGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const edge = Math.min(1, (1 - Math.abs(x) / L) * 6, (1 - Math.abs(z) / W) * 6);
    const lump = Math.sin(x * 140) * Math.cos(z * 120) * 0.004 + Math.sin(x * 60 + z * 90) * 0.005 + Math.cos(x * 230 - z * 70) * 0.002;
    p.setY(i, fillH + Math.max(0, edge) * (0.006 + lump));
  }
  topGeo.computeVertexNormals();
  mesh(group, topGeo, kimchi);

  // lid: clear panel with a yellow frame and a fold-down yellow handle loop
  const lidY = H + 0.001;
  const lid = t.keep(
    loft(
      [
        { y: lidY, a: L + 0.004, b: W + 0.004, n: 7 },
        { y: lidY + 0.008, a: L + 0.004, b: W + 0.004, n: 7 },
      ],
      { bottom: true, top: true },
    ),
  );
  mesh(group, lid, clear, false).renderOrder = 4;
  const frameShape = new THREE.Shape();
  const outer = Array.from({ length: 73 }, (_, j) => squircle((j / 72) * Math.PI * 2, L + 0.005, W + 0.005, 7));
  frameShape.setFromPoints(outer.map(([x, z]) => new THREE.Vector2(x, z)));
  const hole = new THREE.Path();
  hole.setFromPoints(
    Array.from({ length: 73 }, (_, j) => squircle((j / 72) * Math.PI * 2, L - 0.012, W - 0.012, 7)).map(
      ([x, z]) => new THREE.Vector2(x, z),
    ),
  );
  frameShape.holes.push(hole);
  const frame = t.keep(new THREE.ExtrudeGeometry(frameShape, { depth: 0.006, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }));
  frame.rotateX(Math.PI / 2);
  frame.translate(0, lidY + 0.0105, 0);
  mesh(group, frame, lidYellow);
  // handle loop lying flat on the lid
  const loopShape = new THREE.Shape();
  const lo = Array.from({ length: 49 }, (_, j) => squircle((j / 48) * Math.PI * 2, 0.06, 0.028, 6));
  loopShape.setFromPoints(lo.map(([x, z]) => new THREE.Vector2(x, z)));
  const li = new THREE.Path();
  li.setFromPoints(Array.from({ length: 49 }, (_, j) => squircle((j / 48) * Math.PI * 2, 0.052, 0.02, 6)).map(([x, z]) => new THREE.Vector2(x, z)));
  loopShape.holes.push(li);
  const loop = t.keep(new THREE.ExtrudeGeometry(loopShape, { depth: 0.003, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 2 }));
  loop.rotateX(Math.PI / 2);
  loop.translate(0, lidY + 0.0125, 0);
  mesh(group, loop, lidYellow);
  // side latches
  for (const s of [-1, 1]) {
    const latch = t.keep(new THREE.BoxGeometry(0.05, 0.016, 0.004));
    latch.translate(0, lidY + 0.0, s * (W + 0.006));
    mesh(group, latch, lidYellow);
  }

  return { group, dispose: t.disposeAll };
}

/* ───────────────────────── water-filter pitcher ───────────────────────── */

export const PITCHER = { halfLength: 0.1, handleReach: 0.052, halfWidth: 0.056, height: 0.258 };

export function buildPitcher(): Built {
  const t = tracker();
  const group = new THREE.Group();
  const { height: H } = PITCHER;

  const clear = t.keep(
    new THREE.MeshPhysicalMaterial({ color: "#f6fafb", roughness: 0.04, transmission: 1, thickness: 0.004, ior: 1.5, specularIntensity: 1 }),
  );
  const white = t.keep(new THREE.MeshPhysicalMaterial({ color: "#f3f4f3", roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.2 }));
  const water = t.keep(
    new THREE.MeshPhysicalMaterial({
      color: "#e8f3f6", roughness: 0.02, transmission: 1, thickness: 0.05, ior: 1.33,
      attenuationColor: new THREE.Color("#b9dde6"), attenuationDistance: 0.4,
    }),
  );
  const display = t.keep(new THREE.MeshPhysicalMaterial({ color: "#8fa3a8", roughness: 0.25, clearcoat: 0.6 }));

  // clear jug: oval-ish, wider at the top, spout end at -x
  const body = (inset: number, y0: number, y1: number, steps = 10) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const f = i / steps;
      const y = y0 + (y1 - y0) * f;
      const g = y / H;
      return {
        y,
        a: 0.084 + 0.016 * g - inset,
        b: 0.046 + 0.01 * g - inset,
        n: 4.2,
        ox: -0.006 * g, // leans slightly towards the spout
      };
    });
  const jug = t.keep(loft([{ y: 0, a: 0.08, b: 0.042, n: 4.2 }, ...body(0, 0.006, H - 0.03)], { seg: 96, bottom: true }));
  mesh(group, jug, clear, false).renderOrder = 3;

  // water in the bottom ~40 %
  const w = t.keep(loft(body(0.004, 0.004, 0.1, 4), { seg: 96, bottom: true, top: true }));
  mesh(group, w, water, false).renderOrder = 2;

  // white reservoir hanging in the top, with the filter cartridge below it
  const res = t.keep(loft(body(0.004, H - 0.105, H - 0.028, 6), { seg: 96, bottom: true }));
  mesh(group, res, white);
  const filter = t.keep(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 40));
  filter.translate(-0.012, H - 0.15, 0);
  mesh(group, filter, white);
  const filterCap = t.keep(new THREE.CylinderGeometry(0.02, 0.024, 0.008, 40));
  filterCap.translate(-0.012, H - 0.199, 0);
  mesh(group, filterCap, white);

  // lid: shallow dome with a filter-life display and a flip cover over the fill opening
  const lidTop = H - 0.03;
  const lid = t.keep(
    loft(
      [
        { y: lidTop, a: 0.1, b: 0.056, n: 4.2, ox: -0.0055 },
        { y: lidTop + 0.022, a: 0.098, b: 0.054, n: 4.2, ox: -0.0055 },
        { y: lidTop + 0.028, a: 0.086, b: 0.046, n: 3.6, ox: -0.0055 },
      ],
      { seg: 96, top: true },
    ),
  );
  mesh(group, lid, white);
  const disp = t.keep(new THREE.BoxGeometry(0.03, 0.002, 0.016));
  disp.translate(-0.01, lidTop + 0.0285, 0);
  mesh(group, disp, display);
  const flap = t.keep(loft([{ y: lidTop + 0.027, a: 0.022, b: 0.03, n: 3, ox: 0.07 }, { y: lidTop + 0.034, a: 0.018, b: 0.026, n: 3, ox: 0.072 }], { seg: 48, top: true }));
  mesh(group, flap, white);

  // handle loop on the +x end
  const path = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.09, H - 0.04, 0),
      new THREE.Vector3(0.13, H - 0.045, 0),
      new THREE.Vector3(0.146, H - 0.08, 0),
      new THREE.Vector3(0.146, 0.1, 0),
      new THREE.Vector3(0.13, 0.072, 0),
      new THREE.Vector3(0.088, 0.066, 0),
    ],
    false,
    "centripetal",
  );
  const handle = t.keep(new THREE.TubeGeometry(path, 80, 0.011, 16, false));
  handle.scale(1, 1, 1.35);
  mesh(group, handle, white);

  return { group, dispose: t.disposeAll };
}

/* ───────────────────────── soda cans ───────────────────────── */

const CAN = { r: 0.033, h: 0.1225 };

/** Draw in "label space": X runs along the can (bottom → top), Y around it, front at Y = W/2. */
function canTexture(draw: (g: CanvasRenderingContext2D, L: number, W: number) => void) {
  const L = 470, W = 1024;
  return canvasTex(W, L, (g) => {
    g.setTransform(0, -1, 1, 0, 0, L); // canvas x = Y, canvas y = L − X
    draw(g, L, W);
  });
}

function rootBeerLabel() {
  return canTexture((g, L, W) => {
    // wooden barrel staves running along the can
    const staves = ["#6b4a33", "#7a5639", "#5f412c", "#735033", "#664630"];
    for (let i = 0; i < 18; i++) {
      g.fillStyle = staves[i % staves.length];
      g.fillRect(0, (i * W) / 18, L, W / 18 + 1);
      g.strokeStyle = "rgba(30,18,10,0.6)";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, (i * W) / 18);
      g.lineTo(L, (i * W) / 18);
      g.stroke();
    }
    for (let i = 0; i < 500; i++) {
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? "40,25,15" : "150,110,80"},0.25)`;
      g.lineWidth = 1;
      const y = Math.random() * W, x = Math.random() * L;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 30 + Math.random() * 120, y + (Math.random() - 0.5) * 3);
      g.stroke();
    }
    // metal hoop with rivets near the bottom
    g.fillStyle = "#8a7356";
    g.fillRect(40, 0, 34, W);
    g.fillStyle = "#c9b08a";
    for (let y = 30; y < W; y += 110) {
      g.beginPath();
      g.arc(57, y, 9, 0, Math.PI * 2);
      g.fill();
    }
    // foam spilling over the top
    g.fillStyle = "#e6c9a2";
    g.beginPath();
    g.moveTo(L, 0);
    for (let y = 0; y <= W; y += 10) g.lineTo(L - 70 - Math.sin(y / 60) * 22 - Math.sin(y / 17) * 6, y);
    g.lineTo(L, W);
    g.closePath();
    g.fill();
    for (let i = 0; i < 300; i++) {
      g.fillStyle = "rgba(255,245,225,0.5)";
      g.beginPath();
      g.arc(L - Math.random() * 70, Math.random() * W, 1 + Math.random() * 4, 0, Math.PI * 2);
      g.fill();
    }
    // oval badge on the front, long axis along the can
    const cx = L * 0.5, cy = W / 2;
    g.save();
    g.translate(cx, cy);
    g.rotate(-0.25);
    g.fillStyle = "#c46a1e";
    g.beginPath();
    g.ellipse(0, 0, 190, 115, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#4a2716";
    g.beginPath();
    g.ellipse(0, 0, 180, 106, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f7f3ec";
    g.beginPath();
    g.ellipse(0, 0, 168, 96, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#cf3b26";
    g.lineWidth = 12;
    g.beginPath();
    g.ellipse(0, 0, 150, 80, 0, 0.3, Math.PI * 1.1);
    g.stroke();
    g.fillStyle = "#4a2716";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 64px ${SERIF}`;
    g.fillText("ROOT", 0, -26);
    g.fillText("BEER", 0, 40);
    g.restore();
  });
}

function grapeLabel() {
  return canTexture((g, L, W) => {
    const bg = g.createLinearGradient(0, 0, 0, W);
    bg.addColorStop(0, "#3c1a6e");
    bg.addColorStop(0.5, "#6a2fa3");
    bg.addColorStop(1, "#3c1a6e");
    g.fillStyle = bg;
    g.fillRect(0, 0, L, W);
    // diagonal light streaks
    for (let i = 0; i < 6; i++) {
      g.fillStyle = "rgba(190,140,255,0.12)";
      g.beginPath();
      const y = i * 190;
      g.moveTo(0, y);
      g.lineTo(L, y + 120);
      g.lineTo(L, y + 170);
      g.lineTo(0, y + 50);
      g.fill();
    }
    // grape clusters with leaves
    const cluster = (x: number, y: number, s: number) => {
      g.fillStyle = "#5bb04a";
      g.beginPath();
      g.ellipse(x + s * 1.6, y - s * 0.6, s * 0.9, s * 0.5, 0.6, 0, Math.PI * 2);
      g.fill();
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c <= 3 - r; c++) {
          const gx = x + (3 - r) * s * 0.55 - s * 0.6, gy = y - (3 - r) * s * 0.3 + c * s * 0.62 - ((3 - r) * s * 0.31);
          const grd = g.createRadialGradient(gx - s * 0.1, gy - s * 0.1, 1, gx, gy, s * 0.34);
          grd.addColorStop(0, "#d3a6ff");
          grd.addColorStop(0.5, "#8a3fd0");
          grd.addColorStop(1, "#4a1a80");
          g.fillStyle = grd;
          g.beginPath();
          g.arc(gx, gy, s * 0.32, 0, Math.PI * 2);
          g.fill();
        }
      }
    };
    cluster(L * 0.2, W / 2 + 170, 46);
    cluster(L * 0.72, W / 2 - 230, 38);
    cluster(L * 0.15, W / 2 - 330, 30);
    // name
    g.save();
    g.translate(L * 0.55, W / 2);
    g.rotate(-0.12);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `italic 800 86px ${SANS}`;
    g.fillText("Grape", 0, -10);
    g.font = `700 30px ${SANS}`;
    g.fillStyle = "#e9d8ff";
    g.fillText("SPARKLING SODA", 0, 58);
    g.restore();
  });
}

function canGeometries() {
  const { r, h } = CAN;
  // printed straight wall (UV v: bottom → top)
  const wall = new THREE.LatheGeometry([new THREE.Vector2(r, 0.011), new THREE.Vector2(r, h - 0.016)], 64);
  // bare aluminium: bottom dome taper, neck taper and rim, and the top lid
  const lower = new THREE.LatheGeometry(
    [new THREE.Vector2(0.004, 0.006), new THREE.Vector2(0.022, 0.004), new THREE.Vector2(0.025, 0), new THREE.Vector2(0.027, 0.0005), new THREE.Vector2(r, 0.011)],
    64,
  );
  const upper = new THREE.LatheGeometry(
    [
      new THREE.Vector2(r, h - 0.016),
      new THREE.Vector2(0.0285, h - 0.005),
      new THREE.Vector2(0.027, h - 0.001),
      new THREE.Vector2(0.0272, h),
      new THREE.Vector2(0.0258, h - 0.0008),
      new THREE.Vector2(0.0252, h - 0.004),
      new THREE.Vector2(0, h - 0.004),
    ],
    64,
  );
  const tab = new THREE.BoxGeometry(0.016, 0.001, 0.01);
  tab.translate(0, h - 0.0035, 0.006);
  return { wall, lower, upper, tab };
}

export function buildCans(kinds: ("rootbeer" | "grape")[]): Built {
  const t = tracker();
  const group = new THREE.Group();
  const geo = canGeometries();
  Object.values(geo).forEach((g) => t.keep(g));
  const metal = t.keep(new THREE.MeshPhysicalMaterial({ color: "#d5d7d9", metalness: 1, roughness: 0.22 }));
  const labels = {
    rootbeer: t.keep(new THREE.MeshPhysicalMaterial({ map: t.keep(rootBeerLabel()), metalness: 0.35, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 })),
    grape: t.keep(new THREE.MeshPhysicalMaterial({ map: t.keep(grapeLabel()), metalness: 0.35, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 })),
  };

  kinds.forEach((kind, i) => {
    const can = new THREE.Group();
    const wall = mesh(can, geo.wall, labels[kind]);
    wall.rotation.y = Math.PI; // print front (u = 0.5) to +z
    mesh(can, geo.lower, metal);
    mesh(can, geo.upper, metal);
    mesh(can, geo.tab, metal);
    // lie the can on its side along x, centred, then stack upwards
    const holder = new THREE.Group();
    can.position.y = -CAN.h / 2;
    holder.add(can);
    holder.rotation.z = -Math.PI / 2;
    holder.rotation.x = (((i * 7919) % 13) / 13 - 0.5) * 0.5; // each can rolled a little differently
    holder.position.y = CAN.r + i * (CAN.r * 2 + 0.001);
    group.add(holder);
  });
  return { group, dispose: t.disposeAll };
}

/* ───────────────────────── placement ───────────────────────── */

/** Positions (in the cabinet's space) for the groceries on the glass shelf. */
export function shelfPlacements() {
  const { y, halfWidth, front, back } = TOP_SHELF;
  return {
    // pitcher at the back right, long side facing out, handle to the right
    pitcher: { x: halfWidth - PITCHER.halfLength - PITCHER.handleReach - 0.004, y, z: back + PITCHER.halfWidth + 0.004, ry: 0 },
    // kimchi at the front, between the yogurt column and the right wall
    kimchi: { x: (YOGURT_COLUMN.right + halfWidth) / 2 - 0.004, y, z: front - 0.07, ry: 0.04 },
  };
}
