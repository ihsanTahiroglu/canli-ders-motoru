// Ders nesnesi → sıralı slayt destesi. Tahta, eğitmen telefonu ve katılımcı telefonu
// AYNI desteyi kullanır; slayt numarası her cihazda aynıdır.
// Otomatik slaytlar: kapak, katılım (QR), gündem, kazanımlar, aşama girişleri, dosyalar, kapanış.

const VARSAYILAN_AMAC = {
  kapak: 'Dersi açmak; konuyu ve bugünkü somut ürünü tek cümlede duyurmak.',
  katilim: 'Herkesin katılımcı sayfasını telefonundan açması; kimse dışarıda kalmasın.',
  gundem: 'Yol haritasını göstermek: kaç aşama, ne kadar süre, sonunda elde ne olacak.',
  kazanim: 'Dersin sonunda neyi yapabilir olacağımızı açıkça söylemek (öğrenme ihtiyacı).',
  bolum: 'Yeni aşamaya geçişi işaretlemek; aşamanın amacını ve süresini söylemek.',
  icerik: 'Kavramı kısa ve somut anlatmak; katılımcının deneyimine bağlamak.',
  etkinlik: 'Herkesin görüşünü/yanıtını almak; sonucu birlikte yorumlamak.',
  istem: 'Hazır istemi bireysel olarak denetmek ve kendi durumuna uyarlatmak.',
  dosyalar: 'Ders dosyalarının nerede olduğunu göstermek.',
  kapanis: 'Dersi bağlamak: ne öğrendik, sonraki derste ne var.',
};

const ETKINLIK_AMAC = {
  oylama: 'Önce görüş: herkesin tahminini almak, açıklamayı sonuçtan SONRA yapmak.',
  yoklama: 'Anlamayı yoklamak; yanlış seçeneği seçenlerin gerekçesini konuşmak.',
  kelime: 'Katılımcı deneyimini görünür kılmak; ortak temaları bulmak.',
  pano: 'Bireysel ürünleri paylaşmak (gönüllü); iyi örnekleri sınıfa göstermek.',
  olcek: 'Anlaşılırlığı ölçmek; düşük puan varsa kısa tekrar yapmak.',
};

const KILAVUZ_ONEKI = /^(AMAÇ|SÖYLE|YAP|SOR|CEVAP)\s*:\s*(.*)$/;

/** Ön bilgideki otomatik_kilavuz listelerini ({kapak: ["SÖYLE: ..."]}) kılavuz kalemlerine çevirir. */
function otomatikKilavuz(meta, tur) {
  const ham = (meta.otomatik_kilavuz || {})[tur] || [];
  const kilavuz = [];
  let amac = '';
  for (const satir of ham) {
    const e = String(satir).match(KILAVUZ_ONEKI);
    if (!e) continue;
    const [, onek, metin] = e;
    if (onek === 'AMAÇ') amac = metin;
    else if (onek === 'CEVAP' && kilavuz.length && kilavuz[kilavuz.length - 1].tur === 'sor') kilavuz[kilavuz.length - 1].cevap = metin;
    else if (onek !== 'CEVAP') kilavuz.push({ tur: { SÖYLE: 'soyle', YAP: 'yap', SOR: 'sor' }[onek], metin });
  }
  return { amac, kilavuz };
}

function bos(tur, ek) {
  return {
    tur, asama: null, asamaAdi: '', baslik: '', etiket: '', bloklar: [], gorsel: null,
    kaynak: '', arac: '', not: '', etkinlik: null, istem: null, amac: '', kilavuz: [], ...ek,
  };
}

/** Desteyi üretir. kurs: kurs.yaml içeriği (ad, kurum vb.). */
export function desteOlustur(ders, kurs = {}) {
  const slaytlar = [];
  const ekle = (slayt) => {
    const oto = slayt.otomatik ? otomatikKilavuz(ders, slayt.tur) : { amac: '', kilavuz: [] };
    slayt.amac = slayt.amac || oto.amac || (slayt.etkinlik ? ETKINLIK_AMAC[slayt.etkinlik.tur] : '') || VARSAYILAN_AMAC[slayt.tur];
    if (!slayt.kilavuz.length) slayt.kilavuz = oto.kilavuz;
    delete slayt.otomatik;
    slayt.no = slaytlar.length;
    slaytlar.push(slayt);
  };

  ekle(bos('kapak', {
    otomatik: true, baslik: ders.baslik, etiket: ders.modul || kurs.ad || '',
    altBaslik: ders.alt_baslik || '', kurum: kurs.kurum || '', sure: ders.sure,
  }));
  ekle(bos('katilim', { otomatik: true, baslik: 'Telefonunuzla katılın', etiket: 'KATILIM' }));
  ekle(bos('gundem', {
    otomatik: true, baslik: 'Bugünkü yolumuz', etiket: 'GÜNDEM',
    gundem: ders.asamalar.map((a) => ({ ad: a.ad, sure: a.sure })), urun: ders.urun || '',
  }));
  if (ders.kazanimlar && ders.kazanimlar.length) {
    ekle(bos('kazanim', { otomatik: true, baslik: 'Bu dersin sonunda…', etiket: 'KAZANIMLAR', maddeler: ders.kazanimlar }));
  }

  for (const asama of ders.asamalar) {
    const ortak = { asama: asama.sira, asamaAdi: asama.ad };
    ekle(bos('bolum', {
      ...ortak, baslik: asama.ad, etiket: `${asama.sira + 1}. AŞAMA · ${asama.sure} dk`,
      bloklar: asama.giris.bloklar, amac: asama.giris.amac || asama.amac, kilavuz: asama.giris.kilavuz,
      asamaAmaci: asama.amac,
    }));
    for (const s of asama.slaytlar) {
      const tur = s.etkinlik ? 'etkinlik' : s.istem ? 'istem' : 'icerik';
      ekle(bos(tur, {
        ...ortak, baslik: s.baslik, etiket: s.etiket || asama.ad.toLocaleUpperCase('tr-TR'),
        bloklar: s.bloklar, gorsel: s.gorsel, kaynak: s.kaynak, arac: s.arac, not: s.not,
        etkinlik: s.etkinlik, istem: s.istem, amac: s.amac, kilavuz: s.kilavuz, satir: s.satir,
      }));
    }
  }

  if (ders.dosyalar && ders.dosyalar.length) {
    ekle(bos('dosyalar', { otomatik: true, baslik: 'Ders dosyaları', etiket: 'DOSYALAR', dosyalar: ders.dosyalar }));
  }
  ekle(bos('kapanis', {
    otomatik: true, baslik: ders.kapanis_basligi || 'Teşekkürler', etiket: 'KAPANIŞ',
    maddeler: ders.kapanis || [], sonraki: ders.sonraki || '',
  }));
  return slaytlar;
}

/** Desteyle birlikte etkinlik kimliği → slayt eşlemesi. */
export function etkinlikHaritasi(slaytlar) {
  const harita = {};
  for (const s of slaytlar) if (s.etkinlik) harita[s.etkinlik.id] = s;
  return harita;
}
