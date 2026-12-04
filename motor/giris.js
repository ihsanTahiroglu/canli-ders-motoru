// Ana sayfa: kurs/ders listesi, eğitmen oturumu başlatma, kayıtlı oturumlar.

import { $, kacis, katalogYukle, hataGoster } from './ortak.js';
import { yeniOturum, kayitliOturumlar, oturumHash } from './baglanti.js';
import { kriptoVarMi } from './kripto.js';

async function basla() {
  oturumlariCiz();
  if (!kriptoVarMi()) {
    $('#uyari').hidden = false;
    $('#uyari').textContent = 'Bu sayfa güvenli bağlantı (https ya da localhost) gerektirir; eğitmen oturumu başlatılamaz.';
  }
  const kurslar = await katalogYukle();
  $('#kurslar').innerHTML = kurslar.map((kurs) => `
    <section class="kart kurs-karti">
      <h2>${kacis(kurs.ad)}</h2>
      <ol class="ders-listesi">
        ${(kurs.dersler || []).map((d, i) => `
          <li>
            <span class="ders-adi"><small>${i + 1}. ders</small>${kacis(d.baslik || d.id)}</span>
            <span class="ders-dugmeleri">
              <button type="button" class="birincil" data-baslat="${kacis(kurs.id)}/${kacis(d.id)}">Eğitmen olarak başlat</button>
              <a class="dugme ikincil" href="tahta.html?onizleme=${encodeURIComponent(kurs.id)}/${encodeURIComponent(d.id)}">Tahtada önizle</a>
            </span>
          </li>`).join('')}
      </ol>
    </section>`).join('') || '<p>Katalogda kurs yok.</p>';

  $('#kurslar').addEventListener('click', async (olay) => {
    const dugme = olay.target.closest('[data-baslat]');
    if (!dugme) return;
    if (!kriptoVarMi()) return;
    const [kurs, ders] = dugme.dataset.baslat.split('/');
    dugme.disabled = true;
    // ?araci=wss://... ile kendi MQTT aracınızı (ya da testte yerel aracıyı) kullanabilirsiniz.
    const aracilar = (new URLSearchParams(location.search).get('araci') || '').split(',').filter((a) => /^wss?:\/\//.test(a));
    const oturum = await yeniOturum(kurs, ders, { yalnizYerel: $('#yalniz-yerel').checked, aracilar });
    location.href = `egitmen.html${oturumHash(oturum)}`;
  });
}

function oturumlariCiz() {
  const oturumlar = kayitliOturumlar();
  const alan = $('#oturumlar');
  if (!oturumlar.length) { alan.hidden = true; return; }
  alan.hidden = false;
  alan.querySelector('ul').innerHTML = oturumlar.slice(0, 5).map((k) => {
    const tarih = new Date(k.olusturma).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
    return `<li><a href="egitmen.html${kacis(oturumHash(k.oturum))}">${kacis(k.oturum.kurs)} · ${kacis(k.oturum.ders)}</a> <small>${kacis(tarih)}</small></li>`;
  }).join('');
}

basla().catch((hata) => {
  console.error(hata);
  hataGoster($('#kurslar'), 'Kurslar yüklenemedi', hata.message);
});
