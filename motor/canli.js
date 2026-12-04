// Canlı ders kanalı: şifreli mesajlaşma + imzalı eğitmen durumu + yanıt akışı.
// Alt konular:
//   durum    (saklı)  eğitmen imzalı ders durumu: kilit, slayt, etkinlik ayarları
//   yanit             katılımcı yanıtı (imzasız, şifreli)
//   yanitlar (saklı)  tüm yanıtların birleşik kopyası: geç katılan tahta/eğitmen için
// Taşıyıcılar: aynı tarayıcı (BroadcastChannel) + cihazlar arası (MQTT). Aynı mesaj
// iki yoldan gelebilir; "mid" ile tekilleştirilir.

import { odaAnahtarlari, sifrele, coz, acikAnahtarIceAl, ozelAnahtarIceAl, imzala, imzaDogrula, rastgeleSir } from './kripto.js';
import { YerelTasiyici } from './tasiyici-yerel.js';
import { MqttTasiyici } from './tasiyici-mqtt.js';

export class CanliKanal {
  /**
   * @param oturum   baglanti.js oturum nesnesi
   * @param ozelJwk  yalnız eğitmen cihazında: imzalama anahtarı
   */
  constructor(oturum, ozelJwk = null) {
    this.oturum = oturum;
    this.ozelJwk = ozelJwk;
    this.dinleyiciler = { durum: [], yanit: [], yanitlar: [], baglanti: [] };
    this.gorulenler = new Set();
    this.sonDurumSirasi = 0;
    this.tasiyicilar = [];
    this.baglantiDurumu = { yerel: 'kapali', mqtt: 'kapali' };
  }

  get yonetebilir() {
    return !!this.ozel;
  }

  on(olay, fn) {
    this.dinleyiciler[olay].push(fn);
    return this;
  }

  bildir(olay, ...arg) {
    for (const fn of this.dinleyiciler[olay]) {
      try { fn(...arg); } catch (hata) { console.error(hata); }
    }
  }

  async baslat() {
    const { konu, aes } = await odaAnahtarlari(this.oturum.odaSirri);
    this.aes = aes;
    this.acik = await acikAnahtarIceAl(this.oturum.acikAnahtar);
    if (this.ozelJwk) this.ozel = await ozelAnahtarIceAl(this.ozelJwk);

    const alici = (alt, veri, sakli) => this.mesajGeldi(alt, veri, sakli);
    const yerel = new YerelTasiyici(konu, alici);
    this.tasiyicilar.push(yerel);
    this.baglantiDurumu.yerel = (await yerel.baslat()) ? 'bagli' : 'yok';
    if (!this.oturum.yalnizYerel) {
      const mqtt = new MqttTasiyici(konu, alici, {
        aracilar: this.oturum.aracilar,
        durumBildir: (durum, adres) => {
          this.baglantiDurumu.mqtt = durum;
          this.baglantiDurumu.araci = adres;
          this.bildir('baglanti', { ...this.baglantiDurumu });
        },
      });
      this.tasiyicilar.push(mqtt);
      await mqtt.baslat();
    }
    this.bildir('baglanti', { ...this.baglantiDurumu });
    return this;
  }

  async gonder(alt, govde, sakla) {
    const mid = rastgeleSir(8);
    this.gorulenler.add(mid);
    const sifreli = await sifrele(this.aes, { mid, ...govde });
    for (const t of this.tasiyicilar) t.yayinla(alt, sifreli, sakla);
  }

  async mesajGeldi(alt, veri, sakli) {
    if (!this.aes || typeof veri !== 'string' || veri.length > 200000) return;
    const mesaj = await coz(this.aes, veri);
    if (!mesaj || typeof mesaj.mid !== 'string') return;
    if (this.gorulenler.has(mesaj.mid)) return;
    this.gorulenler.add(mesaj.mid);
    if (this.gorulenler.size > 5000) this.gorulenler = new Set([...this.gorulenler].slice(-2500));

    if (alt === 'durum') {
      if (typeof mesaj.govde !== 'string' || typeof mesaj.imza !== 'string') return;
      if (!(await imzaDogrula(this.acik, mesaj.govde, mesaj.imza))) {
        console.warn('İmzası doğrulanamayan durum mesajı yok sayıldı.');
        return;
      }
      let durum;
      try { durum = JSON.parse(mesaj.govde); } catch { return; }
      if (!Number.isFinite(durum.sira) || durum.sira <= this.sonDurumSirasi) return; // eski ya da tekrar
      this.sonDurumSirasi = durum.sira;
      this.bildir('durum', durum, { sakli });
    } else if (alt === 'yanit') {
      this.bildir('yanit', mesaj.yanit);
    } else if (alt === 'yanitlar') {
      this.bildir('yanitlar', mesaj.harita);
    }
  }

  /** Eğitmen: durumu imzalayıp saklı olarak yayımlar. */
  async durumYayinla(durum) {
    if (!this.ozel) throw new Error('Bu cihazda eğitmen anahtarı yok.');
    const sira = Math.max(Date.now(), this.sonDurumSirasi + 1);
    this.sonDurumSirasi = sira;
    const govde = JSON.stringify({ ...durum, sira });
    const imza = await imzala(this.ozel, govde);
    await this.gonder('durum', { govde, imza }, true);
    return sira;
  }

  async yanitGonder(yanit) {
    await this.gonder('yanit', { yanit }, false);
  }

  async yanitlarYayinla(harita) {
    await this.gonder('yanitlar', { harita }, true);
  }

  kapat() {
    for (const t of this.tasiyicilar) t.kapat();
    this.tasiyicilar = [];
  }
}

/** Boş (başlamamış) ders durumu. */
export function ilkDurum(oturum) {
  return { kurs: oturum.kurs, ders: oturum.ders, basladi: false, bitti: false, slayt: 0, etkinlikler: {} };
}
