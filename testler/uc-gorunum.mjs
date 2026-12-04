#!/usr/bin/env node
// Uçtan uca test: 1 eğitmen telefonu + 1 tahta + 6 katılımcı telefonu, AYRI tarayıcı
// bağlamlarında (ayrı cihaz gibi), yerel MQTT aracısı üzerinden.
// Her slaytta üç görünümün ekran görüntüsünü alır ve taşma raporu yazar.
// Kullanım: npm install && node testler/uc-gorunum.mjs   → testler/cikti/rapor.md

import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { statikSunucu, yerelAraci, playwrightYukle } from './ortam.mjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const CIKTI = join(KOK, 'testler', 'cikti');
const KATILIMCI_SAYISI = 6;
const TELEFON = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

// Katılımcıların etkinliklere vereceği örnek yanıtlar (sırayla 6 kişi).
const YANITLAR = {
  oylama: [1, 1, 2, 0, 1, 3],
  yoklama: [1, 1, 2, 1, 0, 1],
  olcek: [4, 5, 3, 4, 5, 4],
  kelime: [['ihtiyaç'], ['mecburiyet', 'iş'], ['hata'], ['ihtiyaç', 'merak'], ['usta'], ['ihtiyaç', 'iş']],
  pano: [
    'Bu yönetmelik yarından itibaren nöbet çizelgenizi değiştiriyor; önce sizin yaşadığınız sorunları duyalım.',
    'Geçen yıl en çok zorlandığınız veli görüşmesini düşünün: bugün onun için üç cümle hazırlayacağız.',
    'Bu eğitimden sonra ölçme sonuçlarını 10 dakikada raporlayabileceksiniz. Şu an kaç dakika sürüyor?',
    'Hangi konuda bir meslektaşınıza en çok danışılıyor? Bugün o deneyimden başlayacağız.',
    '',
    'Kendi sınıfınızdan bir örnekle başlayalım: dikkat dağınıklığını en son ne zaman fark ettiniz?',
  ],
};

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const konsolHatalari = [];
function izle(sayfa, ad) {
  sayfa.on('pageerror', (h) => konsolHatalari.push(`${ad}: ${h.message}`));
  sayfa.on('console', (m) => { if (m.type() === 'error') konsolHatalari.push(`${ad}: ${m.text()}`); });
}

