// Katılımcı telefonundaki slayt kartları (yalnız HTML üretir).
// Eğitmen kılavuzu (AMAÇ, SÖYLE, YAP, SOR, CEVAP, NOT) burada hiç kullanılmaz.

import { bloklariHtml, istemHtml, kacis, satirIci } from './markdown.js';
import { katilimciFormuHtml } from './etkinlik-cizici.js';

/** Telefonda tablo yerine satır kartları: dar ekranda sütunlar sözcük ortasından kırılmasın. */
function telefonBloklari(bloklar, secenek = {}) {
  return bloklar.map((blok) => {
    if (blok.tur !== 'tablo') return bloklariHtml([blok], secenek);
    const basliklar = blok.baslik || [];
    return `<div class="tablo-kartlari">${blok.satirlar.map((satir) => `
      <dl><dt>${satirIci(satir[0] || '')}</dt>${satir.slice(1).map((hucre, i) => `
        <dd>${basliklar[i + 1] ? `<small>${satirIci(basliklar[i + 1])}</small>` : ''}${satirIci(hucre)}</dd>`).join('')}</dl>`).join('')}</div>`;
  }).join('');
}

const TUR_ADI = { oylama: 'Oylama', yoklama: 'Bilgi yoklaması', kelime: 'Kelime bulutu', pano: 'Fikir panosu', olcek: '1–5 ölçek' };

export function katilimciKartiHtml(slayt, baglam) {
  const { kurs, ders, kayit, benim } = baglam;
  const etiket = slayt.etiket ? `<p class="etiket">${kacis(slayt.etiket)}</p>` : '';
  const baslik = `<h2 class="kart-baslik">${satirIci(slayt.baslik)}</h2>`;
  switch (slayt.tur) {
    case 'kapak':
      return `${etiket}<h2 class="kart-baslik buyuk">${satirIci(slayt.baslik)}</h2>
        ${slayt.altBaslik ? `<p class="alt-baslik">${satirIci(slayt.altBaslik)}</p>` : ''}
        ${ders.urun ? `<p class="kutu"><b class="kutu-baslik">Dersin sonunda elinizde</b> ${satirIci(ders.urun)}</p>` : ''}`;
    case 'katilim':
      return `${etiket}<h2 class="kart-baslik">Bağlandınız ✓</h2>
        <p>Bu sayfayı ders boyunca açık tutun. Etkinlikler açıldığında yanıtınızı buradan verirsiniz.</p>
        <p class="kucuk">Adınız sorulmaz; yanıtlar anonimdir.</p>`;
    case 'gundem':
      return `${etiket}${baslik}<ol class="gundem-listesi">${slayt.gundem.map((a) => `<li><span>${kacis(a.ad)}</span><small>${kacis(a.sure)} dk</small></li>`).join('')}</ol>`;
    case 'kazanim':
      return `${etiket}${baslik}<ol>${slayt.maddeler.map((m) => `<li>${satirIci(m)}</li>`).join('')}</ol>`;
    case 'bolum':
      return `<p class="etiket">${kacis(slayt.etiket)}</p><h2 class="kart-baslik buyuk">${satirIci(slayt.baslik)}</h2>
        ${telefonBloklari(slayt.bloklar)}`;
    case 'icerik':
      return `${etiket}${baslik}<div class="kart-govde">${telefonBloklari(slayt.bloklar, { dosyaKoku: kurs.kok })}</div>
        ${slayt.gorsel ? `<figure><img src="${kacis(kurs.kok + slayt.gorsel.yol)}" alt="${kacis(slayt.gorsel.alt)}"><figcaption>${kacis(slayt.gorsel.alt)}</figcaption></figure>` : ''}
        ${slayt.kaynak ? `<p class="kaynak">Kaynak: ${satirIci(slayt.kaynak)}</p>` : ''}`;
    case 'etkinlik': {
      const e = slayt.etkinlik;
      return `<p class="etiket">${kacis(e.etiket || TUR_ADI[e.tur])}</p>
        <h2 class="kart-baslik">${satirIci(e.soru || slayt.baslik)}</h2>
        ${e.ipucu ? `<p class="kucuk">${satirIci(e.ipucu)}</p>` : ''}
        <div class="yanit-alani" data-etkinlik="${kacis(e.id)}">${katilimciFormuHtml(e, kayit, benim)}</div>`;
    }
    case 'istem':
      return `${etiket}${baslik}${telefonBloklari(slayt.bloklar)}${istemKutusu(slayt)}`;
    case 'dosyalar':
      return `${etiket}${baslik}${dosyaListesi(slayt.dosyalar, kurs)}`;
    case 'kapanis':
      return `${etiket}${baslik}
        ${slayt.maddeler.length ? `<ul>${slayt.maddeler.map((m) => `<li>${satirIci(m)}</li>`).join('')}</ul>` : ''}
        ${slayt.sonraki ? `<p>Sonraki derste: ${satirIci(slayt.sonraki)}</p>` : ''}`;
    default:
      return baslik;
  }
}

export function istemKutusu(slayt) {
  return `<div class="istem-kutusu">
      ${slayt.arac ? `<p class="kucuk">Araç: ${kacis(slayt.arac)}</p>` : ''}
      <pre>${istemHtml(slayt.istem)}</pre>
      <button type="button" class="birincil" data-kopyala-istem="${slayt.no}">İstemi kopyala</button>
      <p class="kucuk">Köşeli parantezli <mark class="yer-tutucu">[yerleri]</mark> kendi bilginizle doldurun. Kişisel veri yazmayın.</p>
    </div>`;
}

export function dosyaListesi(dosyalar, kurs) {
  return `<ul class="dosya-kartlari">${dosyalar.map((d) => `
      <li><b>${kacis(d.ad)}</b>${d.aciklama ? `<span>${kacis(d.aciklama)}</span>` : ''}
        <a class="dugme birincil" href="${kacis(kurs.kok + d.yol)}" download>İndir</a></li>`).join('')}</ul>`;
}

/** "İstemler" sekmesi: dersin tüm istemleri tek listede. */
export function istemlerSekmesiHtml(deste) {
  const istemler = deste.filter((s) => s.istem);
  if (!istemler.length) return '<p>Bu derste hazır istem yok.</p>';
  return istemler.map((s) => `<article class="kart"><h2 class="kart-baslik">${satirIci(s.baslik)}</h2>${istemKutusu(s)}</article>`).join('');
}

export function dosyalarSekmesiHtml(ders, kurs) {
  if (!ders.dosyalar || !ders.dosyalar.length) return '<p>Bu derste dosya yok.</p>';
  return `<article class="kart"><h2 class="kart-baslik">Ders dosyaları</h2>${dosyaListesi(ders.dosyalar, kurs)}</article>`;
}
