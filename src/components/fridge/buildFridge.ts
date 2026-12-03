import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { brushedSteel, speckle } from "./textures";

/*
  Compact two-door refrigerator, modelled from the reference photos.
  Units are metres. Floor is y = 0, the cabinet's front face is z = 0,
  and the doors hinge on the right-hand side (viewer's right).
*/

export const W = 0.48; // width
export const D = 0.45; // cabinet depth (doors add ~5 cm)
const FEET = 0.025;
const Y_BOTTOM = FEET;
const Y_TOP = 0.825;
const WALL = 0.032; // insulated wall thickness
const XI = W / 2 - WALL; // inner half-width
const Z_BACK_IN = -D + WALL;
const LINER = 0.003;
const DIV_Y0 = 0.556; // divider between freezer and fridge
const DIV_Y1 = 0.594;
const DOOR_W = W - 0.002;
const SHELL_T = 0.042; // door shell thickness
const GASKET_T = 0.008;
// Hinge pin axis (both doors). Sits just inside the doors' outer corner so the pins
// visibly enter the door top/bottom, and far enough forward that the door clears the cabinet.
const HINGE_X = W / 2 - 0.008;
const HINGE_Z = 0.012;

// Glass shelves in the main compartment
const SHELF_FRONT = -0.13; // set back to clear the deep door bins
const SHELF_LEDGES = [0.405, 0.252]; // moulded ledges in the side walls
// The upper glass shelf has been taken out (to make room for the water pitcher);
// its ledges stay, as on a real fridge with a shelf removed.
const SHELF_YS = [0.252];
const SHELF_T = 0.005;
// Thermostat / light housing (top right of the main compartment)
const HOUSING = { x: XI - 0.05, y: DIV_Y0 - 0.034, z: -0.16, w: 0.085, h: 0.06, d: 0.12 };

/** Freezer compartment floor, for placing items. `front` keeps clear of the freezer door's inner fittings. */
export const FREEZER = {
  floorY: DIV_Y1 + LINER,
  ceiling: Y_TOP - WALL - LINER,
  halfWidth: XI - LINER,
  front: -0.066,
  back: Z_BACK_IN + LINER + 0.01,
};

/** Free space on top of the (remaining) glass shelf, for placing items. */
export const TOP_SHELF = {
  y: SHELF_YS[0] + SHELF_T / 2,
  halfWidth: XI - LINER - 0.01, // inside the moulded shelf ledges
  front: SHELF_FRONT - 0.012, // behind the front trim
  back: Z_BACK_IN + LINER + 0.012,
  ceiling: DIV_Y0 - LINER - 0.004,
  // the housing hangs down into this space; items under it must stay below keepOut.y0
  keepOut: {
    x0: HOUSING.x - HOUSING.w / 2 - 0.03, // includes the dial on its left side
    x1: HOUSING.x + HOUSING.w / 2,
    z0: HOUSING.z - HOUSING.d / 2,
    z1: HOUSING.z + HOUSING.d / 2,
    y0: HOUSING.y - HOUSING.h / 2 - 0.006, // includes the light lens
  },
};

export type Door = {
  pivot: THREE.Group;
  angle: number;
  velocity: number;
  target: number;
  max: number;
};

export type Drawer = {
  group: THREE.Group;
  slide: number; // metres pulled out
  velocity: number;
  target: number;
  max: number;
  dragging: boolean;
};

export type Fridge = {
  root: THREE.Group;
  doors: { fridge: Door; freezer: Door };
  crisper: Drawer;
  /** Empty groups to place items in; they move with the part they belong to. */
  mounts: { rightDoorBin: THREE.Group; topShelf: THREE.Group; canRack: THREE.Group };
  interiorLight: THREE.PointLight;
  lens: THREE.MeshStandardMaterial;
  dispose: () => void;
};

function materials() {
  const steelTex = brushedSteel();
  const paintBump = speckle(512, 150, 90);
  const plasticBump = speckle(512, 160, 30);

  const steel = new THREE.MeshPhysicalMaterial({
    color: "#d2d4d6",
    map: steelTex.color,
    metalness: 1,
    roughness: 0.36,
    roughnessMap: steelTex.rough,
    bumpMap: steelTex.rough,
    bumpScale: 0.35,
    anisotropy: 0.65,
    anisotropyRotation: 0,
  });

  const cabinet = new THREE.MeshPhysicalMaterial({
    color: "#1a1b1d",
    roughness: 0.5,
    bumpMap: paintBump,
    bumpScale: 0.35,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
  });

  const blackPlastic = new THREE.MeshPhysicalMaterial({
    color: "#0b0b0c",
    roughness: 0.3,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });

  const liner = new THREE.MeshPhysicalMaterial({
    color: "#eef0ee",
    roughness: 0.3,
    bumpMap: plasticBump,
    bumpScale: 0.02,
    clearcoat: 0.3,
    clearcoatRoughness: 0.25,
  });

  const rubber = new THREE.MeshPhysicalMaterial({ color: "#26272a", roughness: 0.78 });

  const chrome = new THREE.MeshPhysicalMaterial({ color: "#d6d7d8", metalness: 1, roughness: 0.14 });

  const glass = new THREE.MeshPhysicalMaterial({
    color: "#f2f8f5",
    metalness: 0,
    roughness: 0.03,
    transmission: 1,
    thickness: 0.005,
    ior: 1.5,
    attenuationColor: new THREE.Color("#bfe0d4"),
    attenuationDistance: 0.25,
    specularIntensity: 1,
  });

  const clearPlastic = new THREE.MeshPhysicalMaterial({
    color: "#f7fafb",
    roughness: 0.1,
    transmission: 1,
    thickness: 0.003,
    ior: 1.49,
  });

  const trim = new THREE.MeshPhysicalMaterial({
    color: "#e9ecec",
    roughness: 0.35,
    transmission: 0.45,
    thickness: 0.01,
  });

  const darkScrew = new THREE.MeshPhysicalMaterial({ color: "#2d2e30", metalness: 0.6, roughness: 0.4 });

  const lens = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: new THREE.Color("#f4f7ff"),
    emissiveIntensity: 0,
    roughness: 0.5,
  });

  return {
    steel, cabinet, blackPlastic, liner, rubber, chrome, glass, clearPlastic, trim, darkScrew, lens,
    textures: [steelTex.rough, steelTex.color, paintBump, plasticBump],
  };
}

type Mats = ReturnType<typeof materials>;

function box(w: number, h: number, d: number, r = 0) {
  return r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
}

