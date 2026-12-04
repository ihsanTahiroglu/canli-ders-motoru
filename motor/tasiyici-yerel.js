// Aynı tarayıcıdaki sekmeler arası taşıyıcı (BroadcastChannel). Ağ gerektirmez.
// Tahta ile eğitmen ekranı aynı bilgisayarda açıksa ya da testlerde bu yeterlidir.
// "Saklı" (retained) mesajlar localStorage'da tutulur; yeni açılan sekme son durumu alır.

export class YerelTasiyici {
  constructor(konu, alici) {
    this.konu = konu;
    this.alici = alici;
    this.ad = 'yerel';
    this.kanal = null;
  }

  async baslat() {
    if (typeof BroadcastChannel === 'undefined') return false;
    this.kanal = new BroadcastChannel(`cdm-${this.konu}`);
    this.kanal.onmessage = (olay) => {
      const { alt, veri } = olay.data || {};
      if (alt) this.alici(alt, veri, false);
    };
    // Saklı mesajları yeni abone gibi teslim et.
    for (let i = 0; i < localStorage.length; i++) {
      const anahtar = localStorage.key(i);
      const onek = `cdm-sakli-${this.konu}-`;
      if (anahtar && anahtar.startsWith(onek)) {
        this.alici(anahtar.slice(onek.length), localStorage.getItem(anahtar), true);
      }
    }
    return true;
  }

  yayinla(alt, veri, sakla = false) {
    if (!this.kanal) return;
    if (sakla) {
      try { localStorage.setItem(`cdm-sakli-${this.konu}-${alt}`, veri); } catch { /* kota dolu */ }
    }
    this.kanal.postMessage({ alt, veri });
  }

  kapat() {
    if (this.kanal) this.kanal.close();
    this.kanal = null;
  }
}
