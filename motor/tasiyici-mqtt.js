// Cihazlar arası taşıyıcı: WebSocket üzerinden MQTT 3.1.1 (yalnız QoS 0).
// Kütüphanesiz, küçük bir istemci: CONNECT, SUBSCRIBE, PUBLISH (retain), PINGREQ.
// Aracı listesi sırayla denenir; bağlantı koparsa artan bekleme ile yeniden bağlanır.
// Mesajlar canli.js'de zaten şifrelenmiş olarak gelir; aracı içeriği göremez.

export const VARSAYILAN_ARACILAR = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

const kodla = new TextEncoder();
const coz = new TextDecoder();

function uzunlukKodla(n) {
  const baytlar = [];
  do {
    let b = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) b |= 0x80;
    baytlar.push(b);
  } while (n > 0);
  return baytlar;
}

function metinAlani(metin) {
  const b = kodla.encode(metin);
  return [b.length >> 8, b.length & 0xff, ...b];
}

function paket(ilkBayt, govde) {
  return new Uint8Array([ilkBayt, ...uzunlukKodla(govde.length), ...govde]);
}

export class MqttTasiyici {
  constructor(konu, alici, secenek = {}) {
    this.konu = konu;
    this.alici = alici;
    this.ad = 'mqtt';
    this.aracilar = secenek.aracilar && secenek.aracilar.length ? secenek.aracilar : VARSAYILAN_ARACILAR;
    this.durumBildir = secenek.durumBildir || (() => {});
    this.sira = 0;
    this.ws = null;
    this.bagli = false;
    this.kapatildi = false;
    this.bekleyen = [];
    this.tampon = new Uint8Array(0);
    this.bekleme = 1000;
  }

  async baslat() {
    this.baglan();
    return true;
  }

  baglan() {
    if (this.kapatildi) return;
    const adres = this.aracilar[this.sira % this.aracilar.length];
    this.durumBildir('baglaniyor', adres);
    let ws;
    try {
      ws = new WebSocket(adres, 'mqtt');
    } catch {
      this.sonrakiAraci();
      return;
    }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    const zamanAsimi = setTimeout(() => { if (!this.bagli) ws.close(); }, 6000);
    ws.onopen = () => {
      const istemci = `cdm-${Math.random().toString(36).slice(2, 12)}`;
      const govde = [...metinAlani('MQTT'), 4, 0x02, 0, 30, ...metinAlani(istemci)];
      ws.send(paket(0x10, govde));
    };
    ws.onmessage = (olay) => this.veriGeldi(new Uint8Array(olay.data));
    ws.onclose = () => {
      clearTimeout(zamanAsimi);
      clearInterval(this.nabiz);
      const oncedenBagliydi = this.bagli;
      this.bagli = false;
      this.ws = null;
      if (this.kapatildi) return;
      this.durumBildir('koptu', adres);
      if (!oncedenBagliydi) this.sonrakiAraci();
      else setTimeout(() => this.baglan(), 500);
    };
    ws.onerror = () => { /* onclose ardından gelir */ };
  }

  sonrakiAraci() {
    this.sira++;
    const tamTur = this.sira % this.aracilar.length === 0;
    const gecikme = tamTur ? this.bekleme : 200;
    if (tamTur) this.bekleme = Math.min(this.bekleme * 2, 15000);
    setTimeout(() => this.baglan(), gecikme);
  }

  veriGeldi(parca) {
    const birlesik = new Uint8Array(this.tampon.length + parca.length);
    birlesik.set(this.tampon);
    birlesik.set(parca, this.tampon.length);
    this.tampon = birlesik;
    for (;;) {
      if (this.tampon.length < 2) return;
      let carpan = 1, uzunluk = 0, i = 1, b;
      do {
        if (i >= this.tampon.length) return;
        b = this.tampon[i++];
        uzunluk += (b & 0x7f) * carpan;
        carpan *= 128;
      } while (b & 0x80);
      if (this.tampon.length < i + uzunluk) return;
      this.paketIsle(this.tampon[0], this.tampon.subarray(i, i + uzunluk));
      this.tampon = this.tampon.slice(i + uzunluk);
    }
  }

  paketIsle(ilkBayt, govde) {
    const tur = ilkBayt >> 4;
    if (tur === 2) { // CONNACK
      if (govde[1] !== 0) { this.ws.close(); return; }
      this.bagli = true;
      this.bekleme = 1000;
      this.durumBildir('bagli', this.aracilar[this.sira % this.aracilar.length]);
      const filtre = `cdm/${this.konu}/#`;
      this.ws.send(paket(0x82, [0, 1, ...metinAlani(filtre), 0]));
      this.nabiz = setInterval(() => this.ws && this.ws.readyState === 1 && this.ws.send(new Uint8Array([0xc0, 0])), 20000);
      const bekleyen = this.bekleyen;
      this.bekleyen = [];
      bekleyen.forEach(([alt, veri, sakla]) => this.yayinla(alt, veri, sakla));
    } else if (tur === 3) { // PUBLISH
      const sakliMi = (ilkBayt & 1) === 1;
      const qos = (ilkBayt >> 1) & 3;
      const konuUzunlugu = (govde[0] << 8) | govde[1];
      const konu = coz.decode(govde.subarray(2, 2 + konuUzunlugu));
      const yukBasi = 2 + konuUzunlugu + (qos > 0 ? 2 : 0);
      const yuk = coz.decode(govde.subarray(yukBasi));
      const onek = `cdm/${this.konu}/`;
      if (konu.startsWith(onek) && yuk) this.alici(konu.slice(onek.length), yuk, sakliMi);
    }
  }

  yayinla(alt, veri, sakla = false) {
    if (!this.bagli || !this.ws) {
      // Bağlanınca gönderilmek üzere sırada tut; aynı saklı konunun yalnız sonuncusu kalsın.
      if (sakla) this.bekleyen = this.bekleyen.filter(([a, , s]) => !(s && a === alt));
      this.bekleyen.push([alt, veri, sakla]);
      if (this.bekleyen.length > 50) this.bekleyen.shift();
      return;
    }
    const govde = [...metinAlani(`cdm/${this.konu}/${alt}`), ...kodla.encode(veri)];
    this.ws.send(paket(0x30 | (sakla ? 1 : 0), govde));
  }

  kapat() {
    this.kapatildi = true;
    clearInterval(this.nabiz);
    if (this.ws) {
      try { this.ws.send(new Uint8Array([0xe0, 0])); } catch { /* zaten kapalı */ }
      this.ws.close();
    }
  }
}
