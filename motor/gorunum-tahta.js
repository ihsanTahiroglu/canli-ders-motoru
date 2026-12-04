// TAHTA görünümü (sınıf ekranı, 1600×900 tuval).
// - Oturum bağlantısıyla açılırsa eğitmenin imzalı durumunu izler (hangi slayt, hangi etkinlik).
// - Bu cihazda eğitmen anahtarı varsa klavyeyle de yönetilebilir (← → boşluk).
// - Bağlantısız açılırsa eşleme kodu gösterir; ?onizleme=kurs/ders ile yerel önizleme yapar.

import { $, kacis, kursYukle, dersYukle, temaUygula, hataGoster, baglantiRozeti } from './ortak.js';
import { oturumOku, egitmenAnahtari, sayfaBaglantisi } from './baglanti.js';
import { CanliKanal, ilkDurum } from './canli.js';
import { slaytHtml } from './slayt-cizici.js';
import { sonucHtml } from './etkinlik-cizici.js';
import { YanitDeposu } from './yanit-deposu.js';
import { sigdir, tuvaliOlcekle, tasmalariBul } from './sigdir.js';
import { eslemeBekle } from './esle.js';
import { kriptoVarMi } from './kripto.js';

const sahne = $('#sahne');
const tuval = $('#tuval');
const durumCubugu = $('#durum-cubugu');

const ortam = {
  kurs: null, ders: null, deste: [], durum: null, depo: null, kanal: null,
  gosterilen: -1, katilimciBaglantisi: '',
};

async function basla() {
  const parametre = new URLSearchParams(location.search);
  if (parametre.get('onizleme')) return onizlemeBaslat(parametre.get('onizleme'));
  if (!kriptoVarMi()) return hataGoster(tuval, 'Güvenli bağlantı gerekli', 'Sayfayı https:// ile ya da localhost üzerinden açın.');
  const oturum = oturumOku();
  if (!oturum) return eslemeEkrani();

  ortam.katilimciBaglantisi = sayfaBaglantisi('katilimci.html', oturum);
  await icerikYukle(oturum.kurs, oturum.ders);
  ortam.durum = ilkDurum(oturum);
  ortam.depo = new YanitDeposu(`cdm-yanitlar-${oturum.odaSirri.slice(0, 12)}`);
  ortam.kanal = new CanliKanal(oturum, egitmenAnahtari(oturum.odaSirri));
  ortam.kanal
    .on('durum', (durum) => { ortam.durum = durum; ciz(); })
    .on('yanit', (yanit) => { if (ortam.depo.ekle(yanit)) { etkinlikGuncelle(); yanitlariPaylas(); } })
    .on('yanitlar', (harita) => { if (ortam.depo.birlestir(harita)) etkinlikGuncelle(); })
    .on('baglanti', rozetGuncelle);
  await ortam.kanal.baslat();
  if (ortam.kanal.yonetebilir) klavyeYonetimi();
  durumCubugu.dataset.rol = ortam.kanal.yonetebilir ? 'yonetici' : 'izleyici';
  ciz();
}

async function icerikYukle(kursId, dersId) {
  ortam.kurs = await kursYukle(kursId);
  temaUygula(ortam.kurs);
  const { ders, deste } = await dersYukle(ortam.kurs, dersId);
  ortam.ders = ders;
  ortam.deste = deste;
  document.title = `${ders.baslik} · Tahta`;
}

function ciz(zorla = false) {
  const no = Math.min(Math.max(ortam.durum.slayt | 0, 0), ortam.deste.length - 1);
  if (no !== ortam.gosterilen || zorla) {
    ortam.gosterilen = no;
    tuval.innerHTML = slaytHtml(ortam.deste[no], {
      kurs: ortam.kurs, ders: ortam.ders, toplam: ortam.deste.length,
      katilimciBaglantisi: ortam.katilimciBaglantisi,
    });
  }
  etkinlikGuncelle(false);
  sigdir(tuval);
}

function etkinlikGuncelle(sigdirilsin = true) {
  const slayt = ortam.deste[ortam.gosterilen];
  if (!slayt || !slayt.etkinlik) return;
  const kayit = (ortam.durum.etkinlikler || {})[slayt.etkinlik.id] || {};
  const ozet = ortam.depo.ozet(slayt.etkinlik, kayit);
  const alan = tuval.querySelector('.etkinlik-alani');
  if (alan) alan.innerHTML = sonucHtml(slayt.etkinlik, ozet, kayit);
  const sayac = tuval.querySelector('.sayac');
  if (sayac) sayac.textContent = String(ozet.toplam);
  if (sigdirilsin && alan) sigdir(alan.parentElement);
}

