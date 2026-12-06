---
id: ders-02
modul: "[Kurs adı · Modül]"
baslik: "[Ders başlığı]"
alt_baslik: "[İsteğe bağlı alt başlık]"
# [DOĞRULA] Kazanımlar resmî programla eşleştirilmedi; taslaktır.
sure: 40
urun: "[Dersin sonunda katılımcının elinde olacak somut ürün]"
kazanimlar:
  - "[Kazanım 1]"
  - "[Kazanım 2]"
akis:
  - sure: "0–5"
    ad: "Açılış"
    amac: "[Bu aşama neden var?]"
  - sure: "5–30"
    ad: "Uygulama"
    amac: "[Bu aşama neden var?]"
  - sure: "30–40"
    ad: "Kapanış"
    amac: "Öğrenileni bağlamak ve anlaşılırlığı ölçmek."
dosyalar: []
kapanis:
  - "[Akılda kalacak cümle 1]"
  - "[Akılda kalacak cümle 2]"
otomatik_kilavuz:
  kapak:
    - "SÖYLE: [Açılış cümlesi]"
---

# Açılış

SÖYLE: [Aşama girişinde söylenecek cümle.]

## [Tahmin sorusu]
SÖYLE: [Oylamayı başlatan cümle.]
YAP: Oyların çoğu gelince SONUCU GÖSTER'e basın.

```etkinlik
tur: oylama
etiket: TAHMİN
secenekler:
  - "[Seçenek A]"
  - "[Seçenek B]"
  - "Emin değilim"
```

# Uygulama

## [Konu slaytı başlığı]
- [Madde 1]
- [Madde 2]
KAYNAK: [Yazar (yıl).]
AMAÇ: [Bu slayt neden var?]
SÖYLE: [Birebir cümle.]
SOR: [Soru?]
CEVAP: [Beklenen cevap ve eğitmenin yapacağı.]

## İstem: [sınır testi]
ARAÇ: [Kurumun izin verdiği bir YZ aracı]
NOT: [Beklenen model davranışı: yanlış öncülü düzeltmeli.]
SÖYLE: [İstemi tanıtan cümle.]

```istem
[Yanlış öncül içeren, [uyarlanacak] yerleri olan istem metni]
```

# Kapanış

## Bu ders ne kadar anlaşılırdı?
SÖYLE: Bir dakikanızı alacak.

```etkinlik
tur: olcek
alt: "Hiç anlaşılmadı"
ust: "Çok anlaşılırdı"
```