function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0, y = 0, z = 0,
  shadow = true,
) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function cylinder(r: number, len: number, axis: "x" | "y" | "z" = "y", seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  if (axis === "x") g.rotateZ(Math.PI / 2);
  if (axis === "z") g.rotateX(Math.PI / 2);
  return g;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A rounded rectangular ring (door gasket), extruded along z with soft bevels. */
function gasketGeometry(w: number, h: number, band: number, depth: number) {
  const outer = roundedRect(w, h, 0.012);
  outer.holes.push(roundedRect(w - band * 2, h - band * 2, 0.008));
  const g = new THREE.ExtrudeGeometry(outer, {
    depth: depth - 0.004,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 3,
    curveSegments: 8,
  });
  return g;
}

/* ───────────────────────────── cabinet ───────────────────────────── */

function buildCabinet(m: Mats) {
  const g = new THREE.Group();
  const hIn = Y_TOP - Y_BOTTOM;
  const yMid = (Y_BOTTOM + Y_TOP) / 2;

  // Outer shell (black painted steel)
  add(g, box(WALL, hIn, D, 0.004), m.cabinet, -W / 2 + WALL / 2, yMid, -D / 2);
  add(g, box(WALL, hIn, D, 0.004), m.cabinet, W / 2 - WALL / 2, yMid, -D / 2);
  add(g, box(W, WALL, D, 0.004), m.cabinet, 0, Y_TOP - WALL / 2, -D / 2);
  add(g, box(W, WALL, D, 0.004), m.cabinet, 0, Y_BOTTOM + WALL / 2, -D / 2);
  add(g, box(W - 2 * WALL, hIn - 2 * WALL, WALL), m.cabinet, 0, yMid, -D + WALL / 2);
  // Divider band between compartments (black front face)
  add(g, box(XI * 2, DIV_Y1 - DIV_Y0, D - WALL), m.cabinet, 0, (DIV_Y0 + DIV_Y1) / 2, -(D - WALL) / 2);

  // Little control/screw dots on the divider face (left side in the photo)
  for (const x of [-XI + 0.02, -XI + 0.05, -XI + 0.08]) {
    add(g, cylinder(0.0028, 0.002, "z", 16), m.darkScrew, x, (DIV_Y0 + DIV_Y1) / 2, 0.001);
  }

  // Side louvres (left side, lower front – visible in the 3/4 photo)
  for (let i = 0; i < 3; i++) {
    const l = add(g, box(0.002, 0.004, 0.075, 0.001), m.blackPlastic, -W / 2 - 0.0006, 0.11 + i * 0.06, -0.31);
    l.rotation.x = -0.32;
  }

  // White plastic liners
  linerBox(g, m, DIV_Y1, Y_TOP - WALL, true);
  linerBox(g, m, Y_BOTTOM + WALL, DIV_Y0, false);

  // Freezer back: vertical evaporator ribs
  for (let i = 0; i < 7; i++) {
    const x = -XI + 0.05 + i * ((XI * 2 - 0.1) / 6);
    add(g, box(0.013, Y_TOP - WALL - DIV_Y1 - 0.04, 0.006, 0.003), m.liner, x, (DIV_Y1 + Y_TOP - WALL) / 2, Z_BACK_IN + LINER + 0.003);
  }

  // Fridge compartment fittings
  const yFloor = Y_BOTTOM + WALL + LINER;
  // compressor step at the back bottom
  add(g, box(XI * 2 - 0.002, 0.09, 0.13, 0.006), m.liner, 0, yFloor + 0.045, Z_BACK_IN + 0.065);

  const shelfFront = SHELF_FRONT;
  const shelfDepth = shelfFront - (Z_BACK_IN + LINER + 0.003);
  const shelfZ = shelfFront - shelfDepth / 2;
  for (const y of SHELF_LEDGES) {
    // ledges moulded into the side walls
    for (const s of [-1, 1]) {
      add(g, box(0.01, 0.006, shelfDepth, 0.002), m.liner, s * (XI - LINER - 0.005), y - 0.006, shelfZ);
    }
  }
  for (const y of SHELF_YS) {
    const glass = add(g, box(XI * 2 - 0.012, 0.005, shelfDepth - 0.004, 0.0015), m.glass, 0, y, shelfZ, false);
    glass.renderOrder = 2;
    add(g, box(XI * 2 - 0.008, 0.015, 0.012, 0.003), m.trim, 0, y - 0.003, shelfFront - 0.006);
    add(g, box(XI * 2 - 0.008, 0.012, 0.01, 0.003), m.trim, 0, y - 0.002, Z_BACK_IN + 0.01);
  }

  // Crisper drawer under the lower shelf (slides out along +z)
  const crisper = new THREE.Group();
  g.add(crisper);
  const cw = XI * 2 - 0.02;
  const ch = 0.168;
  const cz0 = -0.285;
  const cz1 = -0.137;
  const cy0 = yFloor + 0.003;
  const crisperFront = new THREE.Shape();
  const nt = 0.2, nb = 0.11, nd = 0.095;
  crisperFront.moveTo(-cw / 2, 0);
  crisperFront.lineTo(cw / 2, 0);
  crisperFront.lineTo(cw / 2, ch);
  crisperFront.lineTo(nt / 2, ch);
  crisperFront.lineTo(nb / 2, ch - nd);
  crisperFront.lineTo(-nb / 2, ch - nd);
  crisperFront.lineTo(-nt / 2, ch);
  crisperFront.lineTo(-cw / 2, ch);
  crisperFront.closePath();
  const front = add(
    crisper,
    new THREE.ExtrudeGeometry(crisperFront, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2 }),
    m.clearPlastic, 0, cy0, cz1 - 0.004, false,
  );
  front.renderOrder = 3;
  const cd = cz1 - cz0;
  for (const s of [-1, 1]) add(crisper, box(0.003, ch * 0.75, cd, 0.001), m.clearPlastic, s * (cw / 2 - 0.0015), cy0 + ch * 0.375, (cz0 + cz1) / 2, false);
  add(crisper, box(cw, 0.003, cd, 0.001), m.clearPlastic, 0, cy0 + 0.0015, (cz0 + cz1) / 2, false);
  add(crisper, box(cw, ch * 0.75, 0.003, 0.001), m.clearPlastic, 0, cy0 + ch * 0.375, cz0, false);

  crisper.traverse((o) => (o.userData.drawer = true));

  // Thermostat / light housing, top-right of the fridge compartment
  const hx = HOUSING.x, hy = HOUSING.y, hz = HOUSING.z;
  add(g, box(0.085, 0.06, 0.12, 0.012), m.liner, hx, hy, hz);
  add(g, cylinder(0.019, 0.02, "x", 32), m.liner, hx - 0.05, hy - 0.004, hz + 0.02);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(g, box(0.004, 0.003, 0.003), m.liner, hx - 0.06, hy - 0.004 + Math.sin(a) * 0.019, hz + 0.02 + Math.cos(a) * 0.019);
  }
  const lens = add(g, box(0.05, 0.004, 0.07, 0.0015), m.lens, hx + 0.005, hy - 0.031, hz, false);
  lens.castShadow = false;

  const light = new THREE.PointLight("#f6f8ff", 0, 1.4, 2);
  light.position.set(hx, hy - 0.05, hz + 0.02);
  // shadows keep the bulb from lighting the freezer through the divider
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.radius = 6;
  light.shadow.camera.near = 0.01;
  light.shadow.bias = -0.003;
  light.shadow.normalBias = 0.004;
  g.add(light);

  // Feet
  for (const x of [-W / 2 + 0.045, W / 2 - 0.045]) {
    for (const z of [-0.04, -D + 0.045]) {
      add(g, cylinder(0.013, FEET, "y", 24), m.blackPlastic, x, FEET / 2, z);
      add(g, cylinder(0.008, FEET + 0.002, "y", 16), m.chrome, x, FEET / 2, z);
    }
  }

  // Hinges (right side): top cap, middle bracket, bottom bracket
  // top: steel bracket screwed to the cabinet top, running forward over the door, under a black cover
  add(g, box(0.03, 0.003, 0.07, 0.001), m.chrome, HINGE_X - 0.006, Y_TOP + 0.0015, HINGE_Z - 0.03);
  add(g, box(0.034, 0.012, 0.078, 0.005), m.blackPlastic, HINGE_X - 0.006, Y_TOP + 0.006, HINGE_Z - 0.03);
  add(g, cylinder(0.0035, 0.008, "y", 16), m.chrome, HINGE_X, Y_TOP - 0.002, HINGE_Z);
  add(g, box(0.05, 0.004, 0.052, 0.0015), m.chrome, W / 2 - 0.028, 0.575, 0.022);
  add(g, cylinder(0.0035, 0.014, "y", 16), m.chrome, HINGE_X, 0.575, HINGE_Z);
  for (const x of [W / 2 - 0.042, W / 2 - 0.028]) add(g, cylinder(0.0025, 0.0045, "y", 12), m.darkScrew, x, 0.5755, 0.006);
  add(g, box(0.032, 0.004, 0.04, 0.0015), m.darkScrew, W / 2 - 0.018, Y_BOTTOM - 0.003, 0.018);
  add(g, cylinder(0.0035, 0.006, "y", 16), m.chrome, HINGE_X, Y_BOTTOM + 0.001, HINGE_Z);

  // Condenser coil + compressor on the back
  const coilZ = -D - 0.014;
  for (let i = 0; i < 12; i++) {
    add(g, cylinder(0.003, W - 0.1, "x", 10), m.blackPlastic, 0, 0.2 + i * 0.045, coilZ);
  }
  for (const x of [-0.15, -0.05, 0.05, 0.15]) add(g, cylinder(0.0012, 0.52, "y", 6), m.blackPlastic, x, 0.445, coilZ - 0.004);
  for (const s of [-1, 1]) add(g, box(0.012, 0.012, 0.014), m.blackPlastic, s * (W / 2 - 0.06), 0.445, coilZ + 0.006);
  const comp = add(g, new THREE.CapsuleGeometry(0.055, 0.06, 8, 24), m.cabinet, 0.08, Y_BOTTOM + 0.08, -D - 0.02);
  comp.rotation.z = Math.PI / 2;
  add(g, cylinder(0.0045, 0.1, "y", 10), m.chrome, -0.02, Y_BOTTOM + 0.1, -D - 0.02);

  return { group: g, light, lens: m.lens, crisper };
}

