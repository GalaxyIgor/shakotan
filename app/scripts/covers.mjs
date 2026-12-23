// node scripts/covers.mjs <pasta dos PNG> <pasta de saída>
// Corta os carros pela mesma moldura, a menor que serve em todos: a escala e o chão ficam iguais.
import { mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";

const [input, output] = process.argv.slice(2);
mkdirSync(output, { recursive: true });
const files = readdirSync(input).filter((f) => f.endsWith(".png"));
const VISIBLE = 40;
const box = { left: Infinity, top: Infinity, right: 0, bottom: 0 };
for (const file of files) {
  const { data, info } = await sharp(`${input}/${file}`).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i++) {
    if (data[i] < VISIBLE) continue;
    const [x, y] = [i % info.width, Math.floor(i / info.width)];
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  }
}
const frame = { left: box.left, top: box.top, width: box.right - box.left + 1, height: box.bottom - box.top + 1 };
for (const file of files) {
  const { width, height, size } = await sharp(`${input}/${file}`).extract(frame).resize({ width: 1100, withoutEnlargement: true }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${output}/${file.replace(".png", ".webp")}`);
  console.log(file, `${width}×${height}`, `${Math.round(size / 1024)} KB`);
}
