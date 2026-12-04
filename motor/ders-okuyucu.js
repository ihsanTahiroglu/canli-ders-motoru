// Ders dosyası (.md) → ders nesnesi.
// Biçim: YAML ön bilgi + gövde. "# " = akış aşaması (ön bilgideki akis[] ile aynı sırada),
// "## " = slayt. Kılavuz satırları: AMAÇ:, SÖYLE:, YAP:, SOR:, CEVAP:. Ayrıntı: docs/ders-bicimi.md
// DOM kullanmaz; tarayıcı ve Node (scripts/dogrula.mjs) aynı kodu çalıştırır.

import { onBilgiAyir, yamlAyristir } from './yaml.js';
import { bloklaraAyir } from './markdown.js';

export const ETKINLIK_TURLERI = ['oylama', 'yoklama', 'kelime', 'pano', 'olcek'];

const ONEKLER = {
  'AMAÇ': 'amac', 'AMAC': 'amac',
  'SÖYLE': 'soyle', 'SOYLE': 'soyle', 'SÖYLEYİN': 'soyle',
  'YAP': 'yap', 'YAPIN': 'yap',
  'SOR': 'sor', 'SORUN': 'sor',
  'CEVAP': 'cevap',
  'ETİKET': 'etiket', 'ETIKET': 'etiket',
  'KAYNAK': 'kaynak',
  'ARAÇ': 'arac', 'ARAC': 'arac',
  'NOT': 'not',
  'GÖRSEL': 'gorsel', 'GORSEL': 'gorsel',
};
const ONEK_DESENI = new RegExp(`^(${Object.keys(ONEKLER).join('|')})\\s*:\\s*(.*)$`);

export class DersHatasi extends Error {}

