// Otomatik yazı sığdırma ve tuval ölçekleme.
// data-sigdir="18" taşıyan öğede yazı kutuya sığmıyorsa yazı boyutu en az 18px'e kadar
// ikili aramayla küçültülür. Yine de sığmazsa öğe data-tasma="1" ile işaretlenir
// (testler bu işareti raporlar).

// Türkçe büyük harf işaretleri (İ, Ş, Ç) ve alt uzantılar yazı kutusundan birkaç piksel
// taşabilir; bu "mürekkep taşması" kesilme sayılmaz. Pay: yazı boyunun %15'i.
function tasiyorMu(el) {
  const pay = Math.max(2, parseFloat(getComputedStyle(el).fontSize) * 0.15);
  return el.scrollHeight > el.clientHeight + pay || el.scrollWidth > el.clientWidth + 1;
}

export function sigdir(kok) {
  for (const el of kok.querySelectorAll('[data-sigdir]')) {
    el.style.fontSize = '';
    delete el.dataset.tasma;
    const baslangic = parseFloat(getComputedStyle(el).fontSize);
    const enAz = Number(el.dataset.sigdir) || 14;
    if (!tasiyorMu(el)) continue;
    let alt = enAz, ust = baslangic;
    while (ust - alt > 0.5) {
      const orta = (alt + ust) / 2;
      el.style.fontSize = `${orta}px`;
      if (tasiyorMu(el)) ust = orta; else alt = orta;
    }
    el.style.fontSize = `${Math.floor(alt)}px`;
    if (tasiyorMu(el)) el.dataset.tasma = '1';
  }
}

/** 1600×900 tuvali pencereye ortalayarak sığdırır. */
export function tuvaliOlcekle(tuval, kap = tuval.parentElement) {
  const genislik = kap.clientWidth;
  const yukseklik = kap.clientHeight;
  const olcek = Math.min(genislik / 1600, yukseklik / 900);
  tuval.style.transform = `translate(${(genislik - 1600 * olcek) / 2}px, ${(yukseklik - 900 * olcek) / 2}px) scale(${olcek})`;
  return olcek;
}

/**
 * Test ve denetim için: verilen kökteki taşan öğeleri listeler.
 * Sığdırma sonrası hâlâ taşanlar + kutusunun dışına çıkan öğeler.
 */
export function tasmalariBul(kok, sinir = null) {
  const sonuc = [];
  const kutu = (sinir || kok).getBoundingClientRect();
  const altBilgi = kok.querySelector('.alt-bilgi');
  const altSinir = altBilgi ? altBilgi.getBoundingClientRect().top : Infinity;
  for (const el of kok.querySelectorAll('[data-tasma="1"]')) {
    sonuc.push({ tur: 'sigmayan-yazi', secici: kisaSecici(el), metin: el.textContent.trim().slice(0, 60) });
  }
  for (const el of kok.querySelectorAll('*')) {
    if (el.closest('[data-tasma-yoksay]')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const kesen = kesenAta(el, kok);
    const kr = kesen && kesen.getBoundingClientRect();
    if (kr && (r.bottom > kr.bottom + 2 || r.right > kr.right + 2) && el.textContent.trim()) {
      sonuc.push({ tur: 'kesilen', secici: kisaSecici(el), metin: el.textContent.trim().slice(0, 60) });
    } else if (r.right > kutu.right + 2 || r.bottom > kutu.bottom + 2 || r.left < kutu.left - 2) {
      sonuc.push({ tur: 'kutu-disi', secici: kisaSecici(el), metin: el.textContent.trim().slice(0, 60) });
    } else if (!el.closest('.alt-bilgi') && !el.contains(altBilgi) && r.bottom > altSinir + 2) {
      sonuc.push({ tur: 'alt-bilgiye-tasma', secici: kisaSecici(el), metin: el.textContent.trim().slice(0, 60) });
    }
  }
  return sonuc;
}

/** Öğeyi kırpabilecek en yakın ata (overflow: hidden/auto). */
function kesenAta(el, kok) {
  for (let ata = el.parentElement; ata && ata !== kok; ata = ata.parentElement) {
    const stil = getComputedStyle(ata);
    if (stil.overflowY !== 'visible' || stil.overflowX !== 'visible') return ata;
  }
  return null;
}

function kisaSecici(el) {
  const parca = [el.tagName.toLowerCase()];
  if (el.className && typeof el.className === 'string') parca.push(...el.className.trim().split(/\s+/).slice(0, 2));
  return parca.join('.');
}
