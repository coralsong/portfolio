import * as THREE from "three";
import type { FridgeItem } from "./items";

/*
  Unbranded 14 fl oz ice cream pint, modelled on the reference photos:
  tapered paper tub (≈ 7.6 cm base, 9.1 cm top, 9.8 cm tall) with a deep maroon lid.
  The wrap keeps the look of the reference — chocolate waves with gold contour lines over
  a white lower half, chocolate chunks — but the brand is replaced by the artwork's title
  in a plain label, and the flavour line by its subtitle.

  Local origin: centre of the base. Printed front faces +z.
*/

const H = 0.098; // tub height (lid sits over the top)
const R_BOT = 0.038;
const R_TOP = 0.0455;
const LID_R = 0.0482;
const LID_H = 0.016;
export const PINT_HEIGHT = H + 0.008;
export const PINT_RADIUS = LID_R;

const SANS = `"Akzidenz-Grotesk Pro", "Akzidenz-Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif`;
const SERIF = `Optima, Candara, "Gill Sans", Georgia, serif`;
const MAROON = "#5a1a2b";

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
function fitText(g: CanvasRenderingContext2D, text: string, maxW: number, size: number, style: string, family: string) {
  let s = size;
  do {
    g.font = `${style} ${s}px ${family}`;
    if (g.measureText(text).width <= maxW) break;
    s -= 2;
  } while (s > 12);
}

/** Flowing chocolate bands with gold contour lines, filling the top of the area down to a wavy edge. */
function chocolateWaves(g: CanvasRenderingContext2D, W: number, bottom: number, period: number) {
  const edge = (x: number) => bottom + Math.sin(x / period) * 28 + Math.sin(x / (period * 0.37)) * 8;
  g.save();
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(W, 0);
  for (let x = W; x >= 0; x -= 6) g.lineTo(x, edge(x));
  g.closePath();
  g.clip();
  const bands = ["#4a2418", "#6d3b28", "#8c563d", "#5c2e1f", "#a06b50", "#3f1d14"];
  for (let i = 0; i < 14; i++) {
    const phase = i * 0.9;
    g.beginPath();
    g.moveTo(-50, -50);
    for (let x = -50; x <= W + 50; x += 8) {
      g.lineTo(x, -40 + i * (bottom / 9) + Math.sin(x / period + phase) * 40);
    }
    g.lineTo(W + 50, bottom + 120);
    g.lineTo(-50, bottom + 120);
    g.closePath();
    g.fillStyle = bands[i % bands.length];
    g.fill();
    // gold contour along the top of each band
    g.strokeStyle = "#d6a640";
    g.lineWidth = 3;
    g.beginPath();
    for (let x = -50; x <= W + 50; x += 8) {
      const y = -40 + i * (bottom / 9) + Math.sin(x / period + phase) * 40;
      if (x === -50) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  g.restore();
  // soft shadow under the wavy edge
  g.strokeStyle = "rgba(90,50,30,0.25)";
  g.lineWidth = 4;
  g.beginPath();
  for (let x = 0; x <= W; x += 6) {
    if (x === 0) g.moveTo(x, edge(x) + 3);
    else g.lineTo(x, edge(x) + 3);
  }
  g.stroke();
}

/** Irregular chocolate chunk / curl with a glossy gradient. */
function chunk(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number) {
  g.save();
  g.translate(x, y);
  g.rotate(seed * 1.7);
  g.beginPath();
  const n = 6 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = s * (0.7 + 0.3 * Math.abs(Math.sin(seed * 3.1 + i * 1.9)));
    if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8);
    else g.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.8);
  }
  g.closePath();
  const grd = g.createLinearGradient(-s, -s, s, s);
  grd.addColorStop(0, "#9a5a3c");
  grd.addColorStop(0.45, "#6e3a24");
  grd.addColorStop(1, "#3e1e12");
  g.fillStyle = grd;
  g.fill();
  g.fillStyle = "rgba(255,220,190,0.18)";
  g.beginPath();
  g.ellipse(-s * 0.25, -s * 0.25, s * 0.35, s * 0.15, -0.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Plain rounded label with a fine maroon border (where the brand was). */
function label(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  const r = h / 2;
  const path = (inset: number) => {
    g.beginPath();
    g.roundRect(cx - w / 2 + inset, cy - h / 2 + inset, w - inset * 2, h - inset * 2, r - inset);
  };
  g.fillStyle = "#fffdf8";
  path(0);
  g.fill();
  g.strokeStyle = MAROON;
  g.lineWidth = 4;
  path(10);
  g.stroke();
}

function sideTexture(item: FridgeItem) {
  const W = 1024, Hc = 380;
  const [c, g] = canvas(W, Hc);
  g.fillStyle = "#fdfcf9";
  g.fillRect(0, 0, W, Hc);
  chocolateWaves(g, W, 175, 95);
  // front is the middle of the wrap
  label(g, W / 2, 112, 330, 112);
  g.fillStyle = MAROON;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, item.title, 280, 56, "800", SANS);
  g.fillText(item.title, W / 2, 114);
  for (const [dx, dy, s, k] of [[-70, 225, 30, 1], [-10, 215, 24, 2], [45, 228, 28, 3], [95, 212, 18, 4], [-110, 248, 12, 5], [20, 255, 10, 6]]) {
    chunk(g, W / 2 + dx, dy, s, k);
  }
  if (item.subtitle) {
    g.fillStyle = "#6a3a28";
    fitText(g, item.subtitle, 300, 50, "600", SERIF);
    g.fillText(item.subtitle, W / 2, 312);
  }
  return toTex(c);
}

