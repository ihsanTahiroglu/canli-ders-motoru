# Canlı Ders Motoru · Proje Kuralları

Bu dosya, bu depoda çalışan her ajanın (ve insanın) uyacağı kurallardır. Kararların gerekçesi `docs/kararlar.md`'de.

## Amaç
Türkçe hizmet içi eğitimler için tek ders dosyasından üç görünüm üreten, derlemesiz, statik bir motor:
- **Tahta** (`tahta.html`): 1600×900 tuval, otomatik yazı sığdırma, canlı etkinlik sonuçları.
- **Eğitmen telefonu** (`egitmen.html`): slayt geçişi, ders kilidi, AMAÇ + SÖYLEYİN/YAPIN/SORUN kartı, etkinlik denetimi.
- **Katılımcı telefonu** (`katilimci.html`): kendi gezinir, "eğitmenin slaytına git", istem kopyalama, dosya indirme, yanıt verme.

## Mimari
- Derleme yok. Saf HTML + CSS + ES modülleri. GitHub Pages'te olduğu gibi çalışır (`.nojekyll` var).
- `motor/`: motor kodu. İçerik YAZILMAZ. Her dosya tek iş yapar.
- `kurslar/<kurs>/`: içerik. `kurs.yaml` + `dersler/*.md` + `dosyalar/`. Motor koduna ders içeriği girmez.
- `kurslar/katalog.yaml`: sitede listelenen kurslar.
- Veri akışı: `ders.md` → `ders-okuyucu.js` → `deste.js` (slayt dizisi) → `slayt-cizici.js` / `egitmen-kart.js` / `katilimci-kart.js`.
- `yaml.js`, `markdown.js`, `ders-okuyucu.js`, `deste.js`, `yanit-deposu.js` DOM kullanmaz; Node betikleri de bunları içe aktarır. Bu ayrımı koru.
- Canlı bağlantı: `canli.js` (şifreli + imzalı kanal) → `tasiyici-yerel.js` (BroadcastChannel) + `tasiyici-mqtt.js` (WebSocket MQTT).
- `motor/ucuncu-taraf/`: dış kitaplıklar (yalnız `qrcode.js`, MIT). Elle düzenlenmez.

## Ders biçimi (özet; ayrıntı `docs/ders-bicimi.md`)
- YAML ön bilgi: `id, baslik, sure, akis[] (sure, ad, amac), kazanimlar[], dosyalar[], kapanis[], otomatik_kilavuz`.
- `# Aşama adı` = `akis[]`'teki aşama, AYNI sırada ve AYNI adla. `## Başlık` = slayt.
- **Etkinlik slaytında en fazla 3 kılavuz kalemi** (SÖYLE/YAP/SOR); doğrulama betiği aşanı hata sayar.
- Kılavuz satırları: `AMAÇ:`, `SÖYLE:`, `YAP:`, `SOR:` + hemen ardından `CEVAP:`, `NOT:`. Ayrıca `ETİKET:`, `KAYNAK:`, `ARAÇ:`, `GÖRSEL: yol | alt yazı`.
- Etkinlik: ```` ```etkinlik ```` bloğu (YAML): `tur: oylama | yoklama | kelime | pano | olcek`.
- İstem: ```` ```istem ```` bloğu; `[köşeli parantez]` uyarlanacak yerdir.

## Komutlar
- İçerik değişikliğinden sonra: `node scripts/dogrula.mjs` (hata = çıkış kodu 1).
- Tekrarlanan işler için beceriler: `.claude/skills/` (referans-analizi, ders-yazimi, canli-ders-motoru, tahta-tasarimi, kurs-yayini, egitim-materyali).
- Kod değişikliğinden sonra: `node scripts/satir-denetimi.mjs` ve `npm install && node testler/uc-gorunum.mjs`.
- Testler `testler/cikti/` altına ekran görüntüsü ve `rapor.md` yazar. Görsel değişiklikte görüntülere BAKILIR; otomatik ölçüm tek başına yeterli sayılmaz.
- Yerelde açmak: `python3 -m http.server 8000` → `http://localhost:8000`. `file://` ile çalışmaz (fetch ve Web Crypto).

