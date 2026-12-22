import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

function draw(size: number, paint: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d")!);
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Sarja 2×2, como nas peças de CFRP. */
export function carbonTexture(): CanvasTexture {
  return draw(128, (c) => {
    const s = 32;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const across = (x + y) % 4 < 2;
        const g = across ? c.createLinearGradient(x * s, 0, (x + 1) * s, 0) : c.createLinearGradient(0, y * s, 0, (y + 1) * s);
        g.addColorStop(0, "#0b0b0d");
        g.addColorStop(0.5, across ? "#46474c" : "#25262a");
        g.addColorStop(1, "#0b0b0d");
        c.fillStyle = g;
        c.fillRect(x * s, y * s, s, s);
      }
  });
}
