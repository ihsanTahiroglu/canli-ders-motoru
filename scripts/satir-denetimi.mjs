#!/usr/bin/env node
// Kural: kod dosyaları (js, mjs, css, html) 400 satırı geçmez. ucuncu-taraf/ ve node_modules/ hariç.
// Kullanım: node scripts/satir-denetimi.mjs

import { readdir, readFile } from 'node:fs/promises';
import { join, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const SINIR = 400;
const UZANTILAR = new Set(['.js', '.mjs', '.css', '.html']);
const ATLA = new Set(['node_modules', 'ucuncu-taraf', '.git', 'cikti']);

async function* dosyalar(klasor) {
  for (const girdi of await readdir(klasor, { withFileTypes: true })) {
    if (ATLA.has(girdi.name)) continue;
    const yol = join(klasor, girdi.name);
    if (girdi.isDirectory()) yield* dosyalar(yol);
    else if (UZANTILAR.has(extname(girdi.name))) yield yol;
  }
}

let asan = 0;
const liste = [];
for await (const yol of dosyalar(kok)) {
  const satir = (await readFile(yol, 'utf8')).split('\n').length;
  liste.push([relative(kok, yol), satir]);
  if (satir > SINIR) asan++;
}
liste.sort((a, b) => b[1] - a[1]);
for (const [yol, satir] of liste) console.log(`${satir > SINIR ? 'AŞIYOR' : '      '} ${String(satir).padStart(4)}  ${yol}`);
console.log(`\n${liste.length} dosya · en uzun ${liste[0][1]} satır · sınır ${SINIR}`);
if (asan) { console.error(`${asan} dosya sınırı aşıyor.`); process.exit(1); }
