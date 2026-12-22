// node scripts/thumbs.mjs <pasta dos PNG> <pasta de saída>
import { mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";

const [input, output] = process.argv.slice(2);
mkdirSync(output, { recursive: true });
for (const file of readdirSync(input).filter((f) => f.endsWith(".png")))
  await sharp(`${input}/${file}`).resize(480, 300).webp({ quality: 82 }).toFile(`${output}/${file.replace(".png", ".webp")}`);
