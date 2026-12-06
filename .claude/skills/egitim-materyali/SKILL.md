---
name: egitim-materyali
description: Derste kullanılacak yan materyaller üretmek - tek sayfalık etkileşimli simülasyon, Teachable Machine/ML ders sayfası, Colab defteri, Python+kamera (OpenCV/MediaPipe) projesi, Apps Script + Gemini ajanı, Google Form sınav üretici, YZ becerisi (SKILL.md), ajan örnek klasörü, yazdırılabilir kart/kanvas, formüllü Excel şablonu, sentetik veri seti. "Materyal / etkinlik sayfası / simülasyon / defter / ajan örneği / sınav / kart / şablon hazırla" denince kullan.
---

# Eğitim materyali üretimi

Materyaller `kurslar/<kurs>/dosyalar/` altına girer ve ders dosyasının `dosyalar:` listesinden katılımcıya sunulur. Motor koduna girmez. Hepsi herkese açıktır: kişisel veri, gerçek okul/kişi adı, sınav cevabı yok; örnekler **kurgusal** olduğunu açıkça söyler.

## Ortak kurallar
- Her materyalin başında: amaç (hangi ders, hangi aşama), kullanım adımları (en çok 5), "kurgusaldır" notu, B planı.
- Kod yazmayan öğretmen hedef kitledir: "hücreleri sırayla çalıştırın", "yapıştırın → Çalıştır" düzeyinde yönerge.
- Dış servis (Gemini API, Teachable Machine, Colab) adı, ücretsiz plan koşulu, model adı → `[DOĞRULA]`; sık değişir.
- Tek dosyalık HTML materyal de 400 satır kuralına ve `kacis()` disiplinine uyar; CDN kullanılıyorsa sürüm sabitlenir.
- Bitince gerçekten çalıştır: HTML → Playwright ekran görüntüsü; `.py`/`.ipynb` → sözdizimi + mümkünse çalıştırma; `.gs` → en azından `node --check` benzeri sözdizimi denetimi. Çalıştırılamayan kısım raporda "denenmedi" diye yazılır.

## Türlere göre tarif
| Tür | Biçim | Öğretim deseni | Dikkat |
|---|---|---|---|
| **Etkileşimli simülasyon** (ör. sinir ağı "hata yaparak öğrenme", akıllı yaya geçidi) | tek `index.html`, saf JS, ağsız | tahmin et → çalıştır → gözle → açıkla; adım adım düğme, hız ayarı | animasyon tahtada 1600×900'de okunmalı; telefonda da açılmalı |
| **ML ders sayfası** (Teachable Machine modeli) | `index.html` + sürümü sabit tfjs/TM CDN | model URL'sini yapıştır → kamerayla dene | kamera https ister; model bağlantısı herkese açık olur, öğrenci yüzü kullanılmaz |
| **Colab defteri** | `.ipynb`, 10–20 hücre | Markdown açıklama → kısa kod → "ne gördünüz?" sorusu | ilk hücre "Nasıl çalıştırılır"; ağır eğitim yok, hazır veri seti (MNIST vb.) |
| **Python + kamera projesi** | `.py` dosyaları + kılavuz `index.html` + zip | her dosya tek proje (sanal piyano, el takibi…); `platform` ile işletim sistemi farkı | bağımlılıklar (`opencv-python`, `mediapipe`, `pygame`) sürümleriyle; kamera yoksa hata mesajı Türkçe |
| **Apps Script + Gemini ajanı** | tek `.gs` | Görev → **kişisel veri filtresi** → model (JSON çıktı) → kural tabanlı doğrulama → **insan onayı** (onay kutusu) → çıktı → günlük | API anahtarı Script Properties'te, kodda asla; onaysız eylem yok |
| **Sınav → Google Form** | veri dosyasından üretilen `.gs` | `formOlustur()` tek fonksiyon; günlükte bağlantılar | üretici betik (`node scripts/...`) kaynağı değişince yeniden üretir; site herkese açık, gerçek sınavda sorular değiştirilir |
| **YZ becerisi** | `SKILL.md` (ad + açıklama ön bilgisi) | ANLA → PLANLA (onay) → UYGULA (adım adım onay) → DOĞRULA (kontrol listesi) → TESLİM ("taslaktır" notu) | `[Okul Adı]` gibi uyarlanacak yerler köşeli parantezde |
| **Ajan örnek klasörü** (Antigravity, Claude Code, Codex) | klasör + `OKUBENI.md` + zip | girdi dosyaları (toplantı notları) → ajan çıktısı (`ozet.md`, `gorevler.csv`) | ayrı bir `test-dosyalari/` içinde **istem enjeksiyonu** örneği; hangi derste kullanılmayacağı yazılır |
| **Yazdırılabilir kart/kanvas** | tek HTML, `@media print`, A4 | kesilecek kart, doldurulacak kanvas | yazdırma önizlemesinde sayfa taşması kontrolü |
| **Excel şablonu** | `.xlsx` formüllü | proje takvimi, bütçe, risk tablosu | formüller korumalı sayfada; `xlsx` becerisiyle üret, formülleri yeniden hesaplayıp doğrula |
| **Sentetik veri seti** | küçük `.csv` (ör. hava → piknik) | karar ağacı / Orange / Colab | Türkçe karakterli başlık yok (`sicaklik`), 10–30 satır, "sentetik" notu |

## Ders dosyasına bağlama
```yaml
dosyalar:
  - ad: "Hata yaparak öğrenme simülasyonu"
    yol: "dosyalar/sinir-agi/index.html"
    aciklama: "Tarayıcıda açılır; kurulum gerekmez"
```
İlgili slayta `SÖYLE:`/`YAP:` ile ne zaman açılacağını yaz; `node scripts/dogrula.mjs` dosyanın varlığını denetler.
