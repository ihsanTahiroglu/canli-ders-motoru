---
name: canli-ders-motoru
description: Canlı Ders Motoru'nun kodunu çalıştırmak, test etmek, hata ayıklamak ve genişletmek (yeni etkinlik türü, yeni slayt türü, yeni taşıyıcı, görünüm değişikliği). Motor/ klasörüne dokunulacaksa, "çalıştır / test et / bozuldu / özellik ekle" denince kullan.
---

# Canlı Ders Motoru: çalıştırma ve geliştirme

Önce `CLAUDE.md` ve `docs/kararlar.md` (K-01…). Güvenlik modelini değiştirecek iş için K-05…K-08 okunmadan kod yazılmaz.

## Çalıştırma
```bash
python3 -m http.server 8000          # http://localhost:8000  (file:// ÇALIŞMAZ: fetch + Web Crypto)
node scripts/dogrula.mjs             # içerik
node scripts/satir-denetimi.mjs      # her kod dosyası ≤ 400 satır
npm install && node testler/uc-gorunum.mjs   # uçtan uca: 1 eğitmen + 1 tahta + 6 katılımcı, yerel aedes aracısı
```
Test çıktısı: `testler/cikti/{tahta,egitmen,katilimci}/*.png`, `rapor.md`, `rapor.json`. Bulut oturumunda Playwright hazırdır; `playwright install` ÇALIŞTIRMA. Herkese açık MQTT aracılarına kum havuzundan erişilemeyebilir; bu durumda canlı eşleme yalnız yerel aracıyla doğrulanmış sayılır ve böyle raporlanır.

Tarayıcıda hızlı bakış: `tahta.html?onizleme=<kurs>/<ders>` (eşleme gerektirmez). Test kancaları: `window.cdmTahta`, `window.cdmEgitmen`, `window.cdmKatilimci` (`slaytSayisi`, `goster/git`, `tasmalar`, `olcum`).

## Veri akışı
`ders.md` → `ders-okuyucu.js` (`dersOku`) → `deste.js` (`desteOlustur`: kapak, katilim, gundem, kazanim, bolum, icerik/etkinlik/istem, dosyalar, kapanis) → `slayt-cizici.js` (tahta) · `egitmen-kart.js` · `katilimci-kart.js`.
DOM'suz modüller (`yaml`, `markdown`, `ders-okuyucu`, `deste`, `yanit-deposu`) Node'da da çalışır; içlerine `document`/`window` girmez.

## Canlı kanal (dokunmadan önce anla)
- Oturum: `yeniOturum` → ECDSA P-256 anahtar çifti; **özel anahtar yalnız eğitmen cihazının localStorage'ında**. Bağlantı `#` kısmında açık anahtar + oda sırrı.
- `canli.js`: her mesaj AES-GCM ile şifreli; eğitmen durumu imzalı ve artan `sira` ile (tekrar oynatma koruması). Katılımcı yanıtları imzasız.
- Taşıyıcılar: `tasiyici-yerel.js` (BroadcastChannel; saklı mesaj localStorage ile) + `tasiyici-mqtt.js` (elle yazılmış MQTT 3.1.1 / WebSocket; `VARSAYILAN_ARACILAR`, `?araci=` ile değiştirilir).
- Tahta eşleme: 6 harfli kod (`esle.js`); telefon tahtaya yalnız **herkese açık** bağlantıyı yollar.
- Yanıtlar: `yanit-deposu.js` (kişi başı son yanıt, pano kişi başı 3, `tur` sıfırlama, `gizli` listesi; `Object.create(null)`).

## Genişletme tarifleri
**Yeni etkinlik türü:** `ders-okuyucu.js` → `ETKINLIK_TURLERI` + `etkinlikDenetle` · `yanit-deposu.js` → `yanitTemizle` + `ozet` · `etkinlik-cizici.js` → `sonucHtml` + `katilimciFormuHtml` · gerekiyorsa `egitmen-kart.js` denetim düğmesi · `docs/ders-bicimi.md` tablosu · test `YANITLAR` · karar K-xx.
**Yeni slayt türü:** `deste.js` üretir → `slayt-cizici.js` çizer → `katilimci-kart.js` telefon hâli → `deste.js` varsayılan AMAÇ.
**Yeni taşıyıcı (ör. ntfy yedeği):** `tasiyici-yerel.js` ile aynı arayüz (`constructor(konu, alici)`, `yayinla(alt, veri, sakla)`, `kapat()`); şifreleme/imza `canli.js`'de kalır, taşıyıcı yalnız şifreli bayt taşır. Önce karar yaz.

## Kod kuralları (özet)
Türkçe anlamlı adlar · dosya ≤ 400 satır, yaklaşınca sorumluluğa göre böl · içerik metni HTML'e yalnız `kacis()`/`satirIci()` ile · bağlantı `guvenliBaglanti()` ile · yeni bağımlılık için kullanıcıya sor · `motor/ucuncu-taraf/` elle düzenlenmez.

## Bitirme ölçütü
1. `dogrula`, `satir-denetimi`, `uc-gorunum` üçü de temiz (rapordaki tüm denetimler GEÇTİ, konsol hatası 0).
2. Değişen görünümlerin ekran görüntüleri açılıp **bakıldı**.
3. Karar gerektiren değişiklik `docs/kararlar.md`'de.
4. Ayrı dal + Türkçe madde madde commit + PR (açıklamada test raporu).
