import * as THREE from "three";

/*
  Empty kraft-paper grocery bags that stand beside the fridge.
  They are deliberately empty: future projects (modelled as grocery items) go in here.
  Each bag's local origin is the centre of its base; +z is its front face.
*/

function kraftTextures() {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#b8956c";
  g.fillRect(0, 0, size, size);
  // mottled tone
  for (let i = 0; i < 260; i++) {
    const r = 20 + Math.random() * 120;
    const x = Math.random() * size, y = Math.random() * size;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const light = Math.random() < 0.5;
    grd.addColorStop(0, light ? "rgba(205,175,140,0.07)" : "rgba(150,115,80,0.07)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // paper fibres
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const a = Math.random() * Math.PI;
    const l = 2 + Math.random() * 7;
    const v = Math.random() < 0.5 ? "rgba(125,95,62,0.16)" : "rgba(215,190,160,0.14)";
    g.strokeStyle = v;
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  // bump: fine grain
  const b = document.createElement("canvas");
  b.width = b.height = 512;
  const bg = b.getContext("2d")!;
  const img = bg.createImageData(512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 128 + (Math.random() - 0.5) * 90;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  bg.putImageData(img, 0, 0);
  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

/** Smooth pseudo-random field for gentle paper crumple. */
function crumpleField(seed: number) {
  const waves = Array.from({ length: 7 }, (_, i) => ({
    fx: (2 + Math.random() * 9) * (1 + i * 0.4),
    fy: (2 + Math.random() * 9) * (1 + i * 0.4),
    p: Math.random() * Math.PI * 2 + seed,
    a: 1 / (1 + i * 0.9),
  }));
  return (u: number, v: number) => waves.reduce((s, w) => s + Math.sin(u * w.fx + v * w.fy + w.p) * w.a, 0) / 3;
}

/** A flat panel (w × h) with crumple, a top hem and optional vertical gusset crease. */
function panel(w: number, h: number, opts: { gusset?: boolean; amp: number; seed: number }) {
  const geo = new THREE.PlaneGeometry(w, h, opts.gusset ? 32 : 24, 40);
  geo.translate(0, h / 2, 0);
  const f = crumpleField(opts.seed);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const u = x / w + 0.5, v = y / h;
    let z = f(u, v) * opts.amp * (0.3 + v * 0.7); // more wrinkle near the open top
    // horizontal fold lines near the bottom (where the bag was flat-packed)
    z += -Math.exp(-(((v - 0.12) / 0.012) ** 2)) * 0.0025;
    if (opts.gusset) {
      // side panels fold inward along the middle, more so towards the top
      z -= (1 - Math.abs(u * 2 - 1)) * (0.006 + v * 0.012);
    }
    // slight outward bow in the middle of wide panels
    z += Math.sin(u * Math.PI) * 0.004 * (opts.gusset ? 0 : 1);
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  // keep texel density similar across panels of different sizes
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 2.2, uv.getY(i) * h * 2.2);
  return geo;
}

/** Flat paper strip handle: an inverted U standing up from the top edge. */
function handleGeometry(span: number, rise: number, below: number) {
  const pts = [
    new THREE.Vector3(-span / 2, -below, 0),
    new THREE.Vector3(-span / 2, rise * 0.55, 0),
    new THREE.Vector3(-span / 2 + 0.01, rise * 0.95, 0),
    new THREE.Vector3(0, rise, 0),
    new THREE.Vector3(span / 2 - 0.01, rise * 0.95, 0),
    new THREE.Vector3(span / 2, rise * 0.55, 0),
    new THREE.Vector3(span / 2, -below, 0),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const strip = new THREE.Shape();
  const sw = 0.022, st = 0.0012;
  strip.moveTo(-st / 2, -sw / 2);
  strip.lineTo(st / 2, -sw / 2);
  strip.lineTo(st / 2, sw / 2);
  strip.lineTo(-st / 2, sw / 2);
  strip.closePath();
  return new THREE.ExtrudeGeometry(strip, { steps: 80, bevelEnabled: false, extrudePath: curve });
}

type BagSpec = { w: number; d: number; h: number; handles: boolean; seed: number };

function buildBag(spec: BagSpec, mat: THREE.Material) {
  const { w, d, h } = spec;
  const bag = new THREE.Group();
  const mesh = (geo: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    bag.add(m);
    return m;
  };

  const amp = 0.006;
  const front = mesh(panel(w, h, { amp, seed: spec.seed }));
  front.position.z = d / 2;
  const back = mesh(panel(w, h, { amp, seed: spec.seed + 1 }));
  back.position.z = -d / 2;
  back.rotation.y = Math.PI;
  for (const s of [-1, 1]) {
    const side = mesh(panel(d, h, { amp: amp * 0.8, gusset: true, seed: spec.seed + 2 + s }));
    side.position.x = (s * w) / 2;
    side.rotation.y = (s * Math.PI) / 2;
  }
  const bottom = mesh(new THREE.PlaneGeometry(w, d));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.002;

  // folded-over hem inside the top edge (a second layer of paper)
  const hemH = 0.035;
  for (const [pw, z, ry] of [
    [w, d / 2 - 0.0025, Math.PI],
    [w, -d / 2 + 0.0025, 0],
  ] as const) {
    const hem = mesh(new THREE.PlaneGeometry(pw - 0.004, hemH));
    hem.position.set(0, h - hemH / 2 - 0.001, z);
    hem.rotation.y = ry;
  }

  if (spec.handles) {
    for (const s of [-1, 1]) {
      const hgeo = handleGeometry(w * 0.42, 0.1, 0.07);
      const handle = mesh(hgeo);
      handle.position.set(0, h, s * (d / 2 - 0.004));
      // glued reinforcement patch inside the panel
      const patch = mesh(new THREE.PlaneGeometry(w * 0.62, 0.06));
      patch.position.set(0, h - 0.045, s * (d / 2 - 0.003));
      patch.rotation.y = s > 0 ? Math.PI : 0;
    }
  }
  return bag;
}

export function buildGroceryBags() {
  const { map, bump } = kraftTextures();
  const mat = new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.6,
    roughness: 0.92,
    sheen: 0.25,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color("#e8cfae"),
    side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  const specs: (BagSpec & { x: number; z: number; ry: number })[] = [
    // one bag beside the fridge's right wall, turned ~20° off square so it looks set down casually.
    // Its footprint stays behind the arc the doors swing through and clear of the side wall.
    { w: 0.3, d: 0.17, h: 0.4, handles: true, seed: 1, x: 0.43, z: -0.24, ry: Math.PI / 2 + 0.35 },
  ];
  for (const s of specs) {
    const bag = buildBag(s, mat);
    bag.position.set(s.x, 0, s.z);
    bag.rotation.y = s.ry;
    group.add(bag);
  }

  return {
    group,
    dispose() {
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
      mat.dispose();
      map.dispose();
      bump.dispose();
    },
  };
}
