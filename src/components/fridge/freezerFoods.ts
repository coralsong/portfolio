import * as THREE from "three";
import { FREEZER } from "./buildFridge";
import { PINT_RADIUS } from "./iceCream";
import { SANS, canvasTex, loft, mesh, tracker, type Built } from "./groceries";
import type { FridgeItem } from "./items";

/*
  Freezer foods (no brands; the artwork's title goes where the product name would be):
    • an açaí bowl: clear cup of purple açaí with granola, strawberries, banana, coconut and a
      chocolate drizzle, under a clear dome lid, with a round sticker label
    • a stack of frozen meal trays: black tray in a white card sleeve with a plate picture
  Packaging is kept plain on purpose. Units: metres; each group's origin is the centre of its base.
*/

/** Shrinks the font until `text` fits in `maxW` px. */
function fit(g: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight: string, family = SANS) {
  let s = size;
  do g.font = `${weight} ${s}px ${family}`;
  while (g.measureText(text).width > maxW && --s > 8);
}

/** Tiny deterministic random so the toppings look the same on every visit. */
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

const frost = (m: THREE.MeshPhysicalMaterial) => {
  m.sheen = 0.3;
  m.sheenRoughness = 0.8;
  m.sheenColor = new THREE.Color("#ffffff");
  return m;
};

/* ───────────────────────── açaí bowl ───────────────────────── */

const CUP = { h: 0.062, rBot: 0.046, rTop: 0.058 };
export const ACAI_RADIUS = CUP.rTop + 0.004; // incl. the lid's flange
const cupR = (y: number) => CUP.rBot + ((CUP.rTop - CUP.rBot) * y) / CUP.h;

function stickerTexture(item: FridgeItem) {
  return canvasTex(512, 512, (g) => {
    const c = 256;
    g.fillStyle = "#fbfaf6";
    g.beginPath();
    g.arc(c, c, 250, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#3b2a33";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(c, c, 232, 0, Math.PI * 2);
    g.stroke();
    // a little bowl drawing
    g.fillStyle = "#5b2140";
    g.beginPath();
    g.arc(c, c + 70, 70, 0, Math.PI);
    g.fill();
    g.fillStyle = "#c9a36a";
    g.fillRect(c - 72, c + 58, 144, 14);
    g.fillStyle = "#3b2a33";
    g.textAlign = "center";
    g.textBaseline = "middle";
    fit(g, item.title, 360, 64, "700");
    g.fillText(item.title, c, c - 60);
    if (item.subtitle) {
      fit(g, item.subtitle, 300, 34, "400");
      g.fillText(item.subtitle, c, c + 5);
    }
  });
}

function granolaTexture() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#c79b5c";
    g.fillRect(0, 0, 256, 256);
    const r = seeded(11);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(120,78,36,0.7)" : "rgba(236,206,150,0.8)";
      g.fillRect(r() * 256, r() * 256, 2 + r() * 5, 2 + r() * 5);
    }
  });
}

export function buildAcai(item: FridgeItem): Built {
  const t = tracker();
  const group = new THREE.Group();
  const rand = seeded(5);

  // thin PET: plain transparency + glossy reflections keeps the food behind it sharp
  // (refractive transmission blurred it)
  const clear = t.keep(
    new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide }),
  );
  const acai = t.keep(frost(new THREE.MeshPhysicalMaterial({ color: "#4a1830", roughness: 0.6 })));
  const granolaTex = t.keep(granolaTexture());
  const granola = t.keep(new THREE.MeshStandardMaterial({ map: granolaTex, roughness: 0.85 }));
  const strawberry = t.keep(new THREE.MeshPhysicalMaterial({ color: "#c42a2a", roughness: 0.4, clearcoat: 0.5 }));
  const strawberryCut = t.keep(new THREE.MeshStandardMaterial({ color: "#f07a74", roughness: 0.6 }));
  const banana = t.keep(new THREE.MeshStandardMaterial({ color: "#f3e7c2", roughness: 0.55 }));
  const coconut = t.keep(new THREE.MeshStandardMaterial({ color: "#fbfaf6", roughness: 0.7 }));
  const chocolate = t.keep(new THREE.MeshPhysicalMaterial({ color: "#4a2a1a", roughness: 0.3, clearcoat: 0.8 }));
  const stickerTex = t.keep(stickerTexture(item));
  const sticker = t.keep(new THREE.MeshStandardMaterial({ map: stickerTex, alphaTest: 0.5, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));

  // clear cup with a rolled rim (rendered after its contents so they show through)
  const cupGeo = t.keep(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0.001),
        new THREE.Vector2(CUP.rBot - 0.004, 0.001),
        new THREE.Vector2(CUP.rBot - 0.001, 0),
        new THREE.Vector2(CUP.rBot, 0.003),
        new THREE.Vector2(CUP.rTop, CUP.h),
        new THREE.Vector2(CUP.rTop + 0.0025, CUP.h + 0.001),
      ],
      96,
    ),
  );
  mesh(group, cupGeo, clear, false).renderOrder = 3;

  // açaí filling up to just under the granola
  const fillH = 0.05;
  const fill = t.keep(
    new THREE.LatheGeometry([new THREE.Vector2(0, 0.002), new THREE.Vector2(cupR(0.002) - 0.001, 0.002), new THREE.Vector2(cupR(fillH) - 0.001, fillH), new THREE.Vector2(0, fillH)], 72),
  );
  mesh(group, fill, acai);

  // granola heaped on the back half, against the cup wall
  const lump = t.keep(new THREE.DodecahedronGeometry(0.0055, 0));
  for (let i = 0; i < 46; i++) {
    const a = Math.PI * (0.9 + rand() * 1.2); // back half (−z side)
    const r = (0.25 + rand() * 0.7) * (CUP.rTop - 0.008);
    const m = mesh(group, lump, granola);
    m.position.set(Math.cos(a) * r, fillH + 0.002 + rand() * 0.008, Math.sin(a) * r);
    m.scale.setScalar(0.6 + rand() * 0.7);
    m.rotation.set(rand() * 6, rand() * 6, rand() * 6);
  }

  // strawberry halves on the left, cut side up and tilted
  const berry = t.keep(new THREE.SphereGeometry(0.011, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2));
  berry.scale(1, 1.5, 0.8);
  const berryCut = t.keep(new THREE.CircleGeometry(0.011, 20));
  berryCut.rotateX(-Math.PI / 2);
  berryCut.scale(1, 1, 0.8);
  for (const [x, z, ry] of [[-0.032, 0.012, 0.4], [-0.03, -0.012, -0.5], [-0.012, 0.028, 1.4]]) {
    const b = new THREE.Group();
    mesh(b, berry, strawberry);
    mesh(b, berryCut, strawberryCut);
    b.rotation.set(Math.PI, ry, 0.5); // dome up-side down then tipped so the cut face shows
    b.position.set(x, fillH + 0.012, z);
    group.add(b);
  }

  // banana slices fanned on the right
  const slice = t.keep(new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 24));
  for (let i = 0; i < 4; i++) {
    const m = mesh(group, slice, banana);
    m.position.set(0.018 + i * 0.008, fillH + 0.012 - i * 0.001, 0.012 - i * 0.012);
    m.rotation.set(0.5, 0, -0.5);
  }

  // coconut flakes in the middle
  const flake = t.keep(new THREE.BoxGeometry(0.012, 0.0008, 0.004));
  for (let i = 0; i < 18; i++) {
    const m = mesh(group, flake, coconut);
    m.position.set((rand() - 0.5) * 0.03, fillH + 0.016 + rand() * 0.006, (rand() - 0.5) * 0.03);
    m.rotation.set(rand() * 1.2, rand() * 6, rand() * 1.2);
  }

  // chocolate drizzle zig-zagging across the top
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const x = (u - 0.5) * 0.085;
    const z = Math.sin(u * Math.PI * 5) * 0.03 * Math.sin(u * Math.PI);
    pts.push(new THREE.Vector3(x, fillH + 0.019 + Math.sin(u * Math.PI) * 0.004, z));
  }
  const drizzle = t.keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.0018, 8, false));
  mesh(group, drizzle, chocolate);

  // round sticker on the front of the cup
  const sH = 0.04, sY = 0.03;
  const arc = sH / cupR(sY);
  const stickerGeo = t.keep(new THREE.CylinderGeometry(cupR(sY + sH / 2) + 0.0006, cupR(sY - sH / 2) + 0.0006, sH, 24, 1, true, -arc / 2, arc));
  stickerGeo.translate(0, sY, 0);
  mesh(group, stickerGeo, sticker, false).renderOrder = 4;

  // clear dome lid snapped over the rim
  const y0 = CUP.h;
  const lidGeo = t.keep(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(CUP.rTop - 0.001, y0 - 0.004),
        new THREE.Vector2(CUP.rTop + 0.004, y0 - 0.003),
        new THREE.Vector2(CUP.rTop + 0.004, y0 + 0.003),
        new THREE.Vector2(CUP.rTop - 0.001, y0 + 0.005),
        new THREE.Vector2(CUP.rTop - 0.003, y0 + 0.012),
        new THREE.Vector2(CUP.rTop - 0.009, y0 + 0.024),
        new THREE.Vector2(CUP.rTop - 0.022, y0 + 0.032),
        new THREE.Vector2(0.015, y0 + 0.036),
        new THREE.Vector2(0, y0 + 0.0365),
      ],
      96,
    ),
  );
  mesh(group, lidGeo, clear, false).renderOrder = 5;

  group.traverse((o) => (o.userData.item = item));
  return { group, dispose: t.disposeAll };
}

/* ───────────────────────── frozen meal trays ───────────────────────── */

const TRAY = { l: 0.19, w: 0.13, h: 0.036 };
export const MEAL_FOOTPRINT = { halfLength: TRAY.l / 2 + 0.003, halfWidth: TRAY.w / 2 + 0.003 };

/** A plate of chicken, seen from above: for the sleeve's picture. */
function plate(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  const rand = seeded(seed);
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(0,0,0,0.12)";
  g.lineWidth = r * 0.04;
  g.stroke();
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, d = rand() * r * 0.55;
    g.fillStyle = ["#c8823f", "#d89a55", "#a8622c", "#e0ad6c"][i % 4];
    g.beginPath();
    g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.16, r * 0.07, rand() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2, d = rand() * r * 0.6;
    g.fillStyle = "#4f8a3a";
    g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.04, r * 0.04);
  }
  g.fillStyle = "#b9d36a"; // lime wedge
  g.beginPath();
  g.arc(x + r * 0.45, y - r * 0.35, r * 0.18, 0, Math.PI);
  g.fill();
}

function sleeveFront(item: FridgeItem, accent: string, seed: number) {
  return canvasTex(1024, 230, (g) => {
    g.fillStyle = "#f6f6f4";
    g.fillRect(0, 0, 1024, 230);
    plate(g, 105, 115, 92, seed);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = accent;
    fit(g, item.title.toUpperCase(), 640, 70, "600");
    g.fillText(item.title.toUpperCase(), 560, 100);
    if (item.subtitle) {
      g.fillStyle = "#555";
      fit(g, item.subtitle, 600, 30, "400");
      g.fillText(item.subtitle, 560, 160);
    }
  });
}

