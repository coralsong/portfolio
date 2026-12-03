import * as THREE from "three";

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement, colorSpace: THREE.ColorSpace = THREE.NoColorSpace) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = colorSpace;
  t.anisotropy = 8;
  return t;
}

/** Vertical brushed-steel grain, like the fridge doors. Grey = roughness/bump, streaks run along v. */
export function brushedSteel(size = 1024) {
  const [c, g] = canvas(size);
  g.fillStyle = "rgb(150,150,150)";
  g.fillRect(0, 0, size, size);
  // Thousands of thin vertical streaks of varying brightness and length.
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const v = 80 + Math.random() * 160;
    g.strokeStyle = `rgba(${v},${v},${v},${0.05 + Math.random() * 0.25})`;
    g.lineWidth = Math.random() < 0.9 ? 0.6 : 1.4;
    const y0 = Math.random() * size * 0.5 - size * 0.25;
    const len = size * (0.4 + Math.random() * 1.2);
    g.beginPath();
    g.moveTo(x, y0);
    g.lineTo(x + (Math.random() - 0.5) * 2, y0 + len);
    g.stroke();
  }
  // Long, faint banding that you see on real brushed sheet.
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * size;
    const v = Math.random() < 0.5 ? 120 : 185;
    g.fillStyle = `rgba(${v},${v},${v},0.06)`;
    g.fillRect(x, 0, 2 + Math.random() * 10, size);
  }
  const rough = toTexture(c);
  // Albedo: same grain, but kept close to white so it only modulates the base colour slightly.
  const [c2, g2] = canvas(size);
  g2.fillStyle = "#fff";
  g2.fillRect(0, 0, size, size);
  g2.globalAlpha = 0.35;
  g2.drawImage(c, 0, 0);
  const color = toTexture(c2, THREE.SRGBColorSpace);
  return { rough, color };
}

/** Fine speckle for matte painted / textured plastic surfaces. */
export function speckle(size = 512, base = 160, spread = 70, density = 1) {
  const [c, g] = canvas(size);
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = base + (Math.random() - 0.5) * spread * density;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // soften so it reads as orange-peel texture rather than pixel noise
  g.filter = "blur(0.8px)";
  g.drawImage(c, 0, 0);
  return toTexture(c);
}

/** Soft vertical gradient used for the studio backdrop. */
export function backdropGradient() {
  const [c, g] = canvas(256);
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, "#ffffff");
  grd.addColorStop(0.55, "#f3f3f1");
  grd.addColorStop(1, "#e4e4e1");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return toTexture(c, THREE.SRGBColorSpace);
}
