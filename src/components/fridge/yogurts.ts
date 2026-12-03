import * as THREE from "three";
import type { FridgeItem } from "./items";
import { TOP_SHELF } from "./buildFridge";

/*
  Unbranded single-serve yogurt cups (≈150 g / 5.3 oz), in two styles taken from the
  reference photos:
    "cream" – tall tapered cream cup, dark-green serif title, amber subtitle, honeycomb art
    "white" – shorter, straighter white cup with a wide lid, green band, honey swirl and dipper
  Brands are left off: each cup and lid carries the title (and subtitle) of one artwork.

  Local origin of a cup: centre of its base. Its printed front faces +z.
*/

type Style = {
  name: "cream" | "white";
  H: number; // height to the rim
  rTop: number;
  rBot: number;
  lidR: number;
  body: string; // unprinted plastic (base, rim)
};
const LID_T = 0.0009;
const STYLES: Style[] = [
  { name: "cream", H: 0.055, rTop: 0.0445, rBot: 0.034, lidR: 0.0472, body: "#f1eadb" },
  { name: "white", H: 0.05, rTop: 0.0455, rBot: 0.0395, lidR: 0.0492, body: "#fafaf7" },
];
const heightOf = (st: Style) => st.H + 0.0004 + LID_T;
export const CUP_HEIGHT = Math.max(...STYLES.map(heightOf));
export const CUP_RADIUS = Math.max(...STYLES.map((st) => st.lidR));

const SANS = `"Akzidenz-Grotesk Pro", "Akzidenz-Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif`;
const SERIF = `"Cooper", "Recoleta", Georgia, "Times New Roman", serif`;