let paylasimZamanlayici;
function yanitlariPaylas() {
  // Geç açılan cihazlar için birleşik kopyayı ara ara saklı yayımla.
  clearTimeout(paylasimZamanlayici);
  paylasimZamanlayici = setTimeout(() => ortam.kanal.yanitlarYayinla(ortam.depo.veri), 2500);
}

function klavyeYonetimi() {
  document.addEventListener('keydown', async (olay) => {
    if (olay.target.closest('input, textarea')) return;
    let hedef = null;
    if (['ArrowRight', 'PageDown', ' '].includes(olay.key)) hedef = ortam.gosterilen + 1;
    if (['ArrowLeft', 'PageUp'].includes(olay.key)) hedef = ortam.gosterilen - 1;
    if (hedef === null || hedef < 0 || hedef >= ortam.deste.length) return;
    olay.preventDefault();
    const etkinlikler = { ...(ortam.durum.etkinlikler || {}) };
    const yeni = ortam.deste[hedef];
    if (yeni.etkinlik && !etkinlikler[yeni.etkinlik.id]) etkinlikler[yeni.etkinlik.id] = { acik: true, tur: 0 };
    ortam.durum = { ...ortam.durum, slayt: hedef, etkinlikler };
    ciz();
    await ortam.kanal.durumYayinla(ortam.durum);
  });
}

function rozetGuncelle(baglanti) {
  const rozet = baglantiRozeti(baglanti);
  durumCubugu.className = `durum-cubugu ${rozet.sinif}`;
  durumCubugu.textContent = ortam.kanal && ortam.kanal.yonetebilir ? `${rozet.yazi} · klavyeyle yönetebilirsiniz` : rozet.yazi;
}

async function eslemeEkrani() {
  const aracilar = (new URLSearchParams(location.search).get('araci') || '').split(',').filter((a) => /^wss?:\/\//.test(a));
  const { kod } = await eslemeBekle((hash) => {
    location.hash = hash;
    location.reload();
  }, aracilar);
  tuval.innerHTML = `<section class="slayt tur-esleme">
      <p class="etiket">CANLI DERS MOTORU · TAHTA</p>
      <h1 class="baslik">Bu ekranı tahta yapın</h1>
      <p class="esleme-yazi">Eğitmen telefonunda <b>Menü → Tahtayı eşle</b> bölümüne bu kodu girin:</p>
      <p class="esleme-kodu" aria-label="Eşleme kodu">${kacis(kod.slice(0, 3))}&nbsp;${kacis(kod.slice(3))}</p>
      <p class="esleme-not">Kod yalnız bu sayfa açıkken geçerlidir. Telefon bu ekrana yalnızca ders bağlantısını gönderir.</p>
    </section>`;
  durumCubugu.textContent = 'Eşleme bekleniyor';
}

async function onizlemeBaslat(yol) {
  const [kursId, dersId] = String(yol).split('/');
  try {
    await icerikYukle(kursId, dersId);
  } catch (hata) {
    hataGoster(tuval, 'Ders yüklenemedi', hata.message);
    return;
  }
  ortam.durum = { slayt: Number(new URLSearchParams(location.search).get('slayt')) || 0, etkinlikler: {} };
  ortam.depo = new YanitDeposu();
  ortam.katilimciBaglantisi = `${location.origin}/katilimci.html#onizleme`;
  durumCubugu.textContent = 'Önizleme · ← → ile gezinin · canlı bağlantı yok';
  ciz();
  document.addEventListener('keydown', (olay) => {
    const fark = { ArrowRight: 1, ' ': 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[olay.key];
    if (!fark) return;
    ortam.durum.slayt = Math.min(Math.max(ortam.gosterilen + fark, 0), ortam.deste.length - 1);
    ciz();
  });
}

// Test ve denetim kancası: yalnız yerel çizim yapar, hiçbir şey yayımlamaz.
window.cdmTahta = {
  slaytSayisi: () => ortam.deste.length,
  goster: (no) => { ortam.durum = { ...ortam.durum, slayt: no }; ciz(true); return ortam.deste[no]?.tur; },
  tasmalar: () => tasmalariBul(tuval, tuval),
};

function olcekle() { tuvaliOlcekle(tuval, sahne); }
window.addEventListener('resize', olcekle);
olcekle();
sahne.addEventListener('dblclick', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
});
let imlecZamani;
document.addEventListener('mousemove', () => {
  document.body.classList.remove('imlec-gizli');
  clearTimeout(imlecZamani);
  imlecZamani = setTimeout(() => document.body.classList.add('imlec-gizli'), 2500);
});

basla().catch((hata) => {
  console.error(hata);
  hataGoster(tuval, 'Tahta başlatılamadı', hata.message);
});
