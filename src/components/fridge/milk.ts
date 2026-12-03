import * as THREE from "three";

/*
  One-quart HDPE milk jug, modelled from the reference photos:
  rounded-square body, short shoulder up to an offset neck, ribbed red cap,
  and a moulded grip at the front-left corner (two pockets leaving a bar between them).

  The label is left blank on purpose; your own label artwork goes on it.
  To add it, put the image in /public (e.g. public/fridge/milk-label.png) and set
  MILK_LABEL_URL below to "/fridge/milk-label.png". The image maps onto the label
  area at a 0.7 : 1 (width : height) ratio.

  Local origin: centre of the base. Label faces +z. Units: metres.
*/
export const MILK_LABEL_URL: string | null = null;

const HW = 0.0425; // half width (x)
const HD = 0.0425; // half depth (z)
const BODY_TOP = 0.19; // where the shoulder starts
const NECK_Y = 0.214;
const NECK_TOP = 0.226;
const NECK_R = 0.0195;
const NECK_OFFSET = new THREE.Vector2(0.006, -0.004); // neck sits a little off-centre (see top view)
const SQUARENESS = 7; // superellipse exponent for the body cross-section

const smooth = (e0: number, e1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Point on a superellipse ("squircle") of half-sizes a, b at angle t. */
function squircle(t: number, a: number, b: number, n: number) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)] as const;
}

/** Surface z of the front face at a given x (used to wrap the label onto it). */
function frontZ(x: number) {
  return HD * Math.max(0, 1 - Math.abs(x / HW) ** SQUARENESS) ** (1 / SQUARENESS);
}

/** Cross-section at height y: half sizes, squareness and centre offset. */
function section(y: number) {
  // small radius at the base so it doesn't look like it was cut off
  const foot = 1 - 0.06 * (1 - smooth(0, 0.008, y));
  if (y <= BODY_TOP) return { a: HW * foot, b: HD * foot, n: SQUARENESS, ox: 0, oz: 0 };
  const t = smooth(BODY_TOP, NECK_Y, y);
  // the shoulder bulges slightly before pulling in, like blow-moulded jugs
  const ease = t ** 1.35;
  return {
    a: THREE.MathUtils.lerp(HW, NECK_R, ease),
    b: THREE.MathUtils.lerp(HD, NECK_R, ease),
    n: THREE.MathUtils.lerp(SQUARENESS, 2, t),
    ox: NECK_OFFSET.x * t,
    oz: NECK_OFFSET.y * t,
  };
}

/** Grip pockets: inward displacement on the front and left faces near their shared corner. */
function gripDepth(face: "front" | "left", along: number, y: number) {
  const depth = 0.019;
  const y0 = 0.118, y1 = 0.184;
  const cy = (y0 + y1) / 2, hy = (y1 - y0) / 2;
  // on the front face "along" is x (pocket spans x ∈ [-0.031, 0.004]);
  // on the left face it's z (pocket spans z ∈ [-0.004, 0.031])
  const c = face === "front" ? -0.0135 : 0.0135;
  const hu = 0.0175;
  const u = (along - c) / hu, v = (y - cy) / hy;
  const d = 1 - (u ** 4 + v ** 4);
  return depth * smooth(0, 0.35, d);
}

function bodyGeometry() {
  const RINGS = 140, SEG = 128;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= RINGS; i++) {
    // denser sampling through the shoulder
    const f = i / RINGS;
    const y = f < 0.75 ? (f / 0.75) * BODY_TOP : BODY_TOP + ((f - 0.75) / 0.25) * (NECK_TOP - BODY_TOP);
    const s = y >= NECK_Y ? { a: NECK_R, b: NECK_R, n: 2, ox: NECK_OFFSET.x, oz: NECK_OFFSET.y } : section(y);
    for (let j = 0; j <= SEG; j++) {
      const t = (j / SEG) * Math.PI * 2;
      let [x, z] = squircle(t, s.a, s.b, s.n);
      if (y < BODY_TOP + 0.004) {
        const c = Math.cos(t), sn = Math.sin(t);
        if (sn > 0.6) z -= gripDepth("front", x, y);
        if (c < -0.6) x += gripDepth("left", z, y);
      }
      pos.push(x + s.ox, y, z + s.oz);
    }
  }
  const row = SEG + 1;
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * row + j, b = a + row;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  // bottom cap (slightly domed inward like a real jug base)
  // separate vertices from the side wall so the base edge shades crisply
  const center = pos.length / 3;
  pos.push(0, 0.004, 0);
  for (let j = 0; j <= SEG; j++) pos.push(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]);
  for (let j = 0; j < SEG; j++) idx.push(center, center + 1 + j, center + 2 + j);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function capGeometry() {
  const r = 0.0215, h = 0.019;
  const g = new THREE.CylinderGeometry(r, r, h, 240, 1);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  // knurled ribs round the side
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > 0.5) continue;
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = r + (Math.cos(a * 60) > 0 ? 0.0006 : -0.0002);
    p.setXYZ(i, Math.cos(a) * k, p.getY(i), Math.sin(a) * k);
  }
  g.computeVertexNormals();
  g.translate(0, h / 2, 0);
  return g;
}

/** Label wrapped onto the flat-ish front face, slightly proud of the plastic. */
function labelGeometry(w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h, 32, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, frontZ(p.getX(i)) + 0.0004);
  g.computeVertexNormals();
  return g;
}

export function buildMilk() {
  const group = new THREE.Group();

  const plastic = new THREE.MeshPhysicalMaterial({
    color: "#f3ebd3", // milk seen through natural HDPE
    roughness: 0.48,
    sheen: 0.4,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color("#ffffff"),
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
  });
  const red = new THREE.MeshPhysicalMaterial({ color: "#d6301f", roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  const label = new THREE.MeshPhysicalMaterial({ color: "#f7f5ef", roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.2 });
  let labelTex: THREE.Texture | null = null;
  if (MILK_LABEL_URL) {
    labelTex = new THREE.TextureLoader().load(MILK_LABEL_URL, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      label.color.set("#ffffff");
      label.map = t;
      label.needsUpdate = true;
    });
  }

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  mesh(bodyGeometry(), plastic);
  // pouring lip / tamper ring under the cap
  const ring = mesh(new THREE.TorusGeometry(NECK_R + 0.0012, 0.0014, 12, 64), plastic, NECK_Y + 0.004);
  ring.rotation.x = Math.PI / 2;
  ring.position.x = NECK_OFFSET.x;
  ring.position.z = NECK_OFFSET.y;
  const cap = mesh(capGeometry(), red, NECK_TOP - 0.006);
  cap.position.x = NECK_OFFSET.x;
  cap.position.z = NECK_OFFSET.y;

  const lw = 0.07, lh = 0.1;
  mesh(labelGeometry(lw, lh), label, 0.016 + lh / 2);

  return {
    group,
    dispose() {
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
      plastic.dispose();
      red.dispose();
      label.dispose();
      labelTex?.dispose();
    },
  };
}
