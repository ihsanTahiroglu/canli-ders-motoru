---
name: ders-yazimi
description: Canlı Ders Motoru için yeni bir ders dosyası (.md, YAML ön bilgi + Markdown gövde) yazmak ya da var olanı düzeltmek; akış aşamaları, SÖYLE/YAP/SOR kılavuzu, konu slaytları, etkinlikler ve istemler. "Ders yaz / ders ekle / modülün x. dersi / içeriği düzelt" denince kullan.
---

# Ders yazımı

Biçimin tam tanımı: `docs/ders-bicimi.md`. Çalışan örnek: `kurslar/marifet-m15/dersler/ders-01.md`. Boş şablon: bu klasördeki `sablon.md`.

## Sıra (atlamadan)
1. **Kaynağı topla.** Resmî program metni, kazanımlar, süre. Elde yoksa kazanımlar "taslak" sayılır ve ön bilgiye `# [DOĞRULA] …` yorumu konur. Uydurma kazanım yazılmaz.
2. **Ürünü yaz** (`urun:`): dersin sonunda katılımcının elinde olacak somut şey. Ürünü olmayan ders yazılmaz.
3. **Akışı kur** (`akis:`): 4–6 aşama, dakika aralıkları toplamı `sure` ile tutar. Her aşamanın `amac`ı tek cümle.
4. **Gövdeyi yaz:** her `# Aşama` başlığı `akis[]`'teki adla **birebir aynı ve aynı sırada**.
5. **Doğrula:** `node scripts/dogrula.mjs` → hata 0 olmalı; UYARI'ları oku.
6. **Görsel kontrol:** `npm install && node testler/uc-gorunum.mjs`, sonra `testler/cikti/` ekran görüntülerine BAK (bkz. `tahta-tasarimi` becerisi). Otomatik ölçüm tek başına yetmez.
7. `kurs.yaml`'daki `dersler:` listesine ekle.

## Slayt başına
- Tahtaya giden: başlık, maddeler (en çok 5), tablo (en çok 4 sütun × 5 satır), `> **Kutu** metin`, `KAYNAK:`, `GÖRSEL:`.
- Yalnız eğitmene giden: `AMAÇ:` `SÖYLE:` `YAP:` `SOR:` + hemen ardından `CEVAP:`, `NOT:`.
- `SÖYLE:` = eğitmenin **birebir söyleyeceği cümle** (tırnaksız, konuşma dili, 1–2 cümle). "Varsayımları anlatın" gibi talimat SÖYLE değil YAP'tır.
- `SOR:` sonrası `CEVAP:` beklenen yanıtı ve eğitmenin ne yapacağını söyler.
- **Etkinlik slaytında en fazla 3 kılavuz kalemi** (K-17). Fazlası telefonda kaydırma demek; doğrulayıcı hata verir.

## Etkinlik seçimi
| İhtiyaç | Tür | Kural |
|---|---|---|
| Önce görüş / tahmin | `oylama` | sonuç gizli başlar; soru → oy → sonuç → açıklama |
| Anladı mı? | `yoklama` | **vaka/uygulama** sorusu; ezber sorusu yok; `dogru:` 1'den başlar |
| Ön bilgi, çağrışım | `kelime` | `en_fazla: 1–3` |
| Paylaşım | `pano` | `ipucu:` ile örnek ver; bireysel, gönüllü |
| Anlaşılırlık | `olcek` | ders sonunda; `alt/ust` uçları |
Bir derste 3–5 etkinlik yeter. Her etkinlik bir öğrenme amacına bağlı olmalı; süs etkinliği yok.

## Pedagojik zorunluluklar (değiştirmeden önce kullanıcıya sor)
- Uygulamalar **bireysel**; ad istenmez; paylaşım gönüllü.
- Her derste en az bir **doğrulama/sınır testi** istemi: yanlış öncül ("9 ilke" gibi), uydurma kaynak isteme, istem enjeksiyonu. `NOT:` ile beklenen model davranışını yaz.
- İstemlerde `[köşeli parantez]` uyarlanacak yerdir.

## Doğruluk
- Sayı, tarih, mevzuat, araç özelliği → `KAYNAK:` yaz. Emin değilsen **tahtaya koyma**; `NOT: … [DOĞRULA]`.
- Araç adları, ücretsiz plan koşulları sık değişir: `[DOĞRULA]` ile işaretle.
- Kişi adı, okul adı, öğrenci verisi yok. Örnek vakalar kurgusal ve öyle belirtilir.

## Sık hatalar
- Listede iki nokta içeren metin tırnaksız → YAML bozulur: `- "SÖYLE: …"`.
- `# Aşama` adı `akis[]`'tekinden bir harf farklı → doğrulayıcı hatası.
- Etkinlik `id`'si elle yazıldıysa `[a-z0-9-]` dışında karakter → reddedilir.
- Tek slayta tablo + 5 madde + kutu → tahtada yazı küçülür; ikiye böl.