function sleeveTop(item: FridgeItem, accent: string, seed: number) {
  return canvasTex(1024, 784, (g) => {
    g.fillStyle = "#f6f6f4";
    g.fillRect(0, 0, 1024, 784);
    plate(g, 300, 400, 250, seed);
    g.fillStyle = accent;
    g.textAlign = "left";
    g.textBaseline = "middle";
    fit(g, item.title.toUpperCase(), 400, 64, "600");
    g.fillText(item.title.toUpperCase(), 590, 360);
    if (item.subtitle) {
      g.fillStyle = "#555";
      fit(g, item.subtitle, 400, 34, "400");
      g.fillText(item.subtitle, 590, 430);
    }
  });
}

/** `count` meal trays stacked a little untidily. One artwork: the whole stack is one clickable item. */
export function buildMealStack(item: FridgeItem, count = 3): Built {
  const t = tracker();
  const group = new THREE.Group();
  const rand = seeded(17);

  const black = t.keep(frost(new THREE.MeshPhysicalMaterial({ color: "#1b1b1c", roughness: 0.35, clearcoat: 0.4 })));
  const card = t.keep(frost(new THREE.MeshPhysicalMaterial({ color: "#f6f6f4", roughness: 0.6 })));
  const accents = ["#3f7d3a", "#c8312b"]; // green and red, like the two reference sleeves
  const fronts = accents.map((a, i) => t.keep(frost(new THREE.MeshPhysicalMaterial({ map: t.keep(sleeveFront(item, a, 3 + i)), roughness: 0.55 }))));
  const tops = accents.map((a, i) => t.keep(frost(new THREE.MeshPhysicalMaterial({ map: t.keep(sleeveTop(item, a, 3 + i)), roughness: 0.55 }))));

  // tray: tapered black tub with a flat flange round the top
  const tray = t.keep(
    loft(
      [
        { y: 0, a: TRAY.l / 2 - 0.008, b: TRAY.w / 2 - 0.008, n: 8 },
        { y: TRAY.h - 0.004, a: TRAY.l / 2 - 0.003, b: TRAY.w / 2 - 0.003, n: 8 },
        { y: TRAY.h - 0.004, a: TRAY.l / 2, b: TRAY.w / 2, n: 8 },
        { y: TRAY.h, a: TRAY.l / 2, b: TRAY.w / 2, n: 8 },
      ],
      { bottom: true, top: true, seg: 64 },
    ),
  );
  // card sleeve round the middle (open at the ends, where the tray shows)
  const SL = TRAY.l - 0.024;
  const sleeve = t.keep(new THREE.BoxGeometry(SL, TRAY.h + 0.003, TRAY.w + 0.003));
  sleeve.translate(0, (TRAY.h + 0.003) / 2 - 0.0005, 0);

  let y = 0;
  for (let i = 0; i < count; i++) {
    const a = i % 2;
    const one = new THREE.Group();
    mesh(one, tray, black);
    // box faces: +x, −x, +y, −y, +z (front), −z
    const s = new THREE.Mesh(sleeve, [black, black, tops[a], card, fronts[a], card]);
    s.castShadow = s.receiveShadow = true;
    one.add(s);
    one.position.set((rand() - 0.5) * 0.008, y, (rand() - 0.5) * 0.006);
    one.rotation.y = (rand() - 0.5) * 0.06;
    group.add(one);
    y += TRAY.h + 0.0025;
  }

  group.traverse((o) => (o.userData.item = item));
  return { group, dispose: t.disposeAll };
}

/** Where everything sits on the freezer floor. */
export function freezerPlacements() {
  const { halfWidth, front, back, floorY } = FREEZER;
  const iceCream = { x: -0.07, z: front - 0.11, ry: -0.35 }; // set back a little
  const acai = { x: iceCream.x + PINT_RADIUS + ACAI_RADIUS + 0.008, z: front - ACAI_RADIUS - 0.012, ry: 0.15 };
  const meals = { x: halfWidth - MEAL_FOOTPRINT.halfLength - 0.008, z: back + MEAL_FOOTPRINT.halfWidth + 0.006, ry: 0 };
  return { y: floorY, iceCream, acai, meals };
}
