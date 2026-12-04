// Eğitmen telefonundaki kılavuz kartı ve etkinlik denetimleri (yalnız HTML üretir).
// Kart sırası: AMAÇ → kalemler yazıldığı sırayla (SÖYLEYİN / YAPIN / SORUN + beklenen cevap) → NOT.

import { kacis, satirIci, istemHtml } from './markdown.js';
import { sonucGizliMi } from './etkinlik-cizici.js';

const KALEM_ADI = { soyle: 'SÖYLEYİN', yap: 'YAPIN', sor: 'SORUN' };

/** @param kisa  true ise yalnız AMAÇ ve SORUN kalemleri (deneyimli eğitmen modu) */
export function kilavuzKartiHtml(slayt, kisa = false) {
  const kalemler = slayt.kilavuz
    .filter((k) => !kisa || k.tur === 'sor')
    .map((k) => `
      <li class="kalem kalem-${k.tur}">
        <b class="kalem-adi">${KALEM_ADI[k.tur]}</b>
        <span>${satirIci(k.metin)}</span>
        ${k.cevap ? `<details class="cevap"><summary>Beklenen cevap</summary>${satirIci(k.cevap)}</details>` : ''}
      </li>`).join('');
  const not = slayt.not && !kisa ? `<p class="kart-notu"><b>NOT</b> ${vurgulaDogrula(satirIci(slayt.not))}</p>` : '';
  const bos = !kalemler && !not ? '<p class="kart-bos">Bu slayt için yazılı yönerge yok.</p>' : '';
  return `
    <div class="amac"><b>🎯 AMAÇ</b><span>${satirIci(slayt.amac || '')}</span></div>
    ${kalemler ? `<ol class="kalemler">${kalemler}</ol>` : ''}${not}${bos}`;
}

function vurgulaDogrula(html) {
  return html.replace(/\[DOĞRULA\]/g, '<mark class="dogrula">[DOĞRULA]</mark>');
}

/** Etkinlik slaytında: durum, sayı ve denetim düğmeleri. */
export function etkinlikDenetimiHtml(etkinlik, kayit = {}, ozet = { toplam: 0 }) {
  const acik = !!kayit.acik;
  const dugmeler = [
    `<button type="button" data-komut="ac-kapa" class="${acik ? 'ikincil' : 'birincil'}">${acik ? 'Yanıtları kapat' : 'Etkinliği aç'}</button>`,
  ];
  if (etkinlik.tur === 'oylama' || etkinlik.tur === 'yoklama') {
    dugmeler.push(`<button type="button" data-komut="sonuc" class="${sonucGizliMi(etkinlik, kayit) ? 'birincil' : 'ikincil'}">
      ${sonucGizliMi(etkinlik, kayit) ? 'Sonucu göster' : 'Sonucu gizle'}</button>`);
  }
  if (etkinlik.tur === 'yoklama') {
    dugmeler.push(`<button type="button" data-komut="dogru" class="${kayit.dogruGoster ? 'ikincil' : 'birincil'}">
      ${kayit.dogruGoster ? 'Doğru yanıtı gizle' : 'Doğru yanıtı aç'}</button>`);
  }
  dugmeler.push('<button type="button" data-komut="sifirla" class="tehlikeli">Sıfırla</button>');

  const dogruBilgi = etkinlik.tur === 'yoklama'
    ? `<p class="dogru-bilgi">Doğru: <b>${'ABCDEF'[etkinlik.dogru - 1]}</b> · ${satirIci(String(etkinlik.secenekler[etkinlik.dogru - 1]))}</p>` : '';
  return `
    <div class="etkinlik-ust">
      <span class="rozet ${acik ? 'iyi' : 'orta'}">${acik ? 'Açık' : 'Kapalı'}</span>
      <span class="yanit-sayisi"><b>${ozet.toplam}</b> yanıt</span>
    </div>
    ${dogruBilgi}
    <div class="dugme-satiri">${dugmeler.join('')}</div>
    ${etkinlik.tur === 'pano' || etkinlik.tur === 'kelime' ? moderasyonHtml(etkinlik, ozet, kayit) : ''}`;
}

function moderasyonHtml(etkinlik, ozet, kayit) {
  const gizliSayisi = (kayit.gizli || []).length;
  if (etkinlik.tur === 'kelime') {
    if (!ozet.kelimeler || !ozet.kelimeler.length) return '';
    return `<details class="moderasyon"><summary>Kelimeler (${ozet.kelimeler.length})</summary>
      <p class="kucuk">${ozet.kelimeler.slice(0, 30).map(([k, s]) => `${kacis(k)} <small>×${s}</small>`).join(' · ')}</p></details>`;
  }
  const kayitlar = ozet.kayitlar || [];
  return `<details class="moderasyon" open><summary>Pano kayıtları (${kayitlar.length})${gizliSayisi ? ` · ${gizliSayisi} gizli` : ''}</summary>
    <ul>${kayitlar.map((k) => `<li><span>${kacis(k.metin)}</span>
      <button type="button" data-komut="gizle" data-anahtar="${kacis(k.anahtar)}" class="kucuk-dugme">Gizle</button></li>`).join('')}</ul>
    </details>`;
}

/** İstem slaytında eğitmen istemi görebilsin. */
export function istemOnizlemeHtml(slayt) {
  if (!slayt.istem) return '';
  return `<details class="istem-onizleme"><summary>İstem metni</summary><pre>${istemHtml(slayt.istem)}</pre></details>`;
}

/** Menüdeki slayt listesi. */
export function slaytListesiHtml(deste, gecerli) {
  let asama = null;
  return deste.map((s) => {
    const baslik = s.asamaAdi && s.asamaAdi !== asama ? `<li class="liste-asama">${kacis(s.asamaAdi)}</li>` : '';
    asama = s.asamaAdi || asama;
    return `${baslik}<li><button type="button" data-git="${s.no}" class="${s.no === gecerli ? 'gecerli' : ''}">
      <small>${s.no + 1}</small> ${kacis(s.baslik)}${s.etkinlik ? ' <em>· etkinlik</em>' : ''}</button></li>`;
  }).join('');
}
