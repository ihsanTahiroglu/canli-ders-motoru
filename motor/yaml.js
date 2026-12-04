// YAML alt kümesi ayrıştırıcı (ders ön bilgisi ve kurs dosyaları için).
// Desteklenenler: eşlemeler, "- " listeleri, liste içinde eşleme, satır içi [a, b] ve {a: b},
// tırnaklı/tırnaksız metin, sayı, true/false/null, "|" ve ">" blok metinleri, # yorumları.
// Desteklenmeyenler (bilerek): çapa/takma ad (&, *), etiketler (!!), çok belgeli akış.
// DOM kullanmaz; Node'da doğrulama betiği de aynı dosyayı içe aktarır.

export class YamlHatasi extends Error {
  constructor(mesaj, satirNo) {
    super(`YAML satır ${satirNo}: ${mesaj}`);
    this.satirNo = satirNo;
  }
}

/** Metni JavaScript değerine çevirir. */
export function yamlAyristir(metin) {
  const satirlar = metin.replace(/\r\n?/g, '\n').split('\n').map((ham, i) => ({
    ham,
    no: i + 1,
    girinti: ham.match(/^ */)[0].length,
    icerik: yorumuAt(ham).trim(),
  }));
  const okuyucu = { satirlar, konum: 0 };
  bosSatirlariAtla(okuyucu);
  if (okuyucu.konum >= satirlar.length) return {};
  const ilkGirinti = satirlar[okuyucu.konum].girinti;
  const deger = blokOku(okuyucu, ilkGirinti);
  bosSatirlariAtla(okuyucu);
  if (okuyucu.konum < satirlar.length) {
    throw new YamlHatasi('beklenmeyen girinti', satirlar[okuyucu.konum].no);
  }
  return deger;
}

function yorumuAt(satir) {
  // Tırnak dışındaki " #" sonrasını at.
  let tek = false, cift = false;
  for (let i = 0; i < satir.length; i++) {
    const k = satir[i];
    if (k === "'" && !cift) tek = !tek;
    else if (k === '"' && !tek) cift = !cift;
    else if (k === '#' && !tek && !cift && (i === 0 || /\s/.test(satir[i - 1]))) {
      return satir.slice(0, i);
    }
  }
  return satir;
}

function bosSatirlariAtla(okuyucu) {
  while (okuyucu.konum < okuyucu.satirlar.length && okuyucu.satirlar[okuyucu.konum].icerik === '') {
    okuyucu.konum++;
  }
}

function blokOku(okuyucu, girinti) {
  bosSatirlariAtla(okuyucu);
  const satir = okuyucu.satirlar[okuyucu.konum];
  if (!satir) return null;
  if (satir.icerik.startsWith('- ') || satir.icerik === '-') return listeOku(okuyucu, girinti);
  return eslemeOku(okuyucu, girinti);
}

function listeOku(okuyucu, girinti) {
  const liste = [];
  for (;;) {
    bosSatirlariAtla(okuyucu);
    const satir = okuyucu.satirlar[okuyucu.konum];
    if (!satir || satir.girinti < girinti) break;
    if (satir.girinti > girinti) throw new YamlHatasi('liste öğesinde fazla girinti', satir.no);
    if (!(satir.icerik.startsWith('- ') || satir.icerik === '-')) break;
    const kalan = satir.icerik.slice(1).trim();
    const icGirinti = girinti + (satir.ham.slice(girinti).match(/^-\s*/)[0].length);
    if (kalan === '') {
      okuyucu.konum++;
      liste.push(altBlokVeyaBos(okuyucu, girinti));
    } else if (anahtarDegerMi(kalan)) {
      // "- ad: x" biçimi: satırı, öğenin ilk anahtarı gibi yeniden yorumla.
      satir.icerik = kalan;
      satir.girinti = icGirinti;
      liste.push(eslemeOku(okuyucu, icGirinti));
    } else {
      okuyucu.konum++;
      liste.push(skalerVeyaBlokMetin(kalan, okuyucu, girinti, satir.no));
    }
  }
  return liste;
}

function eslemeOku(okuyucu, girinti) {
  const esleme = {};
  for (;;) {
    bosSatirlariAtla(okuyucu);
    const satir = okuyucu.satirlar[okuyucu.konum];
    if (!satir || satir.girinti < girinti) break;
    if (satir.girinti > girinti) throw new YamlHatasi('eşlemede fazla girinti', satir.no);
    if (satir.icerik.startsWith('- ')) break;
    const ayrim = anahtarDegerMi(satir.icerik);
    if (!ayrim) throw new YamlHatasi(`"anahtar: değer" bekleniyordu: ${satir.icerik}`, satir.no);
    const anahtar = tirnakAc(ayrim.anahtar);
    if (Object.prototype.hasOwnProperty.call(esleme, anahtar)) {
      throw new YamlHatasi(`yinelenen anahtar: ${anahtar}`, satir.no);
    }
    okuyucu.konum++;
    esleme[anahtar] = ayrim.deger === ''
      ? altBlokVeyaBos(okuyucu, girinti)
      : skalerVeyaBlokMetin(ayrim.deger, okuyucu, girinti, satir.no);
  }
  return esleme;
}