function lidTexture(item: FridgeItem) {
  const S = 512;
  const [c, g] = canvas(S, S);
  g.fillStyle = "#fbf9f4";
  g.fillRect(0, 0, S, S);
  g.save();
  g.translate(S, 0);
  g.rotate(Math.PI / 2);
  chocolateWaves(g, S, 230, 60);
  g.restore();
  label(g, S * 0.42, S * 0.4, 300, 96);
  g.fillStyle = MAROON;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, item.title, 250, 46, "800", SANS);
  g.fillText(item.title, S * 0.42, S * 0.405);
  chunk(g, S * 0.3, S * 0.68, 34, 2);
  chunk(g, S * 0.42, S * 0.72, 26, 5);
  if (item.subtitle) {
    g.fillStyle = "#6a3a28";
    fitText(g, item.subtitle, 200, 34, "600", SERIF);
    g.textAlign = "left";
    g.fillText(item.subtitle, S * 0.52, S * 0.7);
  }
  // the lid's printed paper sits inside the maroon rim: darken the corners outside the disc
  return toTex(c);
}

export function buildIceCream(item: FridgeItem) {
  const group = new THREE.Group();
  const side = sideTexture(item);
  const top = lidTexture(item);

  const paper = new THREE.MeshPhysicalMaterial({ map: side, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const plainPaper = new THREE.MeshPhysicalMaterial({ color: "#f4f1ea", roughness: 0.7 });
  const lidPlastic = new THREE.MeshPhysicalMaterial({ color: MAROON, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 });
  const lidPrint = new THREE.MeshPhysicalMaterial({ map: top, roughness: 0.5, clearcoat: 0.3 });
  // a little frost on everything – it lives in the freezer
  [paper, lidPlastic].forEach((m) => {
    m.sheen = 0.35;
    m.sheenRoughness = 0.8;
    m.sheenColor = new THREE.Color("#ffffff");
  });

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // printed tub wall
  const wall = mesh(new THREE.LatheGeometry([new THREE.Vector2(R_BOT, 0.004), new THREE.Vector2(R_TOP, H - LID_H + 0.004)], 128), paper);
  wall.rotation.y = Math.PI; // u = 0.5 (front of the print) to +z
  // rolled-under base
  mesh(
    new THREE.LatheGeometry(
      [new THREE.Vector2(0, 0.002), new THREE.Vector2(R_BOT - 0.003, 0.002), new THREE.Vector2(R_BOT - 0.001, 0), new THREE.Vector2(R_BOT, 0.004)],
      64,
    ),
    plainPaper,
  );
  // lid: skirt that slips over the tub, slightly domed top with a rounded edge
  const lidProfile = [
    new THREE.Vector2(R_TOP + 0.0008, H - LID_H),
    new THREE.Vector2(LID_R - 0.0004, H - LID_H),
    new THREE.Vector2(LID_R, H - LID_H + 0.002),
    new THREE.Vector2(LID_R, H - 0.0025),
    new THREE.Vector2(LID_R - 0.0012, H - 0.0004),
    new THREE.Vector2(LID_R - 0.004, H),
    new THREE.Vector2(LID_R - 0.0045, H - 0.0012), // step down to the recessed printed top
  ];
  mesh(new THREE.LatheGeometry(lidProfile, 128), lidPlastic);
  const disc = new THREE.CircleGeometry(LID_R - 0.0045, 96);
  disc.rotateX(-Math.PI / 2);
  disc.translate(0, H - 0.0012, 0);
  const lidTop = mesh(disc, lidPrint);
  lidTop.rotation.y = Math.PI;

  group.traverse((o) => (o.userData.item = item));
  return {
    group,
    dispose() {
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
      [paper, plainPaper, lidPlastic, lidPrint].forEach((m) => m.dispose());
      side.dispose();
      top.dispose();
    },
  };
}
