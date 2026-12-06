---
name: kurs-yayini
description: Yeni bir kurs klasörü açmak (kurs.yaml, katalog, dosyalar), siteyi GitHub Pages'te yayımlamak, sınıfta kullanıma hazırlamak (eğitmen/tahta/katılımcı bağlantıları, QR, prova). "Yeni kurs / yayınla / Pages / sınıfta nasıl kullanılır / prova" denince kullan.
---

# Kurs açma ve yayın

## Yeni kurs
1. `kurslar/<kurs-id>/kurs.yaml`:
```yaml
id: <kurs-id>                # küçük harf, rakam, tire
ad: "<Kurs adı>"
kisa_ad: "<Kısa ad>"
kurum: ""                    # izin belgesi yoksa boş
tema: { ana: "#0E2551", vurgu: "#0E8FA2", ikincil: "#E8A33D" }
dersler:
  - id: ders-01
    dosya: dersler/ders-01.md
    baslik: "<Başlık>"
```
   (yaml.js YAML'ın bir alt kümesidir; anchor ya da çok satırlı `|` gibi ileri özellikler kullanma.)
2. `kurslar/katalog.yaml` → `kurslar:` altına `- id: <kurs-id>` + `klasor: <kurs-id>`.
3. Dersler: `ders-yazimi` becerisi. İndirilebilir dosyalar `kurslar/<kurs>/dosyalar/` altında; kişisel veri yok, veri setleri sentetik.
4. `node scripts/dogrula.mjs` temiz → test → ekran görüntülerine bak.

## GitHub Pages
- Depo herkese açık olmalı (ücretsiz plan). **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.** Adres: `https://<kullanıcı>.github.io/<depo>/`.
- Bulut oturumu Pages ayarını API ile açamaz; adımları kullanıcıya ver.
- Derleme yok; `.nojekyll` kalmalı. Yayından sonra ilk iş: gerçek telefon + gerçek ağ ile canlı eşleme denemesi (herkese açık MQTT aracıları okul ağında engelli olabilir → `?araci=wss://…` ile kurum aracısı).

## Sınıfta akış (eğitmene anlatılacak)
1. Eğitmen bilgisayarda/telefonda siteyi açar → kurs → **Eğitmen olarak başlat**. Anahtar bu cihazda oluşur; cihaz değiştirmek yeni oturum demektir.
2. **Tahta:** tahtada `tahta.html` açılır, 6 harfli kod görünür → eğitmen telefonda menüden kodu girer. Tahta yalnız izler.
3. **Katılımcı:** kapaktan sonraki katılım slaytındaki QR. Katılımcı ekranı kilitli bekler.
4. Herkes bağlanınca **Dersi başlat** → kilit açılır. Etkinlik slaytına gelince etkinlik kendiliğinden açılır; sonucu eğitmen gösterir.
5. Bitişte **Dersi bitir**.

## Prova kontrol listesi (dersten bir gün önce)
- [ ] Okul ağında 1 tahta + 2 telefonla eşleme çalıştı mı?
- [ ] Katılımcı kilidi açıldı mı, dosya indi mi, istem kopyalandı mı?
- [ ] `[DOĞRULA]` işaretleri kapatıldı mı (`dogrula` sayısı)?
- [ ] Ağ yoksa B planı: tahta önizleme modu (`?onizleme=`) + sözlü etkinlik.
- [ ] Ders dosyaları herkese açık: gizli içerik, sınav cevabı, kişi adı yok.
