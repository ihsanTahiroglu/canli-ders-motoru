// Katılımcı yanıtlarını toplar ve etkinlik türüne göre özetler. DOM kullanmaz.
// Yapı: { [etkinlikId]: { [anahtar]: { deger, zaman, tur } } }
//   anahtar = katılımcı kimliği (oylama/yoklama/ölçek: kişi başı tek yanıt, son yanıt geçerli)
//             ya da kimlik:sıra (pano: kişi başı en fazla 3 kayıt)
//   tur = eğitmenin "sıfırla" sayacı; eski turun yanıtları özete girmez.

export const SINIRLAR = { panoMetni: 280, kelime: 24, panoKisiBasi: 3, kelimeKisiBasi: 3 };

export function kelimeTemizle(metin) {
  return String(metin || '').toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, ' ').trim().slice(0, SINIRLAR.kelime);
}

/** Gelen yanıtın biçimini denetler; uygunsuzsa null döner. */
export function yanitTemizle(yanit) {
  if (!yanit || typeof yanit !== 'object') return null;
  const { etkinlik, anahtar, deger, zaman, tur } = yanit;
  // Kimlikler ders-okuyucu.js'teki kuralla aynı: yalnız küçük harf, rakam, tire.
  // Bu aynı zamanda "__proto__" gibi anahtarlarla prototip kirletmeyi engeller.
  if (typeof etkinlik !== 'string' || !/^[a-z0-9-]{1,64}$/.test(etkinlik)) return null;
  if (typeof anahtar !== 'string' || !/^[\w-]{6,20}(:\d)?$/.test(anahtar)) return null;
  if (!Number.isFinite(zaman) || !Number.isInteger(tur) || tur < 0) return null;
  let temiz;
  if (Number.isInteger(deger) && deger >= 0 && deger <= 6) temiz = deger;
  else if (typeof deger === 'string') temiz = deger.trim().slice(0, SINIRLAR.panoMetni);
  else if (Array.isArray(deger)) temiz = deger.slice(0, SINIRLAR.kelimeKisiBasi).map(kelimeTemizle).filter(Boolean);
  else return null;
  return { etkinlik, anahtar, deger: temiz, zaman, tur };
}

export class YanitDeposu {
  constructor(kayitAnahtari = null) {
    this.kayitAnahtari = kayitAnahtari;
    this.veri = Object.create(null);
    if (kayitAnahtari && typeof localStorage !== 'undefined') {
      try { this.birlestir(JSON.parse(localStorage.getItem(kayitAnahtari) || '{}')); } catch { /* bozuk kayıt */ }
    }
  }

  /** Tek yanıt ekler. Değişiklik olduysa true. */
  ekle(hamYanit) {
    const degisti = this.ekleSessiz(hamYanit);
    if (degisti) this.kaydet();
    return degisti;
  }

  /** Başka bir cihazın deposuyla birleştirir (her anahtarda en yeni kazanır). */
  birlestir(harita) {
    if (!harita || typeof harita !== 'object') return false;
    let degisti = false;
    for (const [etkinlik, yanitlar] of Object.entries(harita)) {
      if (!yanitlar || typeof yanitlar !== 'object') continue;
      for (const [anahtar, k] of Object.entries(yanitlar)) {
        if (k && this.ekleSessiz({ etkinlik, anahtar, ...k })) degisti = true;
      }
    }
    if (degisti) this.kaydet();
    return degisti;
  }

  ekleSessiz(hamYanit) {
    const y = yanitTemizle(hamYanit);
    if (!y) return false;
    const etkinlik = (this.veri[y.etkinlik] ||= Object.create(null));
    const onceki = etkinlik[y.anahtar];
    if (onceki && onceki.zaman >= y.zaman) return false;
    etkinlik[y.anahtar] = { deger: y.deger, zaman: y.zaman, tur: y.tur };
    return true;
  }

  kaydet() {
    if (!this.kayitAnahtari || typeof localStorage === 'undefined') return;
    try { localStorage.setItem(this.kayitAnahtari, JSON.stringify(this.veri)); } catch { /* kota */ }
  }

  /**
   * Etkinlik özetini çıkarır.
   * @param etkinlik  ders dosyasındaki etkinlik tanımı
   * @param kayit     eğitmen durumundaki etkinlik kaydı ({tur, gizli[]})
   */
  ozet(etkinlik, kayit = {}) {
    const tur = kayit.tur || 0;
    const gizli = new Set(kayit.gizli || []);
    const gecerli = Object.entries(this.veri[etkinlik.id] || {})
      .filter(([anahtar, y]) => y.tur === tur && !gizli.has(anahtar));
    const kisiler = new Set(gecerli.map(([anahtar]) => anahtar.split(':')[0]));

    switch (etkinlik.tur) {
      case 'oylama':
      case 'yoklama': {
        const sayilar = etkinlik.secenekler.map(() => 0);
        for (const [, y] of gecerli) if (Number.isInteger(y.deger) && y.deger < sayilar.length) sayilar[y.deger]++;
        return { tur: etkinlik.tur, sayilar, toplam: sayilar.reduce((a, b) => a + b, 0) };
      }
      case 'olcek': {
        const sayilar = [0, 0, 0, 0, 0];
        for (const [, y] of gecerli) if (Number.isInteger(y.deger) && y.deger >= 1 && y.deger <= 5) sayilar[y.deger - 1]++;
        const toplam = sayilar.reduce((a, b) => a + b, 0);
        const ortalama = toplam ? sayilar.reduce((t, s, i) => t + s * (i + 1), 0) / toplam : 0;
        return { tur: 'olcek', sayilar, toplam, ortalama };
      }
      case 'kelime': {
        const sikliklar = new Map();
        for (const [, y] of gecerli) {
          if (!Array.isArray(y.deger)) continue;
          for (const kelime of new Set(y.deger)) sikliklar.set(kelime, (sikliklar.get(kelime) || 0) + 1);
        }
        const kelimeler = [...sikliklar.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
        return { tur: 'kelime', kelimeler, toplam: kisiler.size };
      }
      case 'pano': {
        const kayitlar = gecerli
          .filter(([, y]) => typeof y.deger === 'string' && y.deger)
          .map(([anahtar, y]) => ({ anahtar, metin: y.deger, zaman: y.zaman }))
          .sort((a, b) => a.zaman - b.zaman);
        return { tur: 'pano', kayitlar, toplam: kisiler.size };
      }
      default:
        return { tur: etkinlik.tur, toplam: 0 };
    }
  }
}
