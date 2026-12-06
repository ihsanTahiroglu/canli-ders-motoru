---
name: tahta-tasarimi
description: Tahta (1600×900), eğitmen telefonu ve katılımcı telefonu görünümlerinin görsel tasarımı; yazı sığdırma, taşma denetimi, tema renkleri, ekran görüntüsü incelemesi. "Tasarım / görünüm / taşıyor / sığmıyor / küçük görünüyor / renk / ekran görüntüsü" denince kullan.
---

# Tahta ve telefon tasarımı

## Ölçüler ve ilkeler
- **Tahta:** sabit 1600×900 tuval, ekrana ölçeklenir. Taban yazı 33 px; arka sıradan okunmayan yazı yok. Bir slaytta tek fikir.
- **Eğitmen telefonu (390×844):** AMAÇ + kalemler + denetim düğmeleri **kaydırmadan** görünmeli. Etkinlik slaytında önizleme küçülür (`.onizleme.kucuk`, K-16) ve kılavuz ≤ 3 kalem (K-17).
- **Katılımcı telefonu:** tablolar satır kartı olarak çizilir (K-14); büyük dokunma hedefleri; kopyala/indir düğmeleri görünür yerde.
- Renk yalnız `kurs.yaml` → `tema: ana, vurgu, ikincil`. Sistem yazı tipleri (K-13). Logo/kurum adı izin belgesi olmadan yok.
- Eğitmen yönergeleri tahtada ve katılımcıda **asla** görünmez.

## Sığdırma (motor/sigdir.js)
- `data-sigdir` taşıyan kutu, ikili aramayla yazı boyutu küçültülerek sığdırılır. Alt sınıra inen yazı "sığmayan-yazı" sayılır → içerik çok uzun, **slaytı böl**; CSS ile küçültme çözüm değildir.
- `tasmalariBul` dört tür taşma raporlar: `sigmayan-yazi`, `kesilen` (ata öğe kırpıyor), `kutu-disi`, `alt-bilgiye-tasma`. Diakritik (Ş, Ğ, İ) mürekkebi için %15 tolerans var; başlık satır yüksekliği 1.1.
- `.govde` esnek sütundur, `.metin` `flex: 1` alır; yeni bir yerleşim yazarken bu zinciri koru, yoksa tablo sessizce kırpılır.

## İnceleme yöntemi (zorunlu)
1. `node testler/uc-gorunum.mjs` → `testler/cikti/rapor.md`'de taşma sayısı.
2. **Görüntülere bak.** Otomatik ölçüm bir tablonun kırpılmasını kaçırdı (bkz. kararlar K-12). Her slayt türünden en az bir tahta, bir eğitmen, bir katılımcı görüntüsü açılır.
3. Bakarken sor: arka sıradan okunur mu? Kelime ortadan bölünmüş mü? Bildirim (toast) bir şeyi örtüyor mu? Eğitmen kartı kaydırma istiyor mu? Boş alan dengesiz mi?
4. Toplu bakış için görüntüleri tek bir temas sayfasında birleştir (ör. Playwright ile ızgara HTML'i → tek PNG, deviceScaleFactor 1 kendi bakışın için; kullanıcıya gösterilecekse 2).
5. Düzeltme sonrası aynı ölçümü tekrar al; önce/sonra sayıları (px, taşma adedi) raporla.

## Sık sorunlar → çözüm
| Belirti | Neden | Çözüm |
|---|---|---|
| Tahtada yazı küçük | slaytta çok içerik | içeriği böl (ders-yazimi) |
| Tablo alttan kesik | flex zinciri kopuk | `.govde`/`.metin` yapısı |
| Telefonda kelime bölünüyor | dar tablo hücresi | satır kartı (K-14) |
| Eğitmen kartı kayıyor | çok kalem / büyük önizleme | ≤3 kalem, `.kucuk` önizleme |
| Toast kalıcı görünüyor | görüntü erken alındı | `#bildirim.gorunur` kaybolmasını bekle |