function altBlokVeyaBos(okuyucu, ustGirinti) {
  bosSatirlariAtla(okuyucu);
  const sonraki = okuyucu.satirlar[okuyucu.konum];
  if (!sonraki) return null;
  // Liste, anahtarla aynı girintide de başlayabilir ("anahtar:\n- a").
  const listeAyniGirinti = sonraki.girinti === ustGirinti && sonraki.icerik.startsWith('- ');
  if (sonraki.girinti > ustGirinti || listeAyniGirinti) return blokOku(okuyucu, sonraki.girinti);
  return null;
}

function anahtarDegerMi(icerik) {
  const eslesme = icerik.match(/^("[^"]*"|'[^']*'|[^:{}[\],#"'][^:]*?)\s*:(\s+|$)(.*)$/);
  if (!eslesme) return null;
  return { anahtar: eslesme[1].trim(), deger: eslesme[3].trim() };
}

function skalerVeyaBlokMetin(deger, okuyucu, girinti, satirNo) {
  if (deger === '|' || deger === '>' || deger === '|-' || deger === '>-') {
    return blokMetinOku(okuyucu, girinti, deger[0] === '>', deger.endsWith('-'));
  }
  return skaler(deger, satirNo);
}

function blokMetinOku(okuyucu, ustGirinti, katla, sonSatirSonuAt) {
  const parcalar = [];
  let icGirinti = null;
  while (okuyucu.konum < okuyucu.satirlar.length) {
    const satir = okuyucu.satirlar[okuyucu.konum];
    const bos = satir.ham.trim() === '';
    if (!bos && satir.girinti <= ustGirinti) break;
    if (!bos && icGirinti === null) icGirinti = satir.girinti;
    parcalar.push(bos ? '' : satir.ham.slice(icGirinti));
    okuyucu.konum++;
  }
  while (parcalar.length && parcalar[parcalar.length - 1] === '') parcalar.pop();
  let metin = katla
    ? parcalar.join('\n').replace(/([^\n])\n(?=[^\n])/g, '$1 ')
    : parcalar.join('\n');
  if (!sonSatirSonuAt) metin += '\n';
  return metin;
}

function tirnakAc(metin) {
  if (metin.length >= 2 && metin[0] === '"' && metin.endsWith('"')) {
    return metin.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  if (metin.length >= 2 && metin[0] === "'" && metin.endsWith("'")) {
    return metin.slice(1, -1).replace(/''/g, "'");
  }
  return metin;
}

function skaler(deger, satirNo) {
  if (deger.startsWith('[')) return satirIciListe(deger, satirNo);
  if (deger.startsWith('{')) return satirIciEsleme(deger, satirNo);
  if (deger[0] === '"' || deger[0] === "'") return tirnakAc(deger);
  if (deger === 'true') return true;
  if (deger === 'false') return false;
  if (deger === 'null' || deger === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(deger)) return Number(deger);
  return deger;
}

function satirIciBol(govde) {
  const parcalar = [];
  let derinlik = 0, tirnak = null, bas = 0;
  for (let i = 0; i < govde.length; i++) {
    const k = govde[i];
    if (tirnak) { if (k === tirnak) tirnak = null; continue; }
    if (k === '"' || k === "'") tirnak = k;
    else if (k === '[' || k === '{') derinlik++;
    else if (k === ']' || k === '}') derinlik--;
    else if (k === ',' && derinlik === 0) { parcalar.push(govde.slice(bas, i)); bas = i + 1; }
  }
  parcalar.push(govde.slice(bas));
  return parcalar.map((p) => p.trim()).filter((p) => p !== '');
}

function satirIciListe(deger, satirNo) {
  if (!deger.endsWith(']')) throw new YamlHatasi('kapanmayan [', satirNo);
  return satirIciBol(deger.slice(1, -1)).map((p) => skaler(p, satirNo));
}

function satirIciEsleme(deger, satirNo) {
  if (!deger.endsWith('}')) throw new YamlHatasi('kapanmayan {', satirNo);
  const sonuc = {};
  for (const parca of satirIciBol(deger.slice(1, -1))) {
    const ayrim = anahtarDegerMi(parca);
    if (!ayrim) throw new YamlHatasi(`"anahtar: değer" bekleniyordu: ${parca}`, satirNo);
    sonuc[tirnakAc(ayrim.anahtar)] = skaler(ayrim.deger, satirNo);
  }
  return sonuc;
}

/** "---" ile ayrılmış ön bilgiyi ve gövdeyi böler. */
export function onBilgiAyir(metin) {
  const temiz = metin.replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  const eslesme = temiz.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!eslesme) return { onBilgi: {}, govde: temiz, govdeBaslangicSatiri: 1 };
  const onBilgiSatirSayisi = eslesme[1].split('\n').length + 2;
  return {
    onBilgi: yamlAyristir(eslesme[1]),
    govde: eslesme[2],
    govdeBaslangicSatiri: onBilgiSatirSayisi + 1,
  };
}
