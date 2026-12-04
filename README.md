# Canlı Ders Motoru

Tek bir Markdown ders dosyasından üç görünüm: **tahta** (1600×900), **eğitmen telefonu** (AMAÇ + SÖYLEYİN/YAPIN/SORUN kartı) ve **katılımcı telefonu** (istem kopyalama, dosya indirme, etkinliklere yanıt). Derlemesiz, statik; GitHub Pages'te çalışır.

Resmî bir kurum yayını değildir.

## Yerelde deneme
```bash
python3 -m http.server 8000
```
`http://localhost:8000` → bir dersi **Eğitmen olarak başlat** (aynı bilgisayarda denemek için "Ağ kullanma" kutusunu işaretleyin) → Menü → *Tahtayı bu cihazda aç* ve *Katılımcı bağlantısını kopyala*.

İçeriği yalnız görmek için: `http://localhost:8000/tahta.html?onizleme=marifet-m15/ders-01` (← → ile gezinin).

## Sınıfta kullanım
1. Telefonda ana sayfayı açıp dersi başlatın (anahtar yalnız bu telefonda saklanır).
2. Sınıf bilgisayarında `tahta.html` açın; ekrandaki 6 haneli kodu telefonda *Menü → Tahtayı eşle* bölümüne girin.
3. Katılımcılar tahtadaki QR kodu okutur. Hazır olunca telefonda **Dersi başlat**.

## Yayımlama (GitHub Pages)
Depo ayarları → Pages → dal: `main`, klasör: `/ (root)`. Derleme adımı yok.

## Yeni ders / yeni kurs
- Ders biçimi: [`docs/ders-bicimi.md`](docs/ders-bicimi.md)
- Yeni kurs: `kurslar/<kurs-id>/kurs.yaml` + `dersler/` + `kurslar/katalog.yaml`'a bir satır.
- Denetim: `node scripts/dogrula.mjs`

## Test
```bash
npm install
```
```bash
node testler/uc-gorunum.mjs
```
1 eğitmen + 1 tahta + 6 katılımcıyı ayrı tarayıcı bağlamlarında, yerel bir MQTT aracısı üzerinden çalıştırır; `testler/cikti/` altına her slaytın üç görünümünü ve `rapor.md` taşma raporunu yazar.

## Güvenlik ve gizlilik özeti
- Eğitmen komutları imzalıdır (ECDSA P-256); özel anahtar yalnız eğitmen cihazında.
- Mesajlar şifrelidir (AES-GCM); oda sırrı bağlantının `#` kısmında, sunucuya gitmez.
- Katılımcıdan ad alınmaz. Ders kilidi bir kullanım kolaylığıdır: ders dosyaları statik sitede herkese açıktır.
- Ayrıntı ve sınırlar: [`docs/kararlar.md`](docs/kararlar.md)

## Lisanslar
`motor/ucuncu-taraf/qrcode.js`: QR Code Generator, Kazuhiko Arase, MIT.
