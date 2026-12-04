// Etkinlik sonuçlarının ve katılımcı yanıt formlarının HTML'i.
// İlke (CLAUDE.md): oylama ve yoklamada sıra soru → oy → SONUÇ → açıklama.
// Bu yüzden oylama/yoklama sonuçları eğitmen "Sonucu göster" diyene kadar gizlidir.

import { kacis, satirIci } from './markdown.js';

const HARFLER = ['A', 'B', 'C', 'D', 'E', 'F'];

export function sonucGizliMi(etkinlik, kayit = {}) {
  return (etkinlik.tur === 'oylama' || etkinlik.tur === 'yoklama') && !kayit.sonuc;
}

/** Tahta ve eğitmen önizlemesi için sonuç alanı. */
export function sonucHtml(etkinlik, ozet, kayit = {}) {
  if (kayit.acik === false && !ozet.toplam) {
    return '<p class="bekleme-yazisi">Etkinlik henüz açılmadı.</p>';
  }
  switch (etkinlik.tur) {
    case 'oylama':
    case 'yoklama': return secenekSonucu(etkinlik, ozet, kayit);
    case 'olcek': return olcekSonucu(etkinlik, ozet);
    case 'kelime': return kelimeBulutu(ozet);
    case 'pano': return pano(etkinlik, ozet);
    default: return '';
  }
}

function secenekSonucu(etkinlik, ozet, kayit) {
  const gizli = sonucGizliMi(etkinlik, kayit);
  const enCok = Math.max(1, ...ozet.sayilar);
  const dogruAcik = etkinlik.tur === 'yoklama' && kayit.dogruGoster;
  const satirlar = etkinlik.secenekler.map((secenek, i) => {
    const sayi = ozet.sayilar[i];
    const yuzde = ozet.toplam ? Math.round((sayi / ozet.toplam) * 100) : 0;
    const dogru = dogruAcik && etkinlik.dogru === i + 1;
    const genislik = gizli ? 0 : (sayi / enCok) * 100;
    return `<li class="${dogru ? 'dogru' : ''} ${dogruAcik && !dogru ? 'soluk' : ''}">
        <b class="harf">${HARFLER[i]}</b>
        <span class="secenek-yazi">${satirIci(String(secenek))}</span>
        <span class="cubuk"><i style="width:${genislik}%"></i></span>
        <span class="deger">${gizli ? '' : `${yuzde}% <small>(${sayi})</small>`}</span>
      </li>`;
  }).join('');
  const aciklama = (dogruAcik || (etkinlik.tur === 'oylama' && kayit.sonuc)) && etkinlik.aciklama
    ? `<p class="aciklama">${satirIci(etkinlik.aciklama)}</p>` : '';
  const gizliNotu = gizli ? '<p class="bekleme-yazisi">Sonuçlar, oylama bitince birlikte açılacak.</p>' : '';
  return `<ol class="secenek-sonuclari" data-sigdir="16">${satirlar}</ol>${gizliNotu}${aciklama}`;
}

function olcekSonucu(etkinlik, ozet) {
  const enCok = Math.max(1, ...ozet.sayilar);
  const sutunlar = ozet.sayilar.map((sayi, i) => `
      <li><span class="sutun"><i style="height:${(sayi / enCok) * 100}%"></i></span>
        <b>${i + 1}</b><small>${sayi}</small></li>`).join('');
  const ortalama = ozet.toplam ? ozet.ortalama.toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : '–';
  return `<div class="olcek-sonucu">
      <ol class="olcek-sutunlari">${sutunlar}</ol>
      <div class="ortalama"><small>Ortalama</small><b>${ortalama}</b></div>
    </div>
    <p class="olcek-uclari"><span>1 = ${kacis(etkinlik.alt || 'En düşük')}</span><span>5 = ${kacis(etkinlik.ust || 'En yüksek')}</span></p>`;
}

function kelimeBulutu(ozet) {
  if (!ozet.kelimeler.length) return '<p class="bekleme-yazisi">Kelimeler geldikçe burada büyüyecek.</p>';
  const enCok = ozet.kelimeler[0][1];
  const sinirli = ozet.kelimeler.slice(0, 40);
  // Büyükler ortada olsun: sırayı ortadan dışa doğru diz.
  const dizili = [];
  sinirli.forEach((k, i) => (i % 2 ? dizili.push(k) : dizili.unshift(k)));
  const kelimeler = dizili.map(([kelime, sayi], i) => {
    const oran = enCok === 1 ? 0.5 : (sayi - 1) / (enCok - 1);
    const boyut = Math.round(26 + oran * 70);
    return `<span class="kelime renk-${i % 4}" style="font-size:${boyut}px" title="${sayi}">${kacis(kelime)}</span>`;
  }).join(' ');
  return `<div class="kelime-bulutu">${kelimeler}</div>`;
}

