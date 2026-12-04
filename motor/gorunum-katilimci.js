// KATILIMCI TELEFONU görünümü.
// - Ders kilidi: eğitmenin imzalı "basladi" durumu gelene kadar içerik yüklenmez ve gösterilmez.
// - Katılımcı slaytlarda kendisi gezer; "Eğitmenin slaytına git" ile eğitmene döner (takip modu).
// - İstem kopyalama, dosya indirme ve etkinlik yanıtları buradan yapılır. Ad sorulmaz.

import { $, kursYukle, dersYukle, temaUygula, hataGoster, baglantiRozeti, kopyala, bildirim } from './ortak.js';
import { oturumOku, katilimciKimligi } from './baglanti.js';
import { CanliKanal } from './canli.js';
import { katilimciKartiHtml, istemlerSekmesiHtml, dosyalarSekmesiHtml } from './katilimci-kart.js';
import { katilimciFormuHtml } from './etkinlik-cizici.js';
import { SINIRLAR } from './yanit-deposu.js';
import { kriptoVarMi } from './kripto.js';

const ortam = {
  oturum: null, kanal: null, durum: null, kurs: null, ders: null, deste: [],
  benimSlaytim: 0, takip: true, kim: '', sekme: 'slayt', cizilen: { no: -1, imza: '' },
};

async function basla() {
  if (!kriptoVarMi()) return hataGoster($('#icerik'), 'Güvenli bağlantı gerekli', 'Sayfayı https:// ile açın.');
  const oturum = oturumOku();
  if (!oturum) return hataGoster($('#icerik'), 'Bağlantı eksik', 'Tahtadaki QR kodu yeniden okutun.');
  ortam.oturum = oturum;
  ortam.kim = katilimciKimligi(oturum.odaSirri);
  ortam.kanal = new CanliKanal(oturum);
  ortam.kanal
    .on('durum', durumGeldi)
    .on('baglanti', (b) => {
      const r = baglantiRozeti(b);
      $('#baglanti-rozeti').className = `rozet ${r.sinif}`;
      $('#baglanti-rozeti').textContent = r.yazi;
    });
  kilitCiz();
  olaylariBagla();
  await ortam.kanal.baslat();
}

async function durumGeldi(durum) {
  const ilkAcilis = !ortam.durum || !ortam.durum.basladi;
  ortam.durum = durum;
  if (!durum.basladi) { kilitCiz(); return; }
  if (!ortam.deste.length) {
    try {
      ortam.kurs = await kursYukle(ortam.oturum.kurs);
      temaUygula(ortam.kurs);
      ({ ders: ortam.ders, deste: ortam.deste } = await dersYukle(ortam.kurs, ortam.oturum.ders));
      document.title = ortam.ders.baslik;
    } catch (hata) {
      hataGoster($('#icerik'), 'Ders yüklenemedi', hata.message);
      return;
    }
  }
  if (ilkAcilis || ortam.takip) ortam.benimSlaytim = durum.slayt | 0;
  document.body.classList.remove('kilitli');
  ciz();
}

function kilitCiz() {
  document.body.classList.add('kilitli');
  $('#icerik').innerHTML = `<div class="kilit-ekrani">
      <div class="kilit-simge" aria-hidden="true">🔒</div>
      <h1>Ders henüz başlamadı</h1>
      <p>Eğitmen dersi başlattığında bu sayfa kendiliğinden açılacak. Sayfayı kapatmayın.</p>
    </div>`;
}

function benimYanitlarim(etkinlikId, tur) {
  try {
    const hepsi = JSON.parse(localStorage.getItem(`cdm-benim-${ortam.oturum.odaSirri.slice(0, 12)}`) || '{}');
    return (hepsi[etkinlikId] || []).filter((y) => y.tur === tur);
  } catch {
    return [];
  }
}

function benimYanitimiKaydet(etkinlikId, yanit, degistir) {
  const anahtar = `cdm-benim-${ortam.oturum.odaSirri.slice(0, 12)}`;
  const hepsi = JSON.parse(localStorage.getItem(anahtar) || '{}');
  const liste = (hepsi[etkinlikId] || []).filter((y) => y.tur === yanit.tur);
  hepsi[etkinlikId] = degistir ? [yanit] : [...liste, yanit];
  localStorage.setItem(anahtar, JSON.stringify(hepsi));
}

function kayitAl(slayt) {
  return slayt && slayt.etkinlik ? ((ortam.durum.etkinlikler || {})[slayt.etkinlik.id] || {}) : {};
}