## Kod kuralları
- Kod dosyası (js, mjs, css, html) **400 satırı geçmez**. Yaklaşınca dosyayı sorumluluğa göre böl.
- Türkçe, anlamlı adlar (`dersOku`, `sonucHtml`, `katilimciKimligi`). Tek harfli küresel değişken yok.
- Kullanıcı ya da içerik metni HTML'e her zaman `kacis()` / `satirIci()` üzerinden girer. `innerHTML`'e ham metin yazılmaz.
- Bağlantılar `guvenliBaglanti()` süzgecinden geçer (`javascript:` vb. reddedilir).
- Yeni bir bağımlılık eklemeden önce sor. Testlerin bağımlılıkları (`aedes`, `ws`) sitenin çalışması için gerekmez.

## Pedagojik ilkeler (değiştirmeden önce sor)
- Uygulamalar **bireysel**; paylaşım gönüllü. Kursiyerden ad istenmez.
- Görüş/tahmin etkinliklerinde sıra: soru → oy → **sonuç** → açıklama. Oylama/yoklama sonuçları eğitmen açana kadar gizli.
- Ezber tipi bilgi testi yok; yoklama soruları vaka/uygulama sorusudur.
- Her derste en az bir doğrulama/sınır testi (yanlış öncül, halüsinasyon, istem enjeksiyonu).
- Eğitmene yönelik yönergeler (AMAÇ, SÖYLE, YAP, SOR, CEVAP, NOT) **tahtada ve katılımcı ekranında görünmez**.
- Her slaytın bir AMAÇ'ı vardır (yazılmazsa türüne göre varsayılan).

## Doğruluk
- Sayı, tarih, mevzuat, araç özelliği: kaynak yazılır; doğrulanamayan iddia `[DOĞRULA]` ile işaretlenir ve tahtaya konmaz (yalnız `NOT:`).
- Resmî program metni elde yoksa kazanımlar "taslak" sayılır; ön bilgide `[DOĞRULA]` yorumu kalır.
- Kişisel/öğrenci verisi hiçbir dosyada yok. Eğitmen adları ve şube bilgisi depoya girmez.

## Güvenlik modeli (bozmadan önce `docs/kararlar.md` K-05..K-08'i oku)
- Eğitmen komutları ECDSA P-256 ile imzalanır; **özel anahtar yalnız eğitmen cihazının localStorage'ında**. Bağlantılara, QR'a, aracıya özel anahtar KONMAZ.
- Tüm mesajlar oda sırrından türetilen AES-GCM ile şifrelenir. Oda sırrı yalnız bağlantının `#` kısmında.
- Ders kilidi bir **kullanım kolaylığıdır, gizlilik değildir**: ders dosyaları statik sitede herkese açıktır. Gizli içerik depoya konmaz.
- Katılımcı yanıtları imzasızdır (oda bağlantısı olan herkes yanıt yazabilir); eğitmen gizleyebilir ve sıfırlayabilir.

## Git
- `main` korumalı varsayılır; iş ayrı dalda, PR ile. PR açıklamasına test raporu ve ekran görüntüleri eklenir.
- Commit mesajları Türkçe, madde madde.
- Her önemli karar `docs/kararlar.md`'ye tarih + gerekçe + alternatif ile yazılır.

## Yasaklar
- İstemci koduna şifre, özet ya da sır koymak.
- Bağlantıya ya da QR'a eğitmen özel anahtarını koymak.
- Kurum logosunu izin belgesi olmadan eklemek; logoları değiştirmek.
- Başka bir sitenin kodunu kopyalamak (referans site yalnız işlev ve mimari için incelendi).
