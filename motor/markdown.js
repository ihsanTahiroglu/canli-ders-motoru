// Küçük Markdown ayrıştırıcı: slayt gövdeleri için blok yapısı + satır içi biçim.
// Bloklar: paragraf, madde listesi, sıralı liste, tablo, kutu (> alıntı), kod.
// Satır içi: **kalın**, *eğik*, `kod`, [metin](bağlantı). HTML her zaman kaçışlanır.

export function kacis(metin) {
  return String(metin ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Güvenli bağlantı: yalnız http(s), göreli yol ve #. javascript: vb. reddedilir. */
export function guvenliBaglanti(adres) {
  const temiz = String(adres || '').trim();
  if (/^(https?:\/\/|\.{0,2}\/|#)/i.test(temiz)) return temiz;
  if (/^[\w\-./]+$/.test(temiz) && !temiz.includes(':')) return temiz;
  return '#';
}

/** Satır içi Markdown → HTML. dosyaKoku verilirse "dosyalar/" bağlantıları indirme bağlantısı olur. */
export function satirIci(metin, secenek = {}) {
  const kodlar = [];
  let sonuc = kacis(metin).replace(/`([^`]+)`/g, (_, kod) => {
    kodlar.push(`<code>${kod}</code>`);
    return `\u0000${kodlar.length - 1}\u0000`;
  });
  sonuc = sonuc
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, yazi, adres) => baglantiHtml(yazi, adres, secenek))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return sonuc.replace(/\u0000(\d+)\u0000/g, (_, i) => kodlar[Number(i)]);
}

function baglantiHtml(yazi, kacisliAdres, secenek) {
  // Adres kaçışlanmış geldi; çözüp yeniden denetle.
  const adres = kacisliAdres.replace(/&amp;/g, '&');
  const guvenli = guvenliBaglanti(adres);
  if (secenek.dosyaKoku && /^dosyalar\//.test(guvenli)) {
    const tam = secenek.dosyaKoku + guvenli;
    return `<a href="${kacis(tam)}" download class="dosya-baglantisi">${yazi}</a>`;
  }
  const dis = /^https?:/i.test(guvenli) ? ' target="_blank" rel="noopener"' : '';
  return `<a href="${kacis(guvenli)}"${dis}>${yazi}</a>`;
}

/** Satır dizisini bloklara ayırır. Gelen satırlarda kılavuz önekleri zaten ayıklanmış olmalı. */
export function bloklaraAyir(satirlar) {
  const bloklar = [];
  let i = 0;
  while (i < satirlar.length) {
    const satir = satirlar[i];
    const kirpik = satir.trim();
    if (kirpik === '') { i++; continue; }

    const kodBasi = kirpik.match(/^```\s*([\w-]*)\s*$/);
    if (kodBasi) {
      const govde = [];
      i++;
      while (i < satirlar.length && !/^\s*```\s*$/.test(satirlar[i])) govde.push(satirlar[i++]);
      i++; // kapanış
      bloklar.push({ tur: 'kod', dil: kodBasi[1] || '', metin: govde.join('\n') });
      continue;
    }
    if (/^[-*]\s+/.test(kirpik)) {
      const maddeler = [];
      while (i < satirlar.length && /^\s*[-*]\s+/.test(satirlar[i])) {
        maddeler.push(satirlar[i].trim().replace(/^[-*]\s+/, ''));
        i++;
        while (i < satirlar.length && /^\s{2,}\S/.test(satirlar[i]) && !/^\s*[-*]\s+/.test(satirlar[i])) {
          maddeler[maddeler.length - 1] += ' ' + satirlar[i].trim();
          i++;
        }
      }
      bloklar.push({ tur: 'liste', maddeler });
      continue;
    }
    if (/^\d+[.)]\s+/.test(kirpik)) {
      const maddeler = [];
      while (i < satirlar.length && /^\s*\d+[.)]\s+/.test(satirlar[i])) {
        maddeler.push(satirlar[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      bloklar.push({ tur: 'sirali', maddeler });
      continue;
    }
    if (kirpik.startsWith('|')) {
      const tabloSatirlari = [];
      while (i < satirlar.length && satirlar[i].trim().startsWith('|')) tabloSatirlari.push(satirlar[i++].trim());
      bloklar.push(tabloAyristir(tabloSatirlari));
      continue;
    }
    if (kirpik.startsWith('>')) {
      const parcalar = [];
      while (i < satirlar.length && satirlar[i].trim().startsWith('>')) {
        parcalar.push(satirlar[i++].trim().replace(/^>\s?/, ''));
      }
      const metin = parcalar.join(' ').trim();
      const baslikli = metin.match(/^\*\*([^*]+)\*\*\s*[:—-]?\s*([\s\S]*)$/);
      bloklar.push(baslikli
        ? { tur: 'kutu', baslik: baslikli[1], metin: baslikli[2] }
        : { tur: 'kutu', baslik: '', metin });
      continue;
    }
    const paragraf = [];
    while (i < satirlar.length && satirlar[i].trim() !== '' && !blokBaslangiciMi(satirlar[i])) {
      paragraf.push(satirlar[i++].trim());
    }
    bloklar.push({ tur: 'paragraf', metin: paragraf.join(' ') });
  }
  return bloklar;
}

function blokBaslangiciMi(satir) {
  const k = satir.trim();
  return /^([-*]\s+|\d+[.)]\s+|\||>|```)/.test(k);
}

function tabloAyristir(satirlar) {
  const hucreler = (s) => s.replace(/^\|/, '').replace(/\|$/, '').split('|').map((h) => h.trim());
  const ayiriciVar = satirlar.length > 1 && /^\|?\s*:?-{2,}/.test(satirlar[1]);
  const baslik = ayiriciVar ? hucreler(satirlar[0]) : null;
  const govde = satirlar.slice(ayiriciVar ? 2 : 0).map(hucreler);
  return { tur: 'tablo', baslik, satirlar: govde };
}

/** Blok dizisini HTML'e çevirir. */
export function bloklariHtml(bloklar, secenek = {}) {
  const si = (m) => satirIci(m, secenek);
  return bloklar.map((blok) => {
    switch (blok.tur) {
      case 'paragraf': return `<p>${si(blok.metin)}</p>`;
      case 'liste': return `<ul>${blok.maddeler.map((m) => `<li>${si(m)}</li>`).join('')}</ul>`;
      case 'sirali': return `<ol>${blok.maddeler.map((m) => `<li>${si(m)}</li>`).join('')}</ol>`;
      case 'kutu':
        return `<aside class="kutu">${blok.baslik ? `<b class="kutu-baslik">${si(blok.baslik)}</b>` : ''}`
          + `<span>${si(blok.metin)}</span></aside>`;
      case 'kod': return `<pre class="kod"><code>${kacis(blok.metin)}</code></pre>`;
      case 'tablo': {
        const bas = blok.baslik ? `<thead><tr>${blok.baslik.map((h) => `<th>${si(h)}</th>`).join('')}</tr></thead>` : '';
        const govde = blok.satirlar.map((s) => `<tr>${s.map((h) => `<td>${si(h)}</td>`).join('')}</tr>`).join('');
        return `<table>${bas}<tbody>${govde}</tbody></table>`;
      }
      default: return '';
    }
  }).join('');
}

/** İstem metninde [köşeli parantezli] uyarlanacak yerleri vurgular. */
export function istemHtml(metin) {
  return kacis(metin).replace(/\[([^\]\n]{1,80})\]/g, '<mark class="yer-tutucu">[$1]</mark>');
}