/** Ders metnini okur. Hata varsa DersHatasi fırlatır; küçük sorunlar ders.uyarilar'a yazılır. */
export function dersOku(metin, kaynakAdi = 'ders.md') {
  const hatalar = [];
  const uyarilar = [];
  let parca;
  try {
    parca = onBilgiAyir(metin);
  } catch (hata) {
    throw new DersHatasi(`${kaynakAdi}: ön bilgi okunamadı. ${hata.message}`);
  }
  const meta = parca.onBilgi;
  onBilgiDenetle(meta, hatalar);

  const asamalar = (meta.akis || []).map((a, i) => ({
    sira: i, ad: a.ad, sure: String(a.sure ?? ''), amac: a.amac || '',
    giris: yeniSlayt(a.ad, 0), slaytlar: [], bulundu: false,
  }));

  let asamaNo = -1;
  let slayt = null;
  let fence = null;
  const satirlar = parca.govde.split('\n');

  satirlar.forEach((satir, i) => {
    const satirNo = parca.govdeBaslangicSatiri + i;
    if (fence) {
      if (/^\s*```\s*$/.test(satir)) { fenceKapat(fence, slayt, hatalar, satirNo); fence = null; }
      else fence.satirlar.push(satir);
      return;
    }
    const fenceBasi = satir.match(/^\s*```\s*(etkinlik|istem)\s*$/);
    if (fenceBasi) {
      if (!slayt) { hatalar.push(`satır ${satirNo}: ${fenceBasi[1]} bloğu bir slaytın (##) içinde olmalı`); }
      fence = { tur: fenceBasi[1], satirlar: [], satirNo };
      return;
    }
    const asamaBasi = satir.match(/^#\s+(.+?)\s*$/);
    if (asamaBasi) {
      asamaNo++;
      const asama = asamalar[asamaNo];
      if (!asama) { hatalar.push(`satır ${satirNo}: "${asamaBasi[1]}" akışta yok (akis[] ${asamalar.length} aşama)`); return; }
      if (asama.ad !== asamaBasi[1]) {
        hatalar.push(`satır ${satirNo}: ${asamaNo + 1}. aşama başlığı "${asamaBasi[1]}", akışta "${asama.ad}"`);
      }
      asama.bulundu = true;
      slayt = asama.giris;
      slayt.satir = satirNo;
      return;
    }
    const slaytBasi = satir.match(/^##\s+(.+?)\s*$/);
    if (slaytBasi) {
      if (asamaNo < 0 || !asamalar[asamaNo]) { hatalar.push(`satır ${satirNo}: slayt bir aşamanın (#) altında olmalı`); return; }
      slayt = yeniSlayt(slaytBasi[1], satirNo);
      asamalar[asamaNo].slaytlar.push(slayt);
      return;
    }
    if (!slayt) {
      if (satir.trim()) uyarilar.push(`satır ${satirNo}: ilk aşamadan önceki metin yok sayıldı`);
      return;
    }
    const onek = satir.trim().match(ONEK_DESENI);
    if (onek) { onekIsle(slayt, ONEKLER[onek[1]], onek[2].trim(), satirNo, hatalar); return; }
    slayt.hamSatirlar.push(satir);
  });
  if (fence) hatalar.push(`satır ${fence.satirNo}: \`\`\`${fence.tur} bloğu kapanmamış`);

  asamalar.forEach((a) => { if (!a.bulundu) hatalar.push(`"${a.ad}" aşaması gövdede yok (# ${a.ad})`); });
  for (const asama of asamalar) {
    for (const s of [asama.giris, ...asama.slaytlar]) {
      s.bloklar = bloklaraAyir(s.hamSatirlar);
      delete s.hamSatirlar;
    }
    delete asama.bulundu;
  }
  etkinlikKimlikleri(meta.id, asamalar, hatalar);

  if (hatalar.length) throw new DersHatasi(`${kaynakAdi}:\n- ${hatalar.join('\n- ')}`);
  return { ...meta, asamalar, uyarilar };
}

function yeniSlayt(baslik, satir) {
  return { baslik, satir, etiket: '', amac: '', kilavuz: [], hamSatirlar: [], kaynak: '', arac: '', not: '', gorsel: null, etkinlik: null, istem: null };
}

function onekIsle(slayt, tur, deger, satirNo, hatalar) {
  switch (tur) {
    case 'soyle': case 'yap': case 'sor':
      slayt.kilavuz.push({ tur, metin: deger });
      break;
    case 'cevap': {
      const son = slayt.kilavuz[slayt.kilavuz.length - 1];
      if (!son || son.tur !== 'sor') hatalar.push(`satır ${satirNo}: CEVAP bir SOR satırından hemen sonra gelmeli`);
      else son.cevap = deger;
      break;
    }
    case 'gorsel': {
      const [yol, alt = ''] = deger.split('|').map((p) => p.trim());
      slayt.gorsel = { yol, alt };
      break;
    }
    default:
      slayt[tur] = deger;
  }
}

function fenceKapat(fence, slayt, hatalar, satirNo) {
  if (!slayt) return;
  const metin = fence.satirlar.join('\n');
  if (fence.tur === 'istem') {
    slayt.istem = metin.replace(/^\n+|\n+$/g, '');
    return;
  }
  let veri;
  try { veri = yamlAyristir(metin); } catch (hata) { hatalar.push(`satır ${fence.satirNo}: etkinlik YAML hatası. ${hata.message}`); return; }
  const sorun = etkinlikDenetle(veri);
  if (sorun) { hatalar.push(`satır ${fence.satirNo}–${satirNo}: ${sorun}`); return; }
  slayt.etkinlik = { soru: slayt.baslik, ...veri };
}

/** Etkinlik tanımını denetler; sorun varsa açıklamasını döndürür. */
export function etkinlikDenetle(e) {
  if (!e || typeof e !== 'object') return 'etkinlik bir eşleme olmalı';
  if (!ETKINLIK_TURLERI.includes(e.tur)) return `etkinlik türü "${e.tur}" geçersiz (${ETKINLIK_TURLERI.join(', ')})`;
  if (e.tur === 'oylama' || e.tur === 'yoklama') {
    if (!Array.isArray(e.secenekler) || e.secenekler.length < 2) return `${e.tur}: en az 2 seçenek gerekli`;
    if (e.secenekler.length > 6) return `${e.tur}: en fazla 6 seçenek`;
  }
  if (e.tur === 'yoklama') {
    if (!Number.isInteger(e.dogru) || e.dogru < 1 || e.dogru > e.secenekler.length) {
      return 'yoklama: "dogru" 1 ile seçenek sayısı arasında bir sayı olmalı';
    }
  }
  if (e.tur === 'olcek' && e.secenekler) return 'olcek: seçenek verilmez (1–5 sabit)';
  return null;
}

function onBilgiDenetle(meta, hatalar) {
  for (const alan of ['id', 'baslik', 'sure']) if (meta[alan] === undefined) hatalar.push(`ön bilgide "${alan}" yok`);
  if (meta.id && !/^[a-z0-9-]+$/.test(meta.id)) hatalar.push('id yalnız küçük harf, rakam ve tire içermeli');
  if (!Array.isArray(meta.akis) || !meta.akis.length) { hatalar.push('ön bilgide "akis" listesi yok'); return; }
  meta.akis.forEach((a, i) => { if (!a || !a.ad) hatalar.push(`akis[${i}]: "ad" yok`); });
  if (meta.kazanimlar && !Array.isArray(meta.kazanimlar)) hatalar.push('"kazanimlar" liste olmalı');
  if (meta.dosyalar) {
    if (!Array.isArray(meta.dosyalar)) hatalar.push('"dosyalar" liste olmalı');
    else meta.dosyalar.forEach((d, i) => { if (!d.ad || !d.yol) hatalar.push(`dosyalar[${i}]: "ad" ve "yol" gerekli`); });
  }
}

function etkinlikKimlikleri(dersId, asamalar, hatalar) {
  const gorulen = new Set();
  for (const asama of asamalar) {
    for (const slayt of asama.slaytlar) {
      if (!slayt.etkinlik) continue;
      const kimlik = slayt.etkinlik.id || `${asama.sira + 1}-${sadelestir(slayt.baslik)}`;
      if (!/^[a-z0-9-]{1,64}$/.test(kimlik)) hatalar.push(`etkinlik kimliği yalnız küçük harf, rakam, tire olmalı: ${kimlik}`);
      if (gorulen.has(kimlik)) hatalar.push(`etkinlik kimliği yineleniyor: ${kimlik}`);
      gorulen.add(kimlik);
      slayt.etkinlik.id = kimlik;
    }
  }
}

/** Türkçe başlığı kısa, ASCII bir kimliğe çevirir. */
export function sadelestir(metin) {
  const harita = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' };
  return String(metin).replace(/[çğıİöşüÇĞÖŞÜ]/g, (h) => harita[h]).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
}
