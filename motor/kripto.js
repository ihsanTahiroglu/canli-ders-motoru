// Tarayıcının yerleşik Web Crypto API'si üzerinde küçük yardımcılar.
// - Eğitmen komutları ECDSA P-256 ile İMZALANIR: özel anahtar yalnız eğitmen cihazında,
//   açık anahtar bağlantıda. Tahta ve katılımcılar imzayı doğrular, kimse taklit edemez.
// - Tüm mesajlar oda sırrından türetilen AES-GCM anahtarıyla ŞİFRELENİR: aracı sunucu
//   (MQTT) içeriği okuyamaz. Oda sırrı bağlantının # kısmındadır, sunucuya gitmez.
// Not: Web Crypto yalnız güvenli bağlamda (https veya localhost) çalışır.

const metinKodla = new TextEncoder();
const metinCoz = new TextDecoder();

export function kriptoVarMi() {
  return typeof crypto !== 'undefined' && !!crypto.subtle;
}

export function b64Kodla(baytlar) {
  let ikili = '';
  const dizi = new Uint8Array(baytlar);
  for (let i = 0; i < dizi.length; i++) ikili += String.fromCharCode(dizi[i]);
  return btoa(ikili).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64Coz(metin) {
  const standart = metin.replace(/-/g, '+').replace(/_/g, '/');
  const ikili = atob(standart + '==='.slice((standart.length + 3) % 4));
  const dizi = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) dizi[i] = ikili.charCodeAt(i);
  return dizi;
}

export function rastgeleSir(baytSayisi = 16) {
  return b64Kodla(crypto.getRandomValues(new Uint8Array(baytSayisi)));
}

/** Okunaklı kısa kod (karıştırılan 0/O, 1/I yok). */
export function kisaKod(uzunluk = 6) {
  const harfler = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const rastgele = crypto.getRandomValues(new Uint8Array(uzunluk));
  return Array.from(rastgele, (b) => harfler[b % harfler.length]).join('');
}

export async function ozet(metin) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', metinKodla.encode(metin)));
}

export async function ozetHex(metin, uzunluk = 16) {
  return Array.from(await ozet(metin), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, uzunluk);
}

const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' };
const IMZA = { name: 'ECDSA', hash: 'SHA-256' };

/** Yeni eğitmen anahtar çifti. ozelJwk yalnız eğitmen cihazında saklanır. */
export async function anahtarCiftiOlustur() {
  const cift = await crypto.subtle.generateKey(ECDSA, true, ['sign', 'verify']);
  const acikHam = await crypto.subtle.exportKey('raw', cift.publicKey);
  const ozelJwk = await crypto.subtle.exportKey('jwk', cift.privateKey);
  return { ozel: cift.privateKey, acik: b64Kodla(acikHam), ozelJwk };
}

export async function ozelAnahtarIceAl(jwk) {
  return crypto.subtle.importKey('jwk', jwk, ECDSA, false, ['sign']);
}

export async function acikAnahtarIceAl(b64) {
  return crypto.subtle.importKey('raw', b64Coz(b64), ECDSA, false, ['verify']);
}

export async function imzala(ozelAnahtar, metin) {
  return b64Kodla(await crypto.subtle.sign(IMZA, ozelAnahtar, metinKodla.encode(metin)));
}

export async function imzaDogrula(acikAnahtar, metin, imza) {
  try {
    return await crypto.subtle.verify(IMZA, acikAnahtar, b64Coz(imza), metinKodla.encode(metin));
  } catch {
    return false;
  }
}

/** Oda sırrından konu adı ve AES anahtarı türetir. */
export async function odaAnahtarlari(odaSirri) {
  const konu = await ozetHex(`cdm-konu|${odaSirri}`, 20);
  const hamAnahtar = await ozet(`cdm-sifre|${odaSirri}`);
  const aes = await crypto.subtle.importKey('raw', hamAnahtar, 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { konu, aes };
}

export async function sifrele(aes, nesne) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const veri = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, metinKodla.encode(JSON.stringify(nesne)));
  const birlesik = new Uint8Array(12 + veri.byteLength);
  birlesik.set(iv, 0);
  birlesik.set(new Uint8Array(veri), 12);
  return b64Kodla(birlesik);
}

/** Çözemezse (yanlış oda, bozuk veri) null döner. */
export async function coz(aes, metin) {
  try {
    const birlesik = b64Coz(metin);
    const veri = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: birlesik.slice(0, 12) }, aes, birlesik.slice(12));
    return JSON.parse(metinCoz.decode(veri));
  } catch {
    return null;
  }
}