function linerBox(g: THREE.Group, m: Mats, y0: number, y1: number, isFreezer: boolean) {
  const h = y1 - y0;
  const yc = (y0 + y1) / 2;
  const zFront = -0.003;
  const depth = zFront - Z_BACK_IN;
  const zc = zFront - depth / 2;
  const r = 0.002;
  add(g, box(LINER, h, depth, r), m.liner, -XI + LINER / 2, yc, zc);
  add(g, box(LINER, h, depth, r), m.liner, XI - LINER / 2, yc, zc);
  add(g, box(XI * 2, LINER, depth - 0.02, r), m.liner, 0, y1 - LINER / 2, zc - 0.01);
  add(g, box(XI * 2, LINER, depth - 0.02, r), m.liner, 0, y0 + LINER / 2, zc - 0.01);
  add(g, box(XI * 2, h, LINER, r), m.liner, 0, yc, Z_BACK_IN + LINER / 2);
  // soft coving along the back corners so it doesn't read as flat boxes
  for (const s of [-1, 1]) add(g, cylinder(0.008, h, "y", 12), m.liner, s * (XI - 0.006), yc, Z_BACK_IN + 0.006);
  if (isFreezer) {
    for (const s of [-1, 1]) add(g, cylinder(0.008, XI * 2, "x", 12), m.liner, 0, s < 0 ? y0 + 0.006 : y1 - 0.006, Z_BACK_IN + 0.006);
  }
}

