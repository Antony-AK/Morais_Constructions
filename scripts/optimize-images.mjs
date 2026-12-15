// Run once (and again whenever you add or change photos):
//   npm i -D sharp
//   node scripts/optimize-images.mjs
//
// It optimises every folder listed in JOBS (add more if you like):
//
//   src/assests/arch_designs   ->  src/assests/arch_designs/_opt/<name>-<size>.webp          (same as before)
//   src/assests/porjects/**    ->  src/assests/porjects_opt/<client>/<name>-<size>.webp      (projects)
//   src/assests/*.jpg|png      ->  src/assests/_opt/<name>-<size>.webp                       (loose photos: img1, vortex1 ...)
//
// Sizes:
//   -640   thumbnails / cards          (always made)
//   -1600  normal viewing / galleries  (always made; never enlarged past the original)
//   -2400  big hero photos             (only made when the original is at least 2000px wide)
//
// Why the projects output is NOT inside src/assests/porjects: media.js globs that whole folder
// for jpeg / jpg / png / webp / avif, so webp copies placed inside it would show up as duplicate photos.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const JOBS = [
  { src: 'src/assests/arch_designs', out: 'src/assests/arch_designs/_opt', recursive: false },
  { src: 'src/assests/porjects', out: 'src/assests/porjects_opt', recursive: true },
  { src: 'src/assests', out: 'src/assests/_opt', recursive: false },   // only the files directly inside assests
];
// files that must stay exactly as they are (the logo is tiny, transparent and read pixel-by-pixel by the intro)
const EXCLUDE = /^mc_logo/i;
const SIZES = [
  { suffix: '640', width: 640, quality: 72, always: true },
  { suffix: '1600', width: 1600, quality: 78, always: true },
  { suffix: '2400', width: 2400, quality: 80, always: false, minSource: 2000 },
];
const IMG = /\.(jpe?g|png)$/i;

function* walk(dir, recursive) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (recursive && entry.name !== '_opt') yield* walk(full, true); }
    else if (IMG.test(entry.name) && !EXCLUDE.test(entry.name)) yield full;
  }
}
const mb = (n) => (n / 1024 / 1024).toFixed(1);

let written = 0;
for (const job of JOBS) {
  if (!fs.existsSync(job.src)) { console.log(`skip (not found): ${job.src}`); continue; }
  let bytesIn = 0, bytesOut = 0, count = 0;

  for (const input of walk(job.src, job.recursive)) {
    const rel = path.relative(job.src, input);
    const name = path.parse(rel).name;
    const outDir = path.join(job.out, path.dirname(rel));
    fs.mkdirSync(outDir, { recursive: true });

    const meta = await sharp(input).metadata();
    const srcWidth = meta.orientation && meta.orientation >= 5 ? meta.height : meta.width;
    bytesIn += fs.statSync(input).size;
    count++;

    for (const { suffix, width, quality, always, minSource } of SIZES) {
      if (!always && srcWidth < minSource) continue;
      const output = path.join(outDir, `${name}-${suffix}.webp`);
      const fresh = fs.existsSync(output) && fs.statSync(output).mtimeMs > fs.statSync(input).mtimeMs;
      if (!fresh) {
        await sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toFile(output);
        written++;
      }
      if (suffix === '1600') bytesOut += fs.statSync(output).size;   // compare the size people actually download
    }
    console.log('optimised', rel);
  }
  console.log(`\n${job.src}: ${count} photos, originals ${mb(bytesIn)} MB -> normal-size copies ${mb(bytesOut)} MB\n`);
}
console.log(`Done. ${written} files written.`);