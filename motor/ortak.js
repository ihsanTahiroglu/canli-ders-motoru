// Görünümlerin ortak yardımcıları: içerik yükleme, QR, kopyalama, ekranı açık tutma.

import { yamlAyristir } from './yaml.js';
import { dersOku } from './ders-okuyucu.js';
import { desteOlustur } from './deste.js';
import { kacis } from './markdown.js';

export { kacis };

export const $ = (secici, kok = document) => kok.querySelector(secici);
export const $$ = (secici, kok = document) => [...kok.querySelectorAll(secici)];

async function metinGetir(yol) {
  const yanit = await fetch(yol, { cache: 'no-cache' });
  if (!yanit.ok) throw new Error(`${yol} yüklenemedi (${yanit.status})`);
  return yanit.text();
}

export async function katalogYukle() {
  const katalog = yamlAyristir(await metinGetir('kurslar/katalog.yaml'));
  const kurslar = [];
  for (const girdi of katalog.kurslar || []) {
    try { kurslar.push(await kursYukle(girdi.id)); } catch (hata) { console.error(hata); }
  }
  return kurslar;
}

/** Kurs tanımını yükler. kok: kursun dosyalarının göreli kök yolu. */
export async function kursYukle(kursId) {
  if (!/^[a-z0-9-]+$/.test(kursId)) throw new Error('Geçersiz kurs kimliği');
  const kok = `kurslar/${kursId}/`;
  const kurs = yamlAyristir(await metinGetir(`${kok}kurs.yaml`));
  return { ...kurs, kok };
}

/** Dersi yükler, ayrıştırır ve desteyi üretir. */
export async function dersYukle(kurs, dersId) {
  const girdi = (kurs.dersler || []).find((d) => d.id === dersId);
  if (!girdi) throw new Error(`"${dersId}" dersi bu kursta yok`);
  const ders = dersOku(await metinGetir(kurs.kok + girdi.dosya), girdi.dosya);
  return { ders, deste: desteOlustur(ders, kurs) };
}

export function temaUygula(kurs) {
  const tema = kurs.tema || {};
  const kok = document.documentElement.style;
  if (tema.ana) kok.setProperty('--ana', tema.ana);
  if (tema.vurgu) kok.setProperty('--vurgu', tema.vurgu);
  if (tema.ikincil) kok.setProperty('--ikincil', tema.ikincil);
}

/** Verilen metin için SVG QR kodu (motor/ucuncu-taraf/qrcode.js, MIT). */
export function qrSvg(metin, hucre = 8) {
  if (typeof window.qrcode !== 'function') return '<p>QR kitaplığı yüklenemedi</p>';
  const qr = window.qrcode(0, 'M');
  qr.addData(metin);
  qr.make();
  return qr.createSvgTag({ cellSize: hucre, margin: 2, scalable: true });
}

export async function kopyala(metin, dugme) {
  let basarili = false;
  try {
    await navigator.clipboard.writeText(metin);
    basarili = true;
  } catch {
    const alan = document.createElement('textarea');
    alan.value = metin;
    alan.setAttribute('readonly', '');
    alan.style.position = 'fixed';
    alan.style.opacity = '0';
    document.body.appendChild(alan);
    alan.select();
    try { basarili = document.execCommand('copy'); } catch { basarili = false; }
    alan.remove();
  }
  if (dugme) {
    const eski = dugme.textContent;
    dugme.textContent = basarili ? 'Kopyalandı ✓' : 'Kopyalanamadı';
    setTimeout(() => { dugme.textContent = eski; }, 1600);
  }
  return basarili;
}

/** Eğitmen telefonunun ekranı ders boyunca kapanmasın (destekleyen tarayıcılarda). */
export async function ekranAcikTut() {
  if (!('wakeLock' in navigator)) return;
  const iste = async () => {
    try { await navigator.wakeLock.request('screen'); } catch { /* izin yok */ }
  };
  await iste();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') iste(); });
}

export function hataGoster(kap, baslik, ayrinti) {
  kap.innerHTML = `<div class="hata-kutusu"><h2>${kacis(baslik)}</h2><pre>${kacis(ayrinti || '')}</pre></div>`;
}

export function baglantiRozeti(durum) {
  const mqtt = durum.mqtt;
  if (mqtt === 'bagli') return { sinif: 'iyi', yazi: 'Canlı bağlantı' };
  if (mqtt === 'baglaniyor') return { sinif: 'orta', yazi: 'Bağlanıyor…' };
  if (mqtt === 'koptu') return { sinif: 'kotu', yazi: 'Bağlantı koptu, yeniden deneniyor' };
  return { sinif: 'orta', yazi: 'Yalnız bu cihaz' };
}

/** Kısa süreli bildirim balonu. */
export function bildirim(metin) {
  let kap = $('#bildirim');
  if (!kap) {
    kap = document.createElement('div');
    kap.id = 'bildirim';
    kap.setAttribute('role', 'status');
    document.body.appendChild(kap);
  }
  kap.textContent = metin;
  kap.classList.add('gorunur');
  clearTimeout(kap.zamanlayici);
  kap.zamanlayici = setTimeout(() => kap.classList.remove('gorunur'), 2200);
}