async function main() {
  await rm(CIKTI, { recursive: true, force: true });
  for (const k of ['tahta', 'egitmen', 'katilimci']) await mkdir(join(CIKTI, k), { recursive: true });
  const sunucu = await statikSunucu(KOK);
  const araci = await yerelAraci();
  const { chromium } = playwrightYukle();
  const tarayici = await chromium.launch();
  const sonuc = { slaytlar: [], kontroller: [] };
  const kontrol = (ad, gecti, ayrinti = '') => { sonuc.kontroller.push({ ad, gecti, ayrinti }); console.log(`${gecti ? 'GEÇTİ' : 'KALDI'}  ${ad}${ayrinti ? ` · ${ayrinti}` : ''}`); };

  try {
    // 1) Eğitmen telefonundan oturum başlat.
    const eg = await (await tarayici.newContext({ ...TELEFON, deviceScaleFactor: 2 })).newPage();
    izle(eg, 'eğitmen');
    await eg.goto(`${sunucu.adres}index.html?araci=${encodeURIComponent(araci.adres)}`);
    await eg.click('[data-baslat]');
    await eg.waitForURL(/egitmen\.html#/);
    await eg.waitForFunction(() => window.cdmEgitmen && window.cdmEgitmen.slaytSayisi() > 0);
    const hash = new URL(eg.url()).hash;
    kontrol('Bağlantıda özel anahtar yok', !/"d"|ozel|jwk/i.test(decodeURIComponent(hash)));

    // 2) Tahta: eşleme kodu ile bağlan.
    const ta = await (await tarayici.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
    izle(ta, 'tahta');
    await ta.goto(`${sunucu.adres}tahta.html?araci=${encodeURIComponent(araci.adres)}`);
    await ta.waitForSelector('.esleme-kodu');
    await ta.screenshot({ path: join(CIKTI, 'tahta', 'eslesme-kodu.png') });
    const kod = (await ta.textContent('.esleme-kodu')).replace(/[^0-9A-Z]/g, '');
    await eg.click('#menu-ac');
    await eg.fill('#esle-formu input', kod);
    await eg.click('#esle-formu button');
    await eg.waitForFunction(() => document.querySelector('#esle-sonuc').textContent.includes('bağlandı'), null, { timeout: 25000 });
    await eg.click('#menu-kapat');
    await ta.waitForSelector('.slayt[data-no="0"]', { timeout: 15000 });
    kontrol('Tahta 6 haneli kodla eşlendi', new URL(ta.url()).hash === hash);
    kontrol('Tahtada eğitmen anahtarı yok (yalnız izler)', (await ta.getAttribute('#durum-cubugu', 'data-rol')) === 'izleyici');

    // 3) Katılımcılar (her biri ayrı cihaz).
    const katilimcilar = [];
    for (let i = 0; i < KATILIMCI_SAYISI; i++) {
      const sayfa = await (await tarayici.newContext({ ...TELEFON, deviceScaleFactor: i === 0 ? 2 : 1 })).newPage();
      izle(sayfa, `katılımcı${i + 1}`);
      await sayfa.goto(`${sunucu.adres}katilimci.html${hash}`);
      katilimcilar.push(sayfa);
    }
    const k0 = katilimcilar[0];
    await bekle(1500);
    const kilitliler = await Promise.all(katilimcilar.map((k) => k.evaluate(() => window.cdmKatilimci.kilitli())));
    kontrol('Ders kilidi: başlatılmadan katılımcı içerik görmez', kilitliler.every(Boolean));
    const dersIstegiVarMi = await k0.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('/dersler/')));
    kontrol('Kilitliyken ders dosyası indirilmedi', !dersIstegiVarMi);
    await k0.screenshot({ path: join(CIKTI, 'katilimci', 'kilit.png') });

    // 4) Sahte eğitmen komutu: başka bir anahtarla imzalanmış durum reddedilmeli.
    await k0.evaluate(async () => {
      const { CanliKanal } = await import('./motor/canli.js');
      const { oturumOku } = await import('./motor/baglanti.js');
      const kripto = await import('./motor/kripto.js');
      const sahte = await kripto.anahtarCiftiOlustur();
      const kanal = new CanliKanal(oturumOku(), sahte.ozelJwk);
      await kanal.baslat();
      await kanal.durumYayinla({ basladi: true, slayt: 9, etkinlikler: {} });
    });
    await bekle(2000);
    const tahtaNo = await ta.getAttribute('.slayt', 'data-no');
    const halaKilitli = await k0.evaluate(() => window.cdmKatilimci.kilitli());
    kontrol('Sahte imzalı komut reddedildi (tahta ve kilit değişmedi)', tahtaNo === '0' && halaKilitli, `tahta=${tahtaNo}`);

    // 5) Dersi başlat.
    await eg.click('#dersi-baslat');
    await Promise.all(katilimcilar.map((k) => k.waitForFunction(() => !window.cdmKatilimci.kilitli(), null, { timeout: 15000 })));
    kontrol('Başlatınca tüm katılımcı ekranları açıldı', true);

    // 6) Her slayt.
    const toplam = await eg.evaluate(() => window.cdmEgitmen.slaytSayisi());
    for (let no = 0; no < toplam; no++) {
      await eg.evaluate((n) => window.cdmEgitmen.git(n), no);
      await ta.waitForSelector(`.slayt[data-no="${no}"]`, { timeout: 10000 });
      await Promise.all(katilimcilar.map((k) => k.waitForFunction((n) => document.querySelector('#slayt-no').textContent.startsWith(`${n + 1} /`), no, { timeout: 10000 })));
      const tur = (await ta.getAttribute('.slayt', 'class')).replace('slayt tur-', '');
      const kayit = { no: no + 1, tur, baslik: (await ta.textContent('.slayt h1').catch(() => '')).trim().slice(0, 70) };

      if (tur === 'etkinlik') kayit.etkinlik = await etkinligiOyna(eg, ta, katilimcilar);
      await bekle(350);
      await eg.evaluate(() => { document.querySelector('#kart-alani').scrollTop = 0; });
      await k0.evaluate(() => window.scrollTo(0, 0));
      // "Yanıtınız gönderildi" balonu 2,2 sn görünür; ekran görüntüsü ondan sonra alınır.
      await k0.waitForFunction(() => !document.querySelector('#bildirim.gorunur'), null, { timeout: 5000 });

      const ad = String(no + 1).padStart(2, '0');
      await ta.screenshot({ path: join(CIKTI, 'tahta', `${ad}.png`) });
      await eg.screenshot({ path: join(CIKTI, 'egitmen', `${ad}.png`) });
      await k0.screenshot({ path: join(CIKTI, 'katilimci', `${ad}.png`), fullPage: true });

      kayit.tahta = await ta.evaluate(() => window.cdmTahta.tasmalar());
      kayit.egitmen = await eg.evaluate(() => window.cdmEgitmen.olcum());
      kayit.katilimci = await k0.evaluate(() => window.cdmKatilimci.olcum());
      sonuc.slaytlar.push(kayit);
      console.log(`${ad} ${tur.padEnd(9)} tahta:${kayit.tahta.length ? 'TAŞMA' : 'ok'} eğitmen:${kayit.egitmen.kaydirmaGerekli ? `+${kayit.egitmen.fazlaYukseklik}px` : 'ok'} katılımcı:${kayit.katilimci.yatayTasma ? 'YATAY TAŞMA' : 'ok'}`);
    }

    // 7) Katılımcı sekmeleri, dosya indirme, dersi bitirme.
    await k0.evaluate(() => window.cdmKatilimci.sekme('istemler'));
    await k0.waitForFunction(() => !document.querySelector('#bildirim.gorunur'), null, { timeout: 5000 });
    await k0.screenshot({ path: join(CIKTI, 'katilimci', 'sekme-istemler.png'), fullPage: true });
    await k0.evaluate(() => window.cdmKatilimci.sekme('dosyalar'));
    await k0.screenshot({ path: join(CIKTI, 'katilimci', 'sekme-dosyalar.png'), fullPage: true });
    const indirme = await k0.evaluate(async () => {
      const a = document.querySelector('.dosya-kartlari a[download]');
      const yanit = await fetch(a.href);
      return { durum: yanit.status, ilkSatir: (await yanit.text()).split('\n')[0] };
    });
    kontrol('Dosya indirme bağlantısı çalışıyor', indirme.durum === 200, indirme.ilkSatir);
    const kopyaDugmesi = await k0.evaluate(() => { window.cdmKatilimci.sekme('istemler'); return document.querySelectorAll('[data-kopyala-istem]').length; });
    kontrol('İstemler sekmesinde kopyalama düğmeleri var', kopyaDugmesi === 2, `${kopyaDugmesi} istem`);

    eg.once('dialog', (d) => d.accept());
    await eg.click('#menu-ac');
    await eg.click('#dersi-bitir');
    await k0.waitForSelector('#bitti-bandi:not([hidden])', { timeout: 10000 });
    kontrol('Dersi bitir: katılımcıya bildirildi', true);
    kontrol('Konsolda hata yok', konsolHatalari.length === 0, konsolHatalari.slice(0, 3).join(' | '));
    kontrol('Mesajlar MQTT aracısından geçti', araci.mesajSayisi() > 20, `${araci.mesajSayisi()} yayın`);
  } finally {
    await tarayici.close();
    araci.kapat();
    sunucu.kapat();
  }
  await raporYaz(sonuc);
  const kalan = sonuc.kontroller.filter((k) => !k.gecti).length;
  process.exit(kalan ? 1 : 0);
}