function ciz() {
  const no = Math.min(Math.max(ortam.benimSlaytim, 0), ortam.deste.length - 1);
  const slayt = ortam.deste[no];
  const egitmenNo = ortam.durum.slayt | 0;

  $('#gezinme').hidden = ortam.sekme !== 'slayt';
  $('#slayt-no').textContent = `${no + 1} / ${ortam.deste.length}`;
  $('#geri').disabled = no === 0;
  $('#ileri').disabled = no === ortam.deste.length - 1;
  const gitDugmesi = $('#egitmene-git');
  gitDugmesi.hidden = no === egitmenNo;
  gitDugmesi.textContent = `Eğitmenin slaytına git (${egitmenNo + 1})`;
  $('#bitti-bandi').hidden = !ortam.durum.bitti;

  if (ortam.sekme !== 'slayt') {
    if (ortam.cizilen.no !== `sekme-${ortam.sekme}`) {
      $('#icerik').innerHTML = ortam.sekme === 'istemler'
        ? istemlerSekmesiHtml(ortam.deste) : dosyalarSekmesiHtml(ortam.ders, ortam.kurs);
      ortam.cizilen = { no: `sekme-${ortam.sekme}`, imza: '' };
    }
    return;
  }
  const kayit = kayitAl(slayt);
  const tur = kayit.tur || 0;
  const imza = JSON.stringify([kayit.acik, tur, ortam.durum.bitti]);
  if (ortam.cizilen.no !== no) {
    const benim = slayt.etkinlik ? benimYanitlarim(slayt.etkinlik.id, tur) : [];
    $('#icerik').innerHTML = `<article class="kart tur-${slayt.tur}">${katilimciKartiHtml(slayt, {
      kurs: ortam.kurs, ders: ortam.ders, kayit: { ...kayit, acik: kayit.acik && !ortam.durum.bitti }, benim,
    })}</article>`;
    ortam.cizilen = { no, imza };
    window.scrollTo(0, 0);
  } else if (ortam.cizilen.imza !== imza) {
    yanitAlaniniYenile(slayt, kayit);
    ortam.cizilen.imza = imza;
  }
}

function yanitAlaniniYenile(slayt, kayit) {
  const alan = $('.yanit-alani');
  if (!alan || !slayt.etkinlik) return;
  // Kullanıcı yazıyorsa ve etkinlik hâlâ açıksa yazdığını silme.
  const yaziyor = alan.contains(document.activeElement) && document.activeElement.value;
  if (yaziyor && kayit.acik) return;
  const tur = kayit.tur || 0;
  alan.innerHTML = katilimciFormuHtml(slayt.etkinlik, { ...kayit, acik: kayit.acik && !ortam.durum.bitti },
    benimYanitlarim(slayt.etkinlik.id, tur));
}

async function yanitGonder(etkinlik, deger, cokluKayit) {
  const slayt = ortam.deste.find((s) => s.etkinlik && s.etkinlik.id === etkinlik);
  const kayit = kayitAl(slayt);
  if (!kayit.acik || ortam.durum.bitti) { bildirim('Bu etkinlik şu an kapalı.'); return; }
  const tur = kayit.tur || 0;
  const onceki = benimYanitlarim(etkinlik, tur);
  const anahtar = cokluKayit ? `${ortam.kim}:${onceki.length}` : ortam.kim;
  const yanit = { etkinlik, anahtar, deger, zaman: Date.now(), tur };
  await ortam.kanal.yanitGonder(yanit);
  benimYanitimiKaydet(etkinlik, yanit, !cokluKayit);
  yanitAlaniniYenile(slayt, kayit);
  bildirim('Yanıtınız gönderildi');
}

function olaylariBagla() {
  $('#geri').addEventListener('click', () => { ortam.takip = false; ortam.benimSlaytim--; ciz(); });
  $('#ileri').addEventListener('click', () => { ortam.takip = false; ortam.benimSlaytim++; ciz(); });
  $('#egitmene-git').addEventListener('click', () => { ortam.takip = true; ortam.benimSlaytim = ortam.durum.slayt | 0; ciz(); });
  $('#sekmeler').addEventListener('click', (olay) => {
    const dugme = olay.target.closest('[data-sekme]');
    if (!dugme || !ortam.deste.length) return;
    ortam.sekme = dugme.dataset.sekme;
    document.querySelectorAll('#sekmeler [data-sekme]').forEach((d) => d.setAttribute('aria-selected', String(d === dugme)));
    ortam.cizilen.no = -1;
    ciz();
  });
  $('#icerik').addEventListener('click', (olay) => {
    const secim = olay.target.closest('[data-yanit]');
    if (secim) { yanitGonder(secim.dataset.yanit, Number(secim.dataset.deger), false); return; }
    const istem = olay.target.closest('[data-kopyala-istem]');
    if (istem) kopyala(ortam.deste[Number(istem.dataset.kopyalaIstem)].istem, istem);
  });
  $('#icerik').addEventListener('submit', (olay) => {
    const form = olay.target.closest('[data-form]');
    if (!form) return;
    olay.preventDefault();
    if (form.dataset.tur === 'kelime') {
      const kelimeler = [...form.querySelectorAll('input')].map((g) => g.value.trim()).filter(Boolean).slice(0, SINIRLAR.kelimeKisiBasi);
      if (!kelimeler.length) { bildirim('Önce bir kelime yazın.'); return; }
      yanitGonder(form.dataset.form, kelimeler, false);
    } else {
      const metin = form.metin.value.trim().slice(0, SINIRLAR.panoMetni);
      if (!metin) { bildirim('Önce bir şey yazın.'); return; }
      yanitGonder(form.dataset.form, metin, true);
    }
  });
}

// Test kancası.
window.cdmKatilimci = {
  slaytSayisi: () => ortam.deste.length,
  goster: (no) => { ortam.takip = false; ortam.benimSlaytim = no; ortam.sekme = 'slayt'; ortam.cizilen.no = -1; ciz(); },
  sekme: (ad) => document.querySelector(`#sekmeler [data-sekme="${ad}"]`)?.click(),
  kilitli: () => document.body.classList.contains('kilitli'),
  olcum: () => ({
    yatayTasma: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    genisOgeler: [...document.querySelectorAll('#icerik *')]
      .filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
      .map((el) => el.tagName.toLowerCase() + (el.className ? `.${String(el.className).split(' ')[0]}` : '')).slice(0, 5),
  }),
};

basla().catch((hata) => {
  console.error(hata);
  hataGoster($('#icerik'), 'Sayfa başlatılamadı', hata.message);
});
