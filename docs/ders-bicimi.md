# Ders dosyası biçimi

Her ders bir `.md` dosyasıdır: üstte YAML ön bilgi, altta Markdown gövde. Örnek: `kurslar/marifet-m15/dersler/ders-01.md`.
Yazdıktan sonra `node scripts/dogrula.mjs` çalıştırın; hata satır numarasıyla gösterilir.

## Ön bilgi

```yaml
---
id: ders-01                      # küçük harf, rakam, tire; kurs.yaml'daki id ile aynı
modul: "MARİFET Modül 15 · Yetişkin Eğitimi"   # kapakta üst etiket
baslik: "Yetişkin Nasıl Öğrenir?"
alt_baslik: "…"                  # isteğe bağlı
sure: 40                         # dakika; eğitmen sayacı bunu hedef alır
urun: "…"                        # dersin sonunda elde olacak somut ürün
kazanimlar:
  - "…"
akis:                            # aşamalar; gövdedeki "# " başlıklarıyla AYNI sırada ve adda
  - sure: "0–5"
    ad: "Açılış: önce görüş"
    amac: "…"                    # eğitmenin aşama girişinde gördüğü AMAÇ
dosyalar:                        # katılımcının indirebileceği dosyalar (kurs klasörüne göre)
  - ad: "…"
    yol: "dosyalar/…"
    aciklama: "…"
kapanis:                         # kapanış slaytındaki maddeler
  - "…"
otomatik_kilavuz:                # kapak, katilim, gundem, kazanim, dosyalar, kapanis slaytlarının kılavuzu
  kapak:
    - "SÖYLE: …"
    - "YAP: …"
---
```

Listede iki nokta üst üste içeren metni **tırnak içine** alın (`- "SÖYLE: …"`).

## Gövde

```markdown
# Açılış: önce görüş            ← aşama (akis[0])
SÖYLE: Aşama girişinde söylenecek.

## Slayt başlığı                ← slayt
ETİKET: KNOWLES                 ← isteğe bağlı üst etiket (yoksa aşama adı)
- madde, **kalın**, *eğik*, `kod`, [bağlantı](https://…)
| Tablo | Başlık |
|---|---|
| hücre | hücre |
> **Kutu başlığı** Vurgu kutusu metni.
KAYNAK: Yazar (yıl).            ← tahtada dipnot
GÖRSEL: gorsel/x.svg | Alt yazı ← kurs klasörüne göre yol
AMAÇ: Bu slayt neden var?       ← yalnız eğitmen
SÖYLE: Birebir cümle.           ← yalnız eğitmen
YAP: Eylem.                     ← yalnız eğitmen
SOR: Soru?                      ← yalnız eğitmen
CEVAP: Beklenen cevap.          ← SOR'dan hemen sonra
NOT: Kaynak, B planı, [DOĞRULA] ← yalnız eğitmen
```

Etkinlik slaytında en fazla **3** kılavuz kalemi (SÖYLE/YAP/SOR) yazın; eğitmen kartı telefonda kaydırmadan sığsın. Kılavuz satırları yazıldıkları sırayla eğitmen kartına dizilir. Tahtada ve katılımcı ekranında **hiç görünmezler**.

## Etkinlikler

Bir slaytın içine bir `etkinlik` bloğu koyun. Soru yazılmazsa slayt başlığı soru olur.

````markdown
```etkinlik
tur: oylama            # oylama | yoklama | kelime | pano | olcek
etiket: TAHMİN         # isteğe bağlı
secenekler: ["A", "B", "C"]   # oylama/yoklama: 2–6 seçenek
dogru: 2               # yalnız yoklama: doğru seçeneğin sırası (1'den başlar)
aciklama: "…"          # sonuç/doğru yanıt açılınca tahtada görünür
en_fazla: 2            # kelime: kişi başı kelime sayısı (1–3)
ipucu: "…"             # pano: örnek paylaşım
alt: "Hiç"             # olcek: 1'in anlamı
ust: "Çok"             # olcek: 5'in anlamı
id: ozel-kimlik        # isteğe bağlı; yoksa aşama no + başlıktan üretilir
```
````

| Tür | Katılımcı | Tahta | Not |
|---|---|---|---|
| oylama | tek seçim (değiştirilebilir) | çubuklar, eğitmen açınca | önce görüş: sonuç varsayılan gizli |
| yoklama | tek seçim | çubuklar + doğru yanıt vurgusu | vaka sorusu; ezber sorusu yazmayın |
| kelime | 1–3 kelime | kelime bulutu, canlı | küçük harfe çevrilir, 24 karakter |
| pano | en fazla 3 paylaşım, 280 karakter | kartlar, canlı | eğitmen tek tek gizleyebilir |
| olcek | 1–5 | sütunlar + ortalama | ders sonu anlaşılırlık için |

Eğitmen bir etkinlik slaytına geçince etkinlik kendiliğinden açılır; telefondan kapatılabilir, sonuç gösterilebilir, sıfırlanabilir.

## İstemler

````markdown
## İstem: açılışımı değerlendir
ARAÇ: ChatGPT, Gemini ya da kurumun izin verdiği bir YZ aracı
NOT: Beklenen davranış (yalnız eğitmen görür).

```istem
Ben [branşınız] olarak çalışan bir eğitmenim…
```
````

`[köşeli parantezli]` yerler tahtada ve telefonda vurgulanır. Katılımcı "İstemi kopyala" ile alır; tüm istemler "İstemler" sekmesinde de listelenir.