async function etkinligiOyna(eg, ta, katilimcilar) {
  await Promise.all(katilimcilar.map((k) => k.waitForSelector('.yanit-alani [data-yanit], .yanit-alani form', { timeout: 10000 })));
  const etkinlikTuru = await katilimcilar[0].evaluate(() => {
    const alan = document.querySelector('.yanit-alani');
    if (alan.querySelector('.olcek-dugmeleri')) return 'olcek';
    if (alan.querySelector('[data-tur="kelime"]')) return 'kelime';
    if (alan.querySelector('[data-tur="pano"]')) return 'pano';
    return 'secenek';
  });
  const tur = etkinlikTuru === 'secenek' ? ((await ta.$('.etiket')).textContent().then((t) => (t.includes('yoklama') || t.includes('YOKLAMA') ? 'yoklama' : 'oylama'))) : etkinlikTuru;
  const gercekTur = await tur;
  let beklenen = 0;
  for (let i = 0; i < katilimcilar.length; i++) {
    const k = katilimcilar[i];
    const deger = YANITLAR[gercekTur][i];
    if (gercekTur === 'oylama' || gercekTur === 'yoklama' || gercekTur === 'olcek') {
      await k.click(`.yanit-alani [data-yanit][data-deger="${deger}"]`);
    } else if (gercekTur === 'kelime') {
      for (let j = 0; j < deger.length; j++) await k.fill(`.yanit-alani input[name="k${j}"]`, deger[j]);
      await k.click('.yanit-alani form button');
    } else if (gercekTur === 'pano') {
      if (!deger) continue; // bu katılımcı paylaşmıyor (gönüllülük)
      await k.fill('.yanit-alani textarea', deger);
      await k.click('.yanit-alani form button');
    }
    beklenen++;
  }
  await ta.waitForFunction((n) => document.querySelector('.sayac')?.textContent === String(n), beklenen, { timeout: 10000 });
  if (gercekTur === 'oylama') await eg.click('[data-komut="sonuc"]');
  if (gercekTur === 'yoklama') await eg.click('[data-komut="dogru"]');
  await bekle(600);
  return { tur: gercekTur, yanit: beklenen };
}