function fitText(g: CanvasRenderingContext2D, text: string, maxW: number, size: number, style: string, family: string) {
  let s = size;
  do {
    g.font = `${style} ${s}px ${family}`;
    if (g.measureText(text).width <= maxW) break;
    s -= 2;
  } while (s > 12);
  return s;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A chunk of honeycomb: irregular outline filled with amber hex cells. */
function honeycomb(g: CanvasRenderingContext2D, cx: number, cy: number, size: number, rot: number) {
  g.save();
  g.translate(cx, cy);
  g.rotate(rot);
  // irregular chunk outline
  g.beginPath();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = size * (0.75 + 0.25 * Math.sin(i * 2.7 + size));
    const x = Math.cos(a) * r * 1.25, y = Math.sin(a) * r * 0.8;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.closePath();
  const fill = g.createLinearGradient(-size, -size, size, size);
  fill.addColorStop(0, "#f6c25a");
  fill.addColorStop(0.5, "#e59a2a");
  fill.addColorStop(1, "#c96d16");
  g.fillStyle = fill;
  g.fill();
  g.clip();
  // hex cells
  const hr = size * 0.17;
  const dx = hr * Math.sqrt(3), dy = hr * 1.5;
  g.lineWidth = Math.max(1.5, hr * 0.22);
  g.strokeStyle = "rgba(255,226,160,0.9)";
  for (let row = -8; row <= 8; row++) {
    for (let col = -8; col <= 8; col++) {
      const x = col * dx + (row % 2 ? dx / 2 : 0), y = row * dy;
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        const px = x + Math.cos(a) * hr * 0.92, py = y + Math.sin(a) * hr * 0.92;
        if (k) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.closePath();
      g.fillStyle = `rgba(${200 + ((row * 7 + col * 13) % 40)},${120 + ((row * 5 + col * 3) % 50)},30,0.35)`;
      g.fill();
      g.stroke();
    }
  }
  g.restore();
}

function honeyDrop(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const grd = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  grd.addColorStop(0, "#fde3a0");
  grd.addColorStop(0.4, "#f0a83a");
  grd.addColorStop(1, "#c7651a");
  g.fillStyle = grd;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

/** Glossy honey wave across the bottom of the wrap (white style). */
function honeyWave(g: CanvasRenderingContext2D, W: number, Hc: number, top: number) {
  g.beginPath();
  g.moveTo(0, Hc);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, top + Math.sin(x / 70) * 10 + Math.sin(x / 23) * 4);
  g.lineTo(W, Hc);
  g.closePath();
  const grd = g.createLinearGradient(0, top - 10, 0, Hc);
  grd.addColorStop(0, "#f4b257");
  grd.addColorStop(0.5, "#d9742c");
  grd.addColorStop(1, "#b9541c");
  g.fillStyle = grd;
  g.fill();
  g.strokeStyle = "rgba(255,230,180,0.7)";
  g.lineWidth = 3;
  g.beginPath();
  for (let x = 0; x <= W; x += 8) g.lineTo(x, top + 8 + Math.sin(x / 70) * 10 + Math.sin(x / 23) * 4);
  g.stroke();
}

function honeyDipper(g: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = "#d9a066";
  g.fillRect(-s * 0.06, -s * 2.4, s * 0.12, s * 2.2); // handle
  for (let i = 0; i < 4; i++) {
    const grd = g.createLinearGradient(-s * 0.4, 0, s * 0.4, 0);
    grd.addColorStop(0, "#b8743a");
    grd.addColorStop(0.5, "#e8a85a");
    grd.addColorStop(1, "#a9662e");
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(0, i * s * 0.17, s * (0.36 - Math.abs(i - 1.5) * 0.04), s * 0.08, 0, 0, Math.PI * 2);
    g.fill();
  }
  // honey dripping off it
  g.fillStyle = "rgba(226,130,40,0.85)";
  g.beginPath();
  g.ellipse(0, s * 0.7, s * 0.18, s * 0.28, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Wrap-around print for the cup wall. u = 0.5 is the front. */
function sideTexture(item: FridgeItem, st: Style) {
  const W = 1024, Hc = 240;
  const [c, g] = canvas(W, Hc);
  const maxW = W * 0.3;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  if (st.name === "cream") {
    g.fillStyle = "#f3eddc";
    g.fillRect(0, 0, W, Hc);
    honeycomb(g, W / 2 - 150, 198, 50, -0.5);
    honeycomb(g, W / 2 + 150, 202, 54, 0.25);
    honeyDrop(g, W / 2 - 50, 224, 13);
    honeyDrop(g, W / 2 - 330, 30, 18);
    honeycomb(g, W / 2 + 420, 60, 34, 1.1);
    g.fillStyle = "#1e3a2e";
    fitText(g, item.title, maxW, 64, "700", SERIF);
    g.fillText(item.title, W / 2, 104);
    if (item.subtitle) {
      fitText(g, item.subtitle, maxW, 34, "400", SERIF);
      g.fillStyle = "#c8661f";
      g.fillText(item.subtitle, W / 2, 146);
    }
  } else {
    g.fillStyle = "#fbfbf9";
    g.fillRect(0, 0, W, Hc);
    const band = g.createLinearGradient(0, 70, 0, 200);
    band.addColorStop(0, "rgba(214,232,212,0)");
    band.addColorStop(0.5, "rgba(214,232,212,1)");
    band.addColorStop(1, "rgba(214,232,212,0.6)");
    g.fillStyle = band;
    g.fillRect(0, 70, W, 130);
    honeyWave(g, W, Hc, 196);
    honeycomb(g, W / 2 + 135, 168, 38, 0.3);
    honeyDipper(g, W / 2 + 118, 186, 44, 0.55);
    g.fillStyle = "#1f3f93";
    fitText(g, item.title, maxW, 60, "italic 700", SERIF);
    g.fillText(item.title, W / 2, 112);
    if (item.subtitle) {
      fitText(g, item.subtitle, maxW, 32, "700", SANS);
      g.fillText(item.subtitle, W / 2, 156);
    }
  }
  return toTex(c);
}

function lidTexture(item: FridgeItem, st: Style) {
  const S = 512;
  const [c, g] = canvas(S, S);
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (st.name === "cream") {
    g.fillStyle = "#f2ecda";
    g.fillRect(0, 0, S, S);
    honeycomb(g, S * 0.7, S * 0.26, 60, 0.2);
    honeycomb(g, S * 0.3, S * 0.72, 56, -0.4);
    g.fillStyle = "#1e3a2e";
    fitText(g, item.title, S * 0.62, 70, "700", SERIF);
    g.fillText(item.title, S / 2, S / 2 - (item.subtitle ? 14 : 0));
    if (item.subtitle) {
      fitText(g, item.subtitle, S * 0.55, 34, "400", SERIF);
      g.fillStyle = "#c8661f";
      g.fillText(item.subtitle, S / 2, S / 2 + 40);
    }
  } else {
    g.fillStyle = "#f6f8f4";
    g.fillRect(0, 0, S, S);
    // honey photo strip across the lower half, green tint above
    g.fillStyle = "#dfeadc";
    g.fillRect(0, S * 0.12, S, S * 0.4);
    honeyWave(g, S, S, S * 0.56);
    honeycomb(g, S * 0.28, S * 0.7, 70, 0.1);
    honeyDipper(g, S * 0.72, S * 0.62, 48, 1.1);
    g.fillStyle = "#1f3f93";
    fitText(g, item.title, S * 0.6, 62, "italic 700", SERIF);
    g.fillText(item.title, S / 2, S * 0.3);
    if (item.subtitle) {
      fitText(g, item.subtitle, S * 0.5, 30, "700", SANS);
      g.fillText(item.subtitle, S / 2, S * 0.41);
    }
  }
  return toTex(c);
}

function cupGeometries(st: Style) {
  const { H, rTop, rBot, lidR } = st;
  // printed wall: straight taper from base to just under the rim (UV v runs bottom → top)
  const wall = new THREE.LatheGeometry([new THREE.Vector2(rBot, 0.004), new THREE.Vector2(rTop - 0.0006, H - 0.003)], 96);
  // base: small foot ring and recessed bottom
  const base = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0.003),
      new THREE.Vector2(rBot - 0.004, 0.003),
      new THREE.Vector2(rBot - 0.003, 0),
      new THREE.Vector2(rBot - 0.0005, 0),
      new THREE.Vector2(rBot, 0.004),
    ],
    64,
  );
  // rolled rim
  const rim = new THREE.TorusGeometry(rTop + 0.0006, 0.0016, 10, 96);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, H - 0.0016, 0);
  // foil lid: thin disc sitting on the rim, overhanging it
  const lid = new THREE.CylinderGeometry(lidR, lidR, LID_T, 96, 1);
  lid.translate(0, H + 0.0004 + LID_T / 2, 0);
  return { wall, base, rim, lid };
}