function pano(etkinlik, ozet) {
  if (!ozet.kayitlar.length) {
    return `<p class="bekleme-yazisi">Paylaşımlar burada görünecek.${etkinlik.ipucu ? `<br><small>${satirIci(etkinlik.ipucu)}</small>` : ''}</p>`;
  }
  const son = ozet.kayitlar.slice(-12);
  return `<ul class="pano-kartlari">${son.map((k) => `<li data-sigdir="13">${kacis(k.metin)}</li>`).join('')}</ul>`
    + (ozet.kayitlar.length > 12 ? `<p class="bekleme-yazisi">+${ozet.kayitlar.length - 12} paylaşım daha</p>` : '');
}

/** Katılımcı telefonundaki yanıt formu. benim: bu cihazın bu etkinlikteki önceki yanıtları. */
export function katilimciFormuHtml(etkinlik, kayit = {}, benim = []) {
  if (!kayit.acik) {
    return '<p class="form-kapali">Bu etkinlik eğitmen açtığında yanıtlanabilir.</p>';
  }
  const id = kacis(etkinlik.id);
  switch (etkinlik.tur) {
    case 'oylama':
    case 'yoklama': {
      const secili = benim[0]?.deger;
      return `<div class="secenek-dugmeleri" role="group" aria-label="Seçenekler">
        ${etkinlik.secenekler.map((s, i) => `
          <button type="button" class="secenek ${secili === i ? 'secili' : ''}" data-yanit="${id}" data-deger="${i}" aria-pressed="${secili === i}">
            <b>${HARFLER[i]}</b><span>${satirIci(String(s))}</span>
          </button>`).join('')}
        </div>${secili !== undefined ? '<p class="form-notu">Yanıtınız alındı. İsterseniz değiştirebilirsiniz.</p>' : ''}`;
    }
    case 'olcek': {
      const secili = benim[0]?.deger;
      return `<div class="olcek-dugmeleri" role="group" aria-label="1 ile 5 arası">
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="${secili === n ? 'secili' : ''}" data-yanit="${id}" data-deger="${n}" aria-pressed="${secili === n}">${n}</button>`).join('')}
        </div>
        <p class="olcek-uclari"><span>1 = ${kacis(etkinlik.alt || 'En düşük')}</span><span>5 = ${kacis(etkinlik.ust || 'En yüksek')}</span></p>
        ${secili !== undefined ? '<p class="form-notu">Teşekkürler, yanıtınız alındı.</p>' : ''}`;
    }
    case 'kelime': {
      const enFazla = Math.min(Number(etkinlik.en_fazla) || 1, 3);
      const onceki = benim[0]?.deger || [];
      return `<form class="metin-formu" data-form="${id}" data-tur="kelime">
          ${Array.from({ length: enFazla }, (_, i) => `<input name="k${i}" maxlength="24" autocomplete="off" placeholder="${i + 1}. kelime" value="${kacis(onceki[i] || '')}" aria-label="${i + 1}. kelime">`).join('')}
          <button type="submit">Gönder</button>
        </form>${onceki.length ? '<p class="form-notu">Gönderildi. Yeniden gönderirseniz öncekinin yerine geçer.</p>' : ''}`;
    }
    case 'pano': {
      const kalan = 3 - benim.length;
      return `${benim.map((b) => `<p class="benim-kaydim">${kacis(b.deger)}</p>`).join('')}
        ${kalan > 0 ? `<form class="metin-formu" data-form="${id}" data-tur="pano">
          <textarea name="metin" maxlength="280" rows="3" placeholder="Paylaşımınız (en fazla 280 karakter)" aria-label="Paylaşımınız"></textarea>
          <button type="submit">Panoya ekle</button>
        </form><p class="form-notu">Paylaşım gönüllüdür; adınız görünmez. En fazla ${kalan} kayıt daha ekleyebilirsiniz.</p>`
          : '<p class="form-notu">Üç paylaşım sınırına ulaştınız.</p>'}`;
    }
    default:
      return '';
  }
}