/* ───────────────────────────── doors ───────────────────────────── */

function doorShell(parent: THREE.Group, m: Mats, h: number) {
  // everything here is in door space: x centred on the door, y centred, z = 0 at the cabinet face
  add(parent, gasketGeometry(DOOR_W - 0.008, h - 0.008, 0.021, GASKET_T), m.rubber, 0, 0, 0.0005);
  // inner liner "plug" that sits inside the opening when closed
  add(parent, box(DOOR_W - 0.082, h - 0.082, 0.024, 0.008), m.liner, 0, 0, GASKET_T - 0.012);
  // black inner pan the gasket sits on
  add(parent, box(DOOR_W - 0.004, h - 0.004, 0.006, 0.002), m.blackPlastic, 0, 0, GASKET_T + 0.002);
}

function buildFreezerDoor(m: Mats) {
  const y0 = 0.579, y1 = Y_TOP - 0.002;
  const h = y1 - y0;
  const pivot = new THREE.Group();
  pivot.position.set(HINGE_X, (y0 + y1) / 2, HINGE_Z);
  const door = new THREE.Group();
  door.position.set(W / 2 - HINGE_X - DOOR_W / 2 - 0.001, 0, -HINGE_Z);
  pivot.add(door);

  doorShell(door, m, h);
  const steelH = h - 0.009;
  add(door, box(DOOR_W, steelH, SHELL_T, 0.004), m.steel, 0, (h - steelH) / 2, GASKET_T + SHELL_T / 2);
  // thin black lower edge
  add(door, box(DOOR_W - 0.002, 0.009, SHELL_T - 0.004, 0.002), m.blackPlastic, 0, -h / 2 + 0.0045, GASKET_T + SHELL_T / 2);

  // nylon bushing on the door top where the hinge pin enters
  add(door, cylinder(0.0065, 0.0016, "y", 24), m.blackPlastic, HINGE_X - (W / 2 - DOOR_W / 2 - 0.001), h / 2 + 0.0006, HINGE_Z);

  // inner fittings
  const zIn = GASKET_T - 0.024;
  const dikeD = 0.03;
  for (const s of [-1, 1]) add(door, box(0.024, h - 0.1, dikeD, 0.006), m.liner, s * (DOOR_W / 2 - 0.06), 0, zIn - dikeD / 2);
  add(door, box(DOOR_W - 0.13, 0.022, dikeD, 0.006), m.liner, 0, h / 2 - 0.06, zIn - dikeD / 2);
  // horizontal retaining bar
  add(door, cylinder(0.008, DOOR_W - 0.15, "x", 24), m.liner, 0, -0.045, zIn - 0.034);
  for (const s of [-1, 1]) add(door, box(0.018, 0.026, 0.03, 0.006), m.liner, s * (DOOR_W / 2 - 0.075), -0.045, zIn - 0.02);
  // embossed snowflake badge area
  add(door, box(0.04, 0.026, 0.002, 0.003), m.liner, 0.06, 0.04, zIn - 0.001);

  door.traverse((o) => (o.userData.door = "freezer"));
  return { pivot, angle: 0, velocity: 0, target: 0, max: THREE.MathUtils.degToRad(102) } satisfies Door;
}