type Cup = { group: THREE.Group; item: FridgeItem; style: Style; textures: THREE.Texture[]; mats: THREE.Material[] };

function buildCup(item: FridgeItem, st: Style, geo: ReturnType<typeof cupGeometries>): Cup {
  const side = sideTexture(item, st);
  const top = lidTexture(item, st);

  const plastic = new THREE.MeshPhysicalMaterial({ color: st.body, roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.4 });
  const print = new THREE.MeshPhysicalMaterial({ map: side, roughness: 0.38, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  // foil: metallic underside showing at the edge, printed top
  const foilEdge = new THREE.MeshPhysicalMaterial({ color: "#d9d6cf", metalness: 0.9, roughness: 0.32 });
  const foilTop = new THREE.MeshPhysicalMaterial({ map: top, roughness: 0.34, metalness: 0.15, clearcoat: 0.3 });

  const group = new THREE.Group();
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => {
    const x = new THREE.Mesh(g, m);
    x.castShadow = true;
    x.receiveShadow = true;
    group.add(x);
    return x;
  };
  const wall = mesh(geo.wall, print);
  // LatheGeometry puts u = 0.5 at -z; turn it so the printed front faces +z
  wall.rotation.y = Math.PI;
  mesh(geo.base, plastic);
  mesh(geo.rim, plastic);
  // cylinder groups: 0 = side, 1 = top, 2 = bottom
  const lid = mesh(geo.lid, [foilEdge, foilTop, foilEdge]);
  lid.rotation.y = Math.PI; // keep the lid text upright when seen from the front

  group.traverse((o) => (o.userData.item = item));
  return { group, item, style: st, textures: [side, top], mats: [plastic, print, foilEdge, foilTop] };
}

/** The yogurts' column hugs the shelf's left wall; the rest of the shelf holds other groceries. */
export const YOGURT_COLUMN = {
  x: -TOP_SHELF.halfWidth + CUP_RADIUS + 0.004,
  right: -TOP_SHELF.halfWidth + CUP_RADIUS * 2 + 0.004, // right edge of the column
  maxLevels: 3,
};

/**
 * Stacks of cups along the left wall of the shelf: front stack first, then the one behind
 * it, each up to three high (bottom first).
 */
function slots() {
  const { y, front, back, ceiling } = TOP_SHELF;
  const pitch = CUP_RADIUS * 2 + 0.006;
  const rows = Math.floor((front - back) / pitch);
  const levels = Math.min(YOGURT_COLUMN.maxLevels, Math.floor((ceiling - y) / CUP_HEIGHT));
  const out: { x: number; z: number; level: number; y: number }[] = [];
  for (let r = 0; r < rows; r++) {
    const z = front - CUP_RADIUS - 0.004 - r * pitch;
    for (let l = 0; l < levels; l++) out.push({ x: YOGURT_COLUMN.x, z, level: l, y: y + l * CUP_HEIGHT });
  }
  return out;
}

export function buildYogurts(items: FridgeItem[]) {
  const group = new THREE.Group();
  const geos = STYLES.map(cupGeometries);
  const places = slots();
  const cups: Cup[] = [];
  // deterministic jitter so stacks look hand-placed rather than perfect
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  // current top of each stack, so a cup sits on the actual lid below it
  const stackTop = new Map<string, number>();

  items.slice(0, places.length).forEach((item, i) => {
    const si = i % STYLES.length; // alternate the two styles
    const cup = buildCup(item, STYLES[si], geos[si]);
    const p = places[i];
    const key = `${p.x.toFixed(4)},${p.z.toFixed(4)}`;
    const y = stackTop.get(key) ?? TOP_SHELF.y;
    stackTop.set(key, y + heightOf(STYLES[si]));
    cup.group.position.set(p.x + rand() * 0.003, y, p.z + rand() * 0.003);
    cup.group.rotation.y = rand() * 0.3;
    group.add(cup.group);
    cups.push(cup);
  });

  return {
    group,
    capacity: places.length,
    dispose() {
      geos.forEach((geo) => Object.values(geo).forEach((g) => g.dispose()));
      cups.forEach((c) => {
        c.textures.forEach((t) => t.dispose());
        c.mats.forEach((m) => m.dispose());
      });
    },
  };
}
