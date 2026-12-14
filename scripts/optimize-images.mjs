// Run once (and again whenever you add or change photos):
//   npm i -D sharp
//   node scripts/optimize-images.mjs
//
// For every photo in SRC it writes three small WebP copies into SRC/_opt:
//   <name>-640.webp   small cells, thumbnails
//   <name>-1600.webp  normal use
//   <name>-2400.webp  the big centre / hero photo
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'src/assests/arch_designs';
const OUT = path.join(SRC, '_opt');
const SIZES = [
  { suffix: '640', width: 640, quality: 72 },
  { suffix: '1600', width: 1600, quality: 78 },
  { suffix: '2400', width: 2400, quality: 80 },
];

fs.mkdirSync(OUT, { recursive: true });
const files = fs.readdirSync(SRC).filter((f) => /\.(jpe?g|png)$/i.test(f));

let done = 0;
for (const file of files) {
  const name = path.parse(file).name;
  const input = path.join(SRC, file);
  for (const { suffix, width, quality } of SIZES) {
    const output = path.join(OUT, `${name}-${suffix}.webp`);
    if (fs.existsSync(output) && fs.statSync(output).mtimeMs > fs.statSync(input).mtimeMs) continue; // already up to date
    await sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toFile(output);
    done++;
  }
  console.log('optimised', file);
}
console.log(`Done. ${done} files written to ${OUT}`);