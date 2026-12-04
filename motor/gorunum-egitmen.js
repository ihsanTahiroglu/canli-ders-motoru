// EĞİTMEN TELEFONU görünümü: slayt geçişi, ders kilidi, etkinlik denetimi, kılavuz kartı.
// Her değişiklik imzalı durum olarak yayımlanır; tahta ve katılımcılar bu durumu izler.

import { $, kacis, kursYukle, dersYukle, temaUygula, hataGoster, baglantiRozeti, kopyala, ekranAcikTut, bildirim, qrSvg } from './ortak.js';
import { oturumOku, egitmenAnahtari, sayfaBaglantisi, oturumHash } from './baglanti.js';
import { CanliKanal, ilkDurum } from './canli.js';
import { slaytHtml } from './slayt-cizici.js';
import { sonucHtml } from './etkinlik-cizici.js';
import { YanitDeposu } from './yanit-deposu.js';
import { sigdir, tasmalariBul } from './sigdir.js';
import { kilavuzKartiHtml, etkinlikDenetimiHtml, istemOnizlemeHtml, slaytListesiHtml } from './egitmen-kart.js';
import { eslemeGonder } from './esle.js';

const ortam = { oturum: null, kurs: null, ders: null, deste: [], durum: null, depo: null, kanal: null, kisaKilavuz: false };

async function basla() {
  const oturum = oturumOku();
  if (!oturum) return hataGoster($('#kart-alani'), 'Oturum bağlantısı yok', 'Ana sayfadan bir ders seçip “Eğitmen olarak başlat” deyin.');
  const anahtar = egitmenAnahtari(oturum.odaSirri);
  if (!anahtar) {
    return hataGoster($('#kart-alani'), 'Bu cihaz bu dersin eğitmeni değil',
      'Eğitmen anahtarı yalnız oturumu başlatan cihazda saklanır. Yeni bir oturum başlatın ya da oturumu başlattığınız cihazı kullanın.');
  }
  ortam.oturum = oturum;
  ortam.kurs = await kursYukle(oturum.kurs);
  temaUygula(ortam.kurs);
  ({ ders: ortam.ders, deste: ortam.deste } = await dersYukle(ortam.kurs, oturum.ders));
  document.title = `${ortam.ders.baslik} · Eğitmen`;
  $('#ders-adi').textContent = ortam.ders.baslik;
  ortam.kisaKilavuz = localStorage.getItem('cdm-kisa-kilavuz') === '1';
  ortam.durum = ilkDurum(oturum);
  ortam.depo = new YanitDeposu(`cdm-yanitlar-${oturum.odaSirri.slice(0, 12)}`);
  ortam.kanal = new CanliKanal(oturum, anahtar);
  ortam.kanal
    .on('durum', (durum) => { ortam.durum = durum; ciz(); })
    .on('yanit', (y) => { if (ortam.depo.ekle(y)) { etkinlikCiz(); yanitlariPaylas(); } })
    .on('yanitlar', (h) => { if (ortam.depo.birlestir(h)) etkinlikCiz(); })
    .on('baglanti', (b) => {
      const r = baglantiRozeti(b);
      const rozet = $('#baglanti-rozeti');
      rozet.className = `rozet ${r.sinif}`;
      rozet.textContent = r.yazi;
      rozet.title = b.araci || '';
    });
  await ortam.kanal.baslat();
  olaylariBagla();
  menuDoldur();
  ekranAcikTut();
  setInterval(sureGuncelle, 1000);
  ciz();
}

async function yayinla(degisiklik) {
  ortam.durum = { ...ortam.durum, ...degisiklik };
  ciz();
  try {
    await ortam.kanal.durumYayinla(ortam.durum);
  } catch (hata) {
    bildirim(`Gönderilemedi: ${hata.message}`);
  }
}

function git(no) {
  if (no < 0 || no >= ortam.deste.length) return;
  const etkinlikler = { ...(ortam.durum.etkinlikler || {}) };
  const slayt = ortam.deste[no];
  // Etkinlik slaytına ilk kez gelinince etkinlik kendiliğinden açılır.
  if (slayt.etkinlik && !etkinlikler[slayt.etkinlik.id]) etkinlikler[slayt.etkinlik.id] = { acik: true, tur: 0, gizli: [] };
  yayinla({ slayt: no, etkinlikler });
}

function etkinlikDegistir(degisiklik) {
  const slayt = ortam.deste[ortam.durum.slayt];
  if (!slayt || !slayt.etkinlik) return;
  const id = slayt.etkinlik.id;
  const onceki = (ortam.durum.etkinlikler || {})[id] || { acik: false, tur: 0, gizli: [] };
  const yeni = typeof degisiklik === 'function' ? degisiklik(onceki) : { ...onceki, ...degisiklik };
  yayinla({ etkinlikler: { ...ortam.durum.etkinlikler, [id]: yeni } });
}

function ciz() {
  const no = Math.min(ortam.durum.slayt | 0, ortam.deste.length - 1);
  const slayt = ortam.deste[no];
  $('#slayt-bilgi').textContent = `${no + 1} / ${ortam.deste.length}${slayt.asamaAdi ? ` · ${slayt.asamaAdi}` : ''}`;
  $('#onceki').disabled = no === 0;
  $('#sonraki').disabled = no === ortam.deste.length - 1;
  kilitBandiCiz();

  // Etkinlik slaytında önizleme küçülür; denetim düğmeleri kaydırmadan görünsün (K-16).
  $('#onizleme').classList.toggle('kucuk', !!slayt.etkinlik);
  const tuval = $('#onizleme-tuval');
  if (tuval.dataset.no !== String(no)) {
    tuval.dataset.no = String(no);
    tuval.innerHTML = slaytHtml(slayt, {
      kurs: ortam.kurs, ders: ortam.ders, toplam: ortam.deste.length,
      katilimciBaglantisi: sayfaBaglantisi('katilimci.html', ortam.oturum),
    });
    $('#kilavuz').innerHTML = kilavuzKartiHtml(slayt, ortam.kisaKilavuz) + istemOnizlemeHtml(slayt);
    $('#kart-alani').scrollTop = 0;
  }
  etkinlikCiz();
  onizlemeOlcekle();
  $('#slayt-listesi').innerHTML = slaytListesiHtml(ortam.deste, no);
}

function etkinlikCiz() {
  const slayt = ortam.deste[ortam.durum.slayt | 0];
  const alan = $('#etkinlik-denetimi');
  if (!slayt || !slayt.etkinlik) { alan.hidden = true; alan.innerHTML = ''; return; }
  const kayit = (ortam.durum.etkinlikler || {})[slayt.etkinlik.id] || {};
  const ozet = ortam.depo.ozet(slayt.etkinlik, kayit);
  alan.hidden = false;
  alan.innerHTML = etkinlikDenetimiHtml(slayt.etkinlik, kayit, ozet);
  const sonucAlani = $('#onizleme-tuval .etkinlik-alani');
  if (sonucAlani) sonucAlani.innerHTML = sonucHtml(slayt.etkinlik, ozet, { ...kayit, sonuc: true });
  const sayac = $('#onizleme-tuval .sayac');
  if (sayac) sayac.textContent = String(ozet.toplam);
  sigdir($('#onizleme-tuval'));
}

function kilitBandiCiz() {
  const bant = $('#kilit-bandi');
  if (!ortam.durum.basladi) {
    bant.className = 'kilit-bandi kilitli';
    bant.innerHTML = `<span>Katılımcı ekranları <b>kilitli</b>. Herkes QR'ı okuttuysa başlatın.</span>
      <button type="button" id="dersi-baslat" class="birincil">Dersi başlat</button>`;
  } else if (ortam.durum.bitti) {
    bant.className = 'kilit-bandi bitti';
    bant.innerHTML = '<span>Ders bitti. Katılımcılar içeriği görmeye devam eder; etkinlikler kapalı.</span>';
  } else {
    bant.className = 'kilit-bandi acik';
    bant.innerHTML = '<span>Ders açık · katılımcılar içeriği görüyor</span><span id="sure" class="sure"></span>';
    sureGuncelle();
  }
}

function sureGuncelle() {
  const yer = $('#sure');
  if (!yer || !ortam.durum.baslamaZamani) return;
  const saniye = Math.max(0, Math.floor((Date.now() - ortam.durum.baslamaZamani) / 1000));
  const hedef = Number(ortam.ders.sure) || 0;
  yer.textContent = `${String(Math.floor(saniye / 60)).padStart(2, '0')}:${String(saniye % 60).padStart(2, '0')}${hedef ? ` / ${hedef}:00` : ''}`;
  yer.classList.toggle('asim', hedef > 0 && saniye > hedef * 60);
}

function onizlemeOlcekle() {
  const kap = $('#onizleme');
  const olcek = kap.clientWidth / 1600;
  $('#onizleme-tuval').style.transform = `scale(${olcek})`;
  kap.style.height = `${900 * olcek}px`;
}

let paylasimZamanlayici;
function yanitlariPaylas() {
  clearTimeout(paylasimZamanlayici);
  paylasimZamanlayici = setTimeout(() => ortam.kanal.yanitlarYayinla(ortam.depo.veri), 3000);
}

function olaylariBagla() {
  $('#onceki').addEventListener('click', () => git((ortam.durum.slayt | 0) - 1));
  $('#sonraki').addEventListener('click', () => git((ortam.durum.slayt | 0) + 1));
  $('#kilit-bandi').addEventListener('click', (olay) => {
    if (olay.target.id === 'dersi-baslat') yayinla({ basladi: true, baslamaZamani: Date.now() });
  });
  $('#etkinlik-denetimi').addEventListener('click', (olay) => {
    const dugme = olay.target.closest('[data-komut]');
    if (!dugme) return;
    const komut = dugme.dataset.komut;
    if (komut === 'ac-kapa') etkinlikDegistir((k) => ({ ...k, acik: !k.acik }));
    if (komut === 'sonuc') etkinlikDegistir((k) => ({ ...k, sonuc: !k.sonuc }));
    if (komut === 'dogru') etkinlikDegistir((k) => ({ ...k, dogruGoster: !k.dogruGoster, sonuc: true }));
    if (komut === 'gizle') etkinlikDegistir((k) => ({ ...k, gizli: [...new Set([...(k.gizli || []), dugme.dataset.anahtar])] }));
    if (komut === 'sifirla' && confirm('Bu etkinliğin tüm yanıtları sıfırlansın mı?')) {
      etkinlikDegistir((k) => ({ acik: true, tur: (k.tur || 0) + 1, gizli: [] }));
    }
  });
  document.addEventListener('keydown', (olay) => {
    if (olay.target.closest('input, textarea') || $('#menu').open) return;
    if (olay.key === 'ArrowRight') git((ortam.durum.slayt | 0) + 1);
    if (olay.key === 'ArrowLeft') git((ortam.durum.slayt | 0) - 1);
  });
  $('#menu-ac').addEventListener('click', () => $('#menu').showModal());
  $('#menu-kapat').addEventListener('click', () => $('#menu').close());
  $('#slayt-listesi').addEventListener('click', (olay) => {
    const dugme = olay.target.closest('[data-git]');
    if (!dugme) return;
    git(Number(dugme.dataset.git));
    $('#menu').close();
  });
  window.addEventListener('resize', onizlemeOlcekle);
}

function menuDoldur() {
  const tahta = sayfaBaglantisi('tahta.html', ortam.oturum);
  const katilimci = sayfaBaglantisi('katilimci.html', ortam.oturum);
  $('#tahta-ac').href = tahta;
  $('#tahta-kopyala').addEventListener('click', (o) => kopyala(tahta, o.currentTarget));
  $('#katilimci-kopyala').addEventListener('click', (o) => kopyala(katilimci, o.currentTarget));
  $('#katilimci-qr').innerHTML = qrSvg(katilimci, 4);
  $('#kisa-kilavuz').checked = ortam.kisaKilavuz;
  $('#kisa-kilavuz').addEventListener('change', (o) => {
    ortam.kisaKilavuz = o.target.checked;
    localStorage.setItem('cdm-kisa-kilavuz', ortam.kisaKilavuz ? '1' : '0');
    $('#onizleme-tuval').dataset.no = '';
    ciz();
  });
  $('#esle-formu').addEventListener('submit', async (olay) => {
    olay.preventDefault();
    const dugme = olay.target.querySelector('button');
    const sonuc = $('#esle-sonuc');
    dugme.disabled = true;
    sonuc.textContent = 'Tahtaya gönderiliyor…';
    try {
      await eslemeGonder(olay.target.kod.value, oturumHash(ortam.oturum), ortam.oturum.aracilar);
      sonuc.textContent = 'Tahta bağlandı ✓';
    } catch (hata) {
      sonuc.textContent = hata.message;
    } finally {
      dugme.disabled = false;
    }
  });
  $('#dersi-bitir').addEventListener('click', () => {
    if (!confirm('Ders bitirilsin mi? Tüm etkinlikler kapanır.')) return;
    const etkinlikler = Object.fromEntries(Object.entries(ortam.durum.etkinlikler || {}).map(([k, v]) => [k, { ...v, acik: false }]));
    yayinla({ bitti: true, etkinlikler });
    $('#menu').close();
  });
}

// Test kancası: kartın kaydırma gerektirip gerektirmediğini ve taşmaları raporlar.
window.cdmEgitmen = {
  slaytSayisi: () => ortam.deste.length,
  git,
  olcum: () => {
    const alan = $('#kart-alani');
    return {
      kaydirmaGerekli: alan.scrollHeight > alan.clientHeight + 1,
      fazlaYukseklik: Math.max(0, alan.scrollHeight - alan.clientHeight),
      yatayTasma: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      onizlemeTasmalari: tasmalariBul($('#onizleme-tuval'), $('#onizleme-tuval')).length,
    };
  },
};

basla().catch((hata) => {
  console.error(hata);
  hataGoster($('#kart-alani'), 'Eğitmen ekranı başlatılamadı', hata.message);
});
