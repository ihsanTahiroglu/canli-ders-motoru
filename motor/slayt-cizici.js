// Slayt → tahta HTML'i (1600×900 tuval). Eğitmen kılavuzu (AMAÇ, SÖYLE, YAP, SOR, NOT)
// burada ASLA çizilmez: tahta herkese açık ekrandır.

import { bloklariHtml, istemHtml, kacis, satirIci } from './markdown.js';
import { qrSvg } from './ortak.js';

const TUR_ADI = { oylama: 'Oylama', yoklama: 'Bilgi yoklaması', kelime: 'Kelime bulutu', pano: 'Fikir panosu', olcek: '1–5 ölçek' };

/**
 * @param slayt   deste.js slaytı
 * @param baglam  { kurs, ders, toplam, katilimciBaglantisi }
 */
export function slaytHtml(slayt, baglam) {
  const govde = ICERIK[slayt.tur] ? ICERIK[slayt.tur](slayt, baglam) : '';
  const altBilgi = slayt.tur === 'kapak' ? '' : `
    <footer class="alt-bilgi">
      <span>${kacis(baglam.kurs.kisa_ad || baglam.kurs.ad || '')} · ${kacis(baglam.ders.baslik)}</span>
      <span class="ilerleme"><i style="width:${((slayt.no + 1) / baglam.toplam) * 100}%"></i></span>
      <span>${slayt.no + 1} / ${baglam.toplam}</span>
    </footer>`;
  return `<section class="slayt tur-${slayt.tur}" data-no="${slayt.no}">${govde}${altBilgi}</section>`;
}

function ust(slayt) {
  return `<header class="slayt-ust">
      ${slayt.etiket ? `<p class="etiket">${kacis(slayt.etiket)}</p>` : ''}
      <h1 class="baslik" data-sigdir="34">${satirIci(slayt.baslik)}</h1>
    </header>`;
}

const ICERIK = {
  kapak: (s, b) => `
    <div class="kapak-ic">
      <p class="etiket">${kacis(s.etiket)}</p>
      <h1 class="kapak-baslik" data-sigdir="48">${satirIci(s.baslik)}</h1>
      ${s.altBaslik ? `<p class="kapak-alt" data-sigdir="22">${satirIci(s.altBaslik)}</p>` : ''}
      <p class="kapak-sure">${kacis(String(s.sure || ''))} dakika${b.ders.urun ? ` · Ürün: ${kacis(b.ders.urun)}` : ''}</p>
    </div>`,

  katilim: (s, b) => `
    ${ust(s)}
    <div class="katilim-ic">
      <div class="katilim-yazi" data-sigdir="18">
        <ol>
          <li>Telefonunuzun kamerasını açın.</li>
          <li>Sağdaki QR kodu okutun.</li>
          <li>Açılan sayfayı ders boyunca açık tutun.</li>
        </ol>
        <p class="not">Uygulama kurmanız gerekmez. Adınız sorulmaz; yanıtlar anonimdir.</p>
        <p class="kucuk-baglanti">${kacis(kisaBaglanti(b.katilimciBaglantisi))}</p>
      </div>
      <div class="qr" data-tasma-yoksay>${b.katilimciBaglantisi ? qrSvg(b.katilimciBaglantisi) : ''}</div>
    </div>`,

  gundem: (s) => `
    ${ust(s)}
    <ol class="gundem-seridi">
      ${s.gundem.map((a, i) => `<li><b>${i + 1}</b><span data-sigdir="16">${kacis(a.ad)}</span><small>${kacis(a.sure)} dk</small></li>`).join('')}
    </ol>
    ${s.urun ? `<aside class="kutu urun"><b class="kutu-baslik">Dersin sonunda elinizde</b><span data-sigdir="18">${satirIci(s.urun)}</span></aside>` : ''}`,

  kazanim: (s) => `
    ${ust(s)}
    <div class="govde" data-sigdir="20"><ol class="kazanim-listesi">${s.maddeler.map((m) => `<li>${satirIci(m)}</li>`).join('')}</ol></div>`,

  bolum: (s) => `
    <div class="bolum-ic">
      <p class="bolum-no">${s.asama + 1}</p>
      <div>
        <p class="etiket">${kacis(s.etiket)}</p>
        <h1 class="bolum-baslik" data-sigdir="40">${satirIci(s.baslik)}</h1>
        ${s.bloklar.length ? `<div class="bolum-govde" data-sigdir="18">${bloklariHtml(s.bloklar)}</div>` : ''}
      </div>
    </div>`,

  icerik: (s, b) => `
    ${ust(s)}
    <div class="govde ${s.gorsel ? 'gorselli' : ''}">
      <div class="metin" data-sigdir="18">${bloklariHtml(s.bloklar, { dosyaKoku: b.kurs.kok })}</div>
      ${s.gorsel ? `<figure><img src="${kacis(b.kurs.kok + s.gorsel.yol)}" alt="${kacis(s.gorsel.alt)}"><figcaption>${kacis(s.gorsel.alt)}</figcaption></figure>` : ''}
    </div>
    ${s.kaynak ? `<p class="kaynak">Kaynak: ${satirIci(s.kaynak)}</p>` : ''}`,

  etkinlik: (s) => {
    const e = s.etkinlik;
    const soruBaslik = e.soru && e.soru !== s.baslik;
    return `
    <header class="slayt-ust">
      <p class="etiket">${e.etiket ? `${kacis(e.etiket)} · ` : ''}${kacis(TUR_ADI[e.tur])}</p>
      <h1 class="baslik" data-sigdir="26">${satirIci(soruBaslik ? e.soru : s.baslik)}</h1>
    </header>
    <div class="etkinlik-alani" data-etkinlik="${kacis(e.id)}"></div>
    <p class="etkinlik-ipucu"><span class="sayac" data-sayac="${kacis(e.id)}">0</span> yanıt · Telefonunuzdaki katılımcı sayfasından yanıtlayın</p>`;
  },

  istem: (s) => `
    ${ust(s)}
    <div class="istem-ic">
      ${s.bloklar.length ? `<div class="metin" data-sigdir="16">${bloklariHtml(s.bloklar)}</div>` : ''}
      <pre class="istem-metni" data-sigdir="15">${istemHtml(s.istem)}</pre>
      <p class="istem-alt">${s.arac ? `Araç: ${kacis(s.arac)} · ` : ''}Bu istemi katılımcı sayfanızdan tek dokunuşla kopyalayabilirsiniz.</p>
    </div>`,

  dosyalar: (s) => `
    ${ust(s)}
    <ul class="dosya-listesi" data-sigdir="18">
      ${s.dosyalar.map((d) => `<li><b>${kacis(d.ad)}</b>${d.aciklama ? `<span>${kacis(d.aciklama)}</span>` : ''}</li>`).join('')}
    </ul>
    <p class="etkinlik-ipucu">Dosyaları katılımcı sayfanızın “Dosyalar” bölümünden indirebilirsiniz.</p>`,

  kapanis: (s) => `
    ${ust(s)}
    <div class="govde" data-sigdir="22">
      ${s.maddeler.length ? `<ul class="kapanis-listesi">${s.maddeler.map((m) => `<li>${satirIci(m)}</li>`).join('')}</ul>` : ''}
      ${s.sonraki ? `<p class="sonraki">Sonraki derste: ${satirIci(s.sonraki)}</p>` : ''}
    </div>`,
};

function kisaBaglanti(adres) {
  if (!adres) return '';
  try {
    const u = new URL(adres);
    return `${u.host}${u.pathname}`;
  } catch {
    return '';
  }
}