function buildFridgeDoor(m: Mats) {
  const y0 = Y_BOTTOM + 0.002, y1 = 0.571;
  const h = y1 - y0;
  const pivot = new THREE.Group();
  pivot.position.set(HINGE_X, (y0 + y1) / 2, HINGE_Z);
  const door = new THREE.Group();
  door.position.set(W / 2 - HINGE_X - DOOR_W / 2 - 0.001, 0, -HINGE_Z);
  pivot.add(door);

  doorShell(door, m, h);

  // Steel front, stopping short of the black handle lip on top
  const lipEnd = 0.026, lipMid = 0.035;
  const steelH = h - lipEnd;
  add(door, box(DOOR_W, steelH, SHELL_T, 0.004), m.steel, 0, -h / 2 + steelH / 2, GASKET_T + SHELL_T / 2);

  // Black handle lip: lower edge dips gently to a point in the middle
  const lip = new THREE.Shape();
  const hw = DOOR_W / 2;
  lip.moveTo(-hw + 0.004, 0);
  lip.lineTo(hw - 0.004, 0);
  lip.quadraticCurveTo(hw, 0, hw, -0.004);
  lip.lineTo(hw, -lipEnd);
  lip.lineTo(0, -lipMid);
  lip.lineTo(-hw, -lipEnd);
  lip.lineTo(-hw, -0.004);
  lip.quadraticCurveTo(-hw, 0, -hw + 0.004, 0);
  const lipGeo = new THREE.ExtrudeGeometry(lip, {
    depth: SHELL_T - 0.002,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0018,
    bevelSegments: 4,
  });
  add(door, lipGeo, m.blackPlastic, 0, h / 2 - 0.0018, GASKET_T + 0.0025);
  // finger recess on top of the lip
  add(door, box(DOOR_W - 0.06, 0.003, 0.016, 0.0012), m.rubber, 0, h / 2 + 0.0004, GASKET_T + SHELL_T - 0.016);

  // ── Inner door fittings, modelled on the reference photos ──────────────────────
  // Seen with the door open: top shelf with a wire rail across the full width; below it a
  // wire can rack on the left and a tall, deep bottle space on the right with a low wire
  // retainer; a moulded divider between them; a deep tapered wall along the outer edge;
  // and a bottom shelf. In door space "seen-right" is -x (the edge away from the hinge).
  const zIn = GASKET_T - 0.024; // back face of the liner plug
  const dd = 0.05; // depth of the shallow hinge-side wall and top wall
  const DR = 0.105; // depth of the bottle space / bottom shelf
  const DT = 0.07; // top shelf depth (kept shallow: it passes the thermostat housing when shut)
  const innerW = DOOR_W - 0.12;
  const ts = 0.165; // top shelf height
  const yb = -h / 2 + 0.06; // bottom shelf height

  // As the door opens, its far edge swings towards the cabinet's left wall. A point at depth z
  // only clears that wall if it's within reach of the hinge, so the deep outer wall is tapered
  // (as real door liners are). xMin(z) is the furthest-out a point at that depth may sit.
  const reach = HINGE_X + (XI - LINER) - 0.004;
  const xMin = (z: number) => HINGE_X - Math.sqrt(reach * reach - (HINGE_Z - z) ** 2);
  const xEdge = -(innerW / 2 + 0.026);
  const outerWallX = (d: number) => Math.max(xEdge, xMin(zIn - d));
  const xIn = (d: number) => outerWallX(d) + 0.012; // inner face of the outer wall

  // hinge-side wall (shallow) and top wall
  add(door, box(0.026, h - 0.1, dd, 0.008), m.liner, innerW / 2 + 0.013, 0, zIn - dd / 2);
  add(door, box(innerW, 0.026, dd, 0.008), m.liner, 0, h / 2 - 0.063, zIn - dd / 2);

  // deep outer wall: tapered profile (x, depth) extruded up the door
  const wall = new THREE.Shape();
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const d = (i / N) * DR;
    if (i === 0) wall.moveTo(outerWallX(d), d);
    else wall.lineTo(outerWallX(d), d);
  }
  for (let i = N; i >= 0; i--) {
    const d = (i / N) * DR;
    wall.lineTo(outerWallX(d) + 0.012, d);
  }
  wall.closePath();
  const wallH = h - 0.1;
  const wallGeo = new THREE.ExtrudeGeometry(wall, {
    depth: wallH, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 3,
  });
  // shape (x, depth) + extrusion → door space: x stays, extrusion runs up y, depth goes to -z
  // ((X, Y, Z) → (X, Z, -Y) is a proper rotation, so normals/winding stay valid)
  {
    const p = wallGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
      p.setXYZ(i, X, Z - wallH / 2, zIn - Y);
    }
    wallGeo.computeVertexNormals();
  }
  add(door, wallGeo, m.liner);

  // white-coated wire with rounded bends
  const wireMat = m.liner;
  const wire = (pts: [number, number, number][], r = 0.0026) => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    const v = pts.map((q) => new THREE.Vector3(...q));
    const bend = 0.008;
    let start = v[0].clone();
    for (let i = 1; i < v.length; i++) {
      const a = v[i], next = v[i + 1];
      if (!next) {
        path.add(new THREE.LineCurve3(start, a));
        break;
      }
      const inDir = a.clone().sub(v[i - 1]).normalize();
      const outDir = next.clone().sub(a).normalize();
      const p0 = a.clone().addScaledVector(inDir, -bend);
      const p1 = a.clone().addScaledVector(outDir, bend);
      path.add(new THREE.LineCurve3(start, p0));
      path.add(new THREE.QuadraticBezierCurve3(p0, a.clone(), p1));
      start = p1;
    }
    const segs = Math.max(16, Math.round(path.getLength() / 0.004));
    return add(door, new THREE.TubeGeometry(path, segs, r, 8, false), wireMat);
  };

  // top shelf: floor, small lip, wire rail hooked into the side walls
  const tsX0 = xIn(DT), tsX1 = innerW / 2;
  add(door, box(tsX1 - tsX0, 0.008, DT, 0.003), m.liner, (tsX0 + tsX1) / 2, ts, zIn - DT / 2);
  add(door, box(tsX1 - tsX0, 0.012, 0.005, 0.002), m.liner, (tsX0 + tsX1) / 2, ts + 0.008, zIn - DT + 0.0025);
  const railY = ts + 0.042, railZ = zIn - DT + 0.004;
  wire([
    [tsX0, railY + 0.01, zIn - 0.025],
    [tsX0 + 0.012, railY, railZ],
    [tsX1 - 0.012, railY, railZ],
    [tsX1, railY + 0.01, zIn - 0.025],
  ]);

  // bottom shelf with a low lip
  const bsX0 = xIn(DR), bsX1 = innerW / 2;
  add(door, box(bsX1 - bsX0, 0.008, DR, 0.003), m.liner, (bsX0 + bsX1) / 2, yb, zIn - DR / 2);
  add(door, box(bsX1 - bsX0, 0.028, 0.005, 0.002), m.liner, (bsX0 + bsX1) / 2, yb + 0.016, zIn - DR + 0.0025);

  // moulded divider between the can rack and the bottle space
  const divX = 0.02;
  add(door, box(0.016, ts - yb, DR, 0.006), m.liner, divX, (ts + yb) / 2, zIn - DR / 2);

  // bottle space (seen-right): low bent-wire retainer across the front
  const bX0 = xIn(DR), bX1 = divX - 0.008;
  const retY = yb + 0.1, retZ = zIn - DR + 0.004;
  wire([
    [bX0 + 0.002, retY + 0.012, zIn - DR + 0.04],
    [bX0 + 0.012, retY, retZ],
    [bX1 - 0.006, retY, retZ],
    [bX1, retY + 0.012, zIn - DR + 0.04],
  ]);
  // mount point for items standing in the bottle space (origin = shelf top, centre; +z faces out)
  const rightBin = new THREE.Group();
  rightBin.position.set((bX0 + bX1) / 2, yb + 0.004, zIn - DR / 2 + 0.006);
  rightBin.rotation.y = Math.PI;
  door.add(rightBin);

  // can rack (seen-left): two bent-wire side frames plus cross wires holding cans on their sides
  const cX0 = divX + 0.03, cX1 = innerW / 2 - 0.022;
  const cz = zIn - 0.088;
  const cy0 = yb + 0.022, cy1 = yb + 0.28;
  for (const x of [cX0, cX1]) {
    wire([
      [x, cy0, zIn - 0.003],
      [x, cy0, cz],
      [x, cy1, cz],
      [x, cy1 + 0.02, zIn - 0.03],
      [x, cy1 + 0.02, zIn - 0.003],
    ]);
  }
  for (const y of [cy0, cy0 + 0.13, cy1]) wire([[cX0, y, cz], [cX1, y, cz]]);
  // mount point for cans lying in the rack: origin on the bottom shelf, centred in the
  // compartment, at the cans' axis depth; +z faces out of the door. Cans lie along x.
  const canRack = new THREE.Group();
  canRack.position.set((divX + 0.008 + innerW / 2) / 2, yb + 0.004, zIn - 0.052);
  canRack.rotation.y = Math.PI;
  door.add(canRack);

  door.traverse((o) => (o.userData.door = "fridge"));
  const door_: Door = { pivot, angle: 0, velocity: 0, target: 0, max: THREE.MathUtils.degToRad(108) };
  return { door: door_, rightBin, canRack };
}

export function buildFridge(): Fridge {
  const m = materials();
  const root = new THREE.Group();
  const cab = buildCabinet(m);
  root.add(cab.group);
  const freezer = buildFreezerDoor(m);
  const { door: fridge, rightBin, canRack } = buildFridgeDoor(m);
  root.add(freezer.pivot, fridge.pivot);
  // centre the cabinet footprint on the origin
  root.position.z = D / 2 - 0.02;

  return {
    root,
    doors: { fridge, freezer },
    crisper: { group: cab.crisper, slide: 0, velocity: 0, target: 0, max: 0.16, dragging: false },
    mounts: { rightDoorBin: rightBin, topShelf: cab.group, canRack },
    interiorLight: cab.light,
    lens: cab.lens,
    dispose() {
      root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
      Object.values(m).forEach((v) => {
        if (v instanceof THREE.Material) v.dispose();
      });
      m.textures.forEach((t) => t.dispose());
    },
  };
}
