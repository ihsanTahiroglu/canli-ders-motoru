// Tahta eşleme: sınıf bilgisayarı 6 haneli bir kod gösterir, eğitmen telefonuna bu kodu
// girer, telefon tahtaya oturum bağlantısını (yalnız AÇIK bilgiler) şifreli gönderir.
// Böylece uzun bağlantıyı sınıf bilgisayarına yazmak gerekmez. Özel anahtar gönderilmez.

import { odaAnahtarlari, sifrele, coz, kisaKod } from './kripto.js';
import { YerelTasiyici } from './tasiyici-yerel.js';
import { MqttTasiyici } from './tasiyici-mqtt.js';

async function eslemeKanali(kod, alici, aracilar = []) {
  const { konu, aes } = await odaAnahtarlari(`esle|${kod.toUpperCase()}`);
  const tasiyicilar = [];
  const ham = async (alt, veri) => {
    const mesaj = await coz(aes, veri);
    if (mesaj) alici(alt, mesaj);
  };
  const yerel = new YerelTasiyici(`esle-${konu}`, ham);
  await yerel.baslat();
  tasiyicilar.push(yerel);
  {
    const mqtt = new MqttTasiyici(`esle-${konu}`, ham, { aracilar });
    await mqtt.baslat();
    tasiyicilar.push(mqtt);
  }
  return {
    gonder: async (alt, nesne) => {
      const veri = await sifrele(aes, nesne);
      tasiyicilar.forEach((t) => t.yayinla(alt, veri, false));
    },
    kapat: () => tasiyicilar.forEach((t) => t.kapat()),
  };
}

/** Tahta tarafı: kod üretir ve bağlantı gelene kadar bekler. */
export async function eslemeBekle(bulundu, aracilar = []) {
  const kod = kisaKod(6);
  const kanal = await eslemeKanali(kod, async (alt, mesaj) => {
    if (alt !== 'baglanti' || typeof mesaj.hash !== 'string' || !mesaj.hash.startsWith('#o=')) return;
    await kanal.gonder('tamam', { zaman: Date.now() });
    setTimeout(() => { kanal.kapat(); bulundu(mesaj.hash); }, 300);
  }, aracilar);
  return { kod, kapat: kanal.kapat };
}

/** Eğitmen tarafı: tahtadaki kodu alıp oturum bağlantısını gönderir. 20 sn içinde onay bekler. */
export async function eslemeGonder(kod, hash, aracilar = []) {
  const temizKod = String(kod).toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (temizKod.length !== 6) throw new Error('Kod 6 karakter olmalı.');
  return new Promise((coz_, reddet) => {
    let tekrar;
    let bitti = false;
    let kanalRef = { kapat() {} };
    eslemeKanali(temizKod, (alt) => {
      if (alt === 'tamam' && !bitti) {
        bitti = true;
        clearInterval(tekrar);
        kanalRef.kapat();
        coz_(true);
      }
    }, aracilar).then((kanal) => {
      kanalRef = kanal;
      const gonder = () => kanal.gonder('baglanti', { hash });
      gonder();
      tekrar = setInterval(gonder, 2000);
      setTimeout(() => {
        if (bitti) return;
        bitti = true;
        clearInterval(tekrar);
        kanal.kapat();
        reddet(new Error('Tahta yanıt vermedi. Kodu ve tahtanın internet bağlantısını kontrol edin.'));
      }, 20000);
    }, reddet);
  });
}
