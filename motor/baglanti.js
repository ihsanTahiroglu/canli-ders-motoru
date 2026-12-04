// Ders oturumu bağlantıları. Bir oturum = oda sırrı + eğitmenin açık anahtarı + kurs + ders.
// Bağlantı biçimi:  tahta.html#o=<oda sırrı>&a=<açık anahtar>&k=<kurs>&d=<ders>
// Her şey "#" sonrasında: sunucuya (GitHub Pages) hiç gönderilmez.
// Özel anahtar YALNIZ eğitmen cihazının localStorage'ında durur; bağlantılarda yoktur.

import { anahtarCiftiOlustur, rastgeleSir } from './kripto.js';

const EGITMEN_ONEKI = 'cdm-egitmen-';

/** location.hash'ten oturum bilgisini okur. Eksikse null. */
export function oturumOku(hash = location.hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const oturum = {
    odaSirri: p.get('o') || '',
    acikAnahtar: p.get('a') || '',
    kurs: p.get('k') || '',
    ders: p.get('d') || '',
    aracilar: (p.get('s') || '').split(',').filter(Boolean),
    yalnizYerel: p.get('y') === '1',
  };
  if (!oturum.odaSirri || !oturum.acikAnahtar || !oturum.kurs || !oturum.ders) return null;
  if (!/^[\w-]{16,64}$/.test(oturum.odaSirri) || !/^[\w-]{80,100}$/.test(oturum.acikAnahtar)) return null;
  if (!/^[a-z0-9-]+$/.test(oturum.kurs) || !/^[a-z0-9-]+$/.test(oturum.ders)) return null;
  return oturum;
}

/** Oturumdan hash metni üretir (özel anahtar ASLA eklenmez). */
export function oturumHash(oturum) {
  const p = new URLSearchParams({ o: oturum.odaSirri, a: oturum.acikAnahtar, k: oturum.kurs, d: oturum.ders });
  if (oturum.aracilar && oturum.aracilar.length) p.set('s', oturum.aracilar.join(','));
  if (oturum.yalnizYerel) p.set('y', '1');
  return `#${p.toString()}`;
}

/** Sitenin kök adresi (GitHub Pages alt klasöründe de doğru çalışır). */
export function siteKoku() {
  return new URL('./', location.href).href.replace(/[^/]*$/, '');
}

export function sayfaBaglantisi(sayfa, oturum) {
  return `${siteKoku()}${sayfa}${oturumHash(oturum)}`;
}

/** Yeni ders oturumu: anahtar çifti üretir, özel anahtarı bu cihaza kaydeder. */
export async function yeniOturum(kurs, ders, secenek = {}) {
  const cift = await anahtarCiftiOlustur();
  const oturum = {
    odaSirri: rastgeleSir(16), acikAnahtar: cift.acik, kurs, ders,
    aracilar: secenek.aracilar || [], yalnizYerel: !!secenek.yalnizYerel,
  };
  localStorage.setItem(EGITMEN_ONEKI + oturum.odaSirri, JSON.stringify({
    ozelJwk: cift.ozelJwk, oturum, olusturma: Date.now(),
  }));
  return oturum;
}

/** Bu cihaz bu oturumun eğitmeni mi? Öyleyse özel anahtarın JWK'sini döndürür. */
export function egitmenAnahtari(odaSirri) {
  try {
    const kayit = JSON.parse(localStorage.getItem(EGITMEN_ONEKI + odaSirri) || 'null');
    return kayit ? kayit.ozelJwk : null;
  } catch {
    return null;
  }
}

/** Bu cihazda başlatılmış oturumlar (en yeni önce). Yedi günden eskiler silinir. */
export function kayitliOturumlar() {
  const liste = [];
  const sinir = Date.now() - 7 * 24 * 3600 * 1000;
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const anahtar = localStorage.key(i);
    if (!anahtar || !anahtar.startsWith(EGITMEN_ONEKI)) continue;
    try {
      const kayit = JSON.parse(localStorage.getItem(anahtar));
      if (kayit.olusturma < sinir) { localStorage.removeItem(anahtar); continue; }
      liste.push(kayit);
    } catch {
      localStorage.removeItem(anahtar);
    }
  }
  return liste.sort((a, b) => b.olusturma - a.olusturma);
}

/** Katılımcının bu odadaki anonim kimliği (ad sorulmaz). */
export function katilimciKimligi(odaSirri) {
  const anahtar = `cdm-kim-${odaSirri.slice(0, 12)}`;
  let kim = localStorage.getItem(anahtar);
  if (!kim) {
    kim = rastgeleSir(9);
    localStorage.setItem(anahtar, kim);
  }
  return kim;
}