async function raporYaz(sonuc) {
  const satirlar = sonuc.slaytlar.map((s) => {
    const tahta = s.tahta.length ? `**${s.tahta.length} taşma**: ${s.tahta.slice(0, 2).map((t) => `${t.tur} (${t.secici})`).join('; ')}` : 'yok';
    const eg = s.egitmen.yatayTasma ? '**yatay taşma**' : s.egitmen.kaydirmaGerekli ? `kaydırma +${s.egitmen.fazlaYukseklik}px` : 'tek ekran';
    const egOnizleme = s.egitmen.onizlemeTasmalari ? ` · önizleme ${s.egitmen.onizlemeTasmalari}` : '';
    const ka = s.katilimci.yatayTasma ? `**yatay taşma** ${s.katilimci.genisOgeler.join(', ')}` : 'yok';
    const etk = s.etkinlik ? ` (${s.etkinlik.tur}, ${s.etkinlik.yanit} yanıt)` : '';
    return `| ${s.no} | ${s.tur}${etk} | ${s.baslik.replace(/\|/g, '/')} | ${tahta} | ${eg}${egOnizleme} | ${ka} |`;
  });
  const tahtaTasma = sonuc.slaytlar.filter((s) => s.tahta.length).length;
  const egKaydirma = sonuc.slaytlar.filter((s) => s.egitmen.kaydirmaGerekli).length;
  const kaTasma = sonuc.slaytlar.filter((s) => s.katilimci.yatayTasma).length;
  const md = `# Üç görünüm testi · taşma raporu

Tarih: ${new Date().toISOString()} · ${sonuc.slaytlar.length} slayt · ${KATILIMCI_SAYISI} katılımcı · yerel MQTT aracısı

## Özet
- Tahta (1600×900): **${tahtaTasma}** slaytta taşma
- Eğitmen telefonu (390×844): **${egKaydirma}** slaytta kart kaydırma gerektiriyor (taşma değil; kart içinde kaydırılır)
- Katılımcı telefonu (390×844): **${kaTasma}** slaytta yatay taşma

## Kontroller
${sonuc.kontroller.map((k) => `- ${k.gecti ? '✅' : '❌'} ${k.ad}${k.ayrinti ? ` · ${k.ayrinti}` : ''}`).join('\n')}

## Slayt slayt
| # | Tür | Başlık | Tahta taşma | Eğitmen kartı | Katılımcı taşma |
|---|---|---|---|---|---|
${satirlar.join('\n')}
`;
  await writeFile(join(CIKTI, 'rapor.md'), md);
  await writeFile(join(CIKTI, 'rapor.json'), JSON.stringify(sonuc, null, 2));
  console.log(`\nRapor: ${join(CIKTI, 'rapor.md')}`);
}

main().catch((hata) => { console.error(hata); process.exit(1); });
