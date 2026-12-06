#!/usr/bin/env node
// İçerik doğrulama: katalogdaki her kursun her dersini motorun KENDİ okuyucusuyla ayrıştırır.
// Kullanım: node scripts/dogrula.mjs      (hata varsa çıkış kodu 1)

import { readFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { yamlAyristir } from '../motor/yaml.js';
import { dersOku } from '../motor/ders-okuyucu.js';
import { desteOlustur } from '../motor/deste.js';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
let hataSayisi = 0;
const hata = (m) => { hataSayisi++; console.error(`HATA  ${m}`); };

async function varMi(yol) {
  try { await access(yol); return true; } catch { return false; }
}

const katalog = yamlAyristir(await readFile(join(kok, 'kurslar/katalog.yaml'), 'utf8'));
for (const girdi of katalog.kurslar || []) {
  const kursKlasoru = join(kok, 'kurslar', girdi.klasor);
  let kurs;
  try {
    kurs = yamlAyristir(await readFile(join(kursKlasoru, 'kurs.yaml'), 'utf8'));
  } catch (e) { hata(`${girdi.klasor}/kurs.yaml: ${e.message}`); continue; }
  if (kurs.id !== girdi.id) hata(`${girdi.klasor}/kurs.yaml: id "${kurs.id}", katalogda "${girdi.id}"`);

  for (const dersGirdisi of kurs.dersler || []) {
    const yol = join(kursKlasoru, dersGirdisi.dosya);
    let ders;
    try {
      ders = dersOku(await readFile(yol, 'utf8'), `${girdi.klasor}/${dersGirdisi.dosya}`);
    } catch (e) { hata(e.message); continue; }
    if (ders.id !== dersGirdisi.id) hata(`${dersGirdisi.dosya}: id "${ders.id}", kurs.yaml'da "${dersGirdisi.id}"`);
    for (const u of ders.uyarilar) console.warn(`UYARI ${dersGirdisi.dosya}: ${u}`);

    for (const d of ders.dosyalar || []) {
      if (!(await varMi(join(kursKlasoru, d.yol)))) hata(`${dersGirdisi.dosya}: dosya yok → ${d.yol}`);
    }
    const deste = desteOlustur(ders, kurs);
    for (const s of deste) {
      if (s.gorsel && !(await varMi(join(kursKlasoru, s.gorsel.yol)))) hata(`${dersGirdisi.dosya}: görsel yok → ${s.gorsel.yol}`);
      // İçerik kuralı (K-17): etkinlik slaytında en fazla 3 kılavuz kalemi; telefon kartı kaydırmadan sığsın.
      if (s.tur === 'etkinlik' && s.kilavuz.length > 3) {
        hata(`${dersGirdisi.dosya} satır ${s.satir}: "${s.baslik}" etkinlik slaytında ${s.kilavuz.length} kılavuz kalemi var (en fazla 3)`);
      }
      if (['icerik', 'etkinlik', 'istem', 'bolum'].includes(s.tur) && !s.kilavuz.length) {
        console.warn(`UYARI ${dersGirdisi.dosya}: "${s.baslik}" slaytında kılavuz (SÖYLE/YAP/SOR) yok`);
      }
    }
    const dogrulanacak = (await readFile(yol, 'utf8')).match(/\[DOĞRULA\]/g)?.length || 0;
    const sayac = deste.reduce((t, s) => { t[s.tur] = (t[s.tur] || 0) + 1; return t; }, {});
    console.log(`TAMAM ${girdi.klasor}/${dersGirdisi.dosya}: ${deste.length} slayt ${JSON.stringify(sayac)}`
      + (dogrulanacak ? ` · ${dogrulanacak} [DOĞRULA] işareti` : ''));
  }
}
if (hataSayisi) { console.error(`\n${hataSayisi} hata.`); process.exit(1); }
