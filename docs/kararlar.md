# Karar günlüğü

Biçim: **K-NN · tarih · karar** → gerekçe → değerlendirilen alternatif → bedeli. En yeni en altta.

---

### K-01 · 2026-12-04 · Derlemesiz statik site, ES modülleri
- **Gerekçe:** GitHub Pages'e araç kurmadan yayımlanabilmeli; "çalışıyor mu?" anında denenebilmeli. ES modülleri tüm güncel tarayıcılarda derlemesiz çalışıyor.
- **Alternatif:** Vite/React. Reddedildi: içerik yazan öğretmen için derleme adımı engel.
- **Bedel:** `file://` ile açılmaz (fetch + Web Crypto); yerelde küçük bir sunucu gerekir.

### K-02 · 2026-12-04 · İçerik Markdown + YAML; ayrıştırıcılar elde yazıldı
- **Gerekçe:** Referans sitede içerik JS nesnelerindeydi; bir tırnak hatası tüm siteyi düşürüyordu. Markdown öğretmenin düzenleyebileceği bir biçim. Hata satır numarasıyla raporlanıyor.
- **Alternatif:** js-yaml + marked. Reddedildi: ~150 KB dış kod; ihtiyaç duyulan alt küme küçük. YAML desteği bilerek kısıtlı (çapa, etiket yok) ve belgelendi.
- **Bedel:** YAML'ın tamamı desteklenmiyor; listede `anahtar: değer` gibi görünen metin tırnak içine alınmalı.

### K-03 · 2026-12-04 · Aşama bağlama sırayla ve adla
- **Gerekçe:** Konuşma metni, slaytlar ve etkinlikler `# Aşama` başlığı altına yazılır; başlık `akis[]` ile aynı sırada ve adda olmazsa okuyucu HATA verir. Referanstaki "kelime kökü benzerliğiyle konuşma dağıtma" yerine konuşma, ait olduğu slaytın hemen altına yazılır: tahmin yok.
- **Alternatif:** `a: 2` gibi sayısal bağlama. Reddedildi: sayı kaydığında sessizce yanlış yere düşer.

### K-04 · 2026-12-04 · Tek deste, üç görünüm
- **Gerekçe:** `deste.js` aynı slayt dizisini üretir; slayt numarası her cihazda aynıdır. Kılavuz alanları yalnız eğitmen kartında çizilir; tahta/katılımcı çiziciler bu alanlara hiç dokunmaz.

### K-05 · 2026-12-04 · Ortak şifre yerine oturum başına anahtar çifti (ECDSA P-256)
- **Gerekçe:** Referansta tüm eğitmenler tek şifre kullanıyordu ve özet istemci kodundaydı. Burada her ders oturumunda eğitmen cihazı yeni bir anahtar çifti üretir; özel anahtar localStorage'da kalır, açık anahtar bağlantıya girer. Tahta ve katılımcılar imzayı doğrular, taklit edemez. Şifre yok, sızacak ortak sır yok.
- **Bedel:** Oturumu başka cihazdan yönetmek için o cihazda yeni oturum açmak gerekir. Tarayıcı verisi silinirse oturum yönetilemez (yeni oturum açılır).
- **Test:** Sahte anahtarla imzalanmış komut tahta ve katılımcılarca reddediliyor (`testler/uc-gorunum.mjs`).

### K-06 · 2026-12-04 · Mesajlar AES-GCM ile şifreli; sır yalnız `#` kısmında
- **Gerekçe:** Herkese açık MQTT aracıları herkesin okuyabildiği bir ortamdır. Oda sırrından konu adı ve AES anahtarı türetilir; aracı yalnız şifreli veri görür. `#` kısmı HTTP isteğiyle sunucuya gitmez.
- **Sınır:** QR'ı ya da bağlantıyı gören herkes odaya katılımcı olarak girebilir (tasarım gereği).

### K-07 · 2026-12-04 · Taşıyıcı: BroadcastChannel + MQTT/WebSocket; aracı listesi değiştirilebilir
- **Gerekçe:** Sunucusuz statik sitede cihazlar arası tek ücretsiz yol bir aracı. Varsayılan sırayla EMQX, HiveMQ, Mosquitto genel aracıları (WSS, 8084/8884/8081). `?araci=wss://…` ile kendi aracınız kullanılabilir. Aynı bilgisayardaki sekmeler ağsız eşlenir.
- **Alternatif:** Cloudflare Worker + Durable Object (yol haritası önerisi). Ertelendi: hesap ve yayımlama gerektirir; motor taşıyıcıdan bağımsız yazıldı, eklemek tek dosya.
- **Risk:** Genel aracıların hizmet garantisi yok; okul ağı 8084/8884/8081 portlarını engelleyebilir. Bu ortamdan genel aracılara erişilemediği için o yol **canlı olarak denenmedi**; MQTT istemcisi yerel aedes aracısıyla uçtan uca test edildi.

### K-08 · 2026-12-04 · Ders kilidi = kolaylık, gizlilik değil
- **Gerekçe:** Katılımcı sayfası imzalı "basladi" durumu gelene kadar ders dosyasını İNDİRMEZ ve göstermez (test ediliyor). Ama dosyalar statik sitede herkese açık; adresi bilen indirebilir. Gizli içerik (sınav cevabı vb.) depoya konmaz.

### K-09 · 2026-12-04 · Oylama ve yoklama sonuçları varsayılan gizli
- **Gerekçe:** Pedagojik ilke "soru → oy → sonuç → açıklama". Canlı çubuklar sonraki oyları etkiler. Kelime bulutu, pano ve ölçek canlı gösterilir. Eğitmen önizlemesinde sonuçlar her zaman görünür.

### K-10 · 2026-12-04 · Yanıtlar imzasız; birleşik kopya saklı mesajla paylaşılır
- **Gerekçe:** Katılımcının anahtarı yok. Her cihaz yanıtları kendi deposunda toplar (kişi başı son yanıt geçerli; pano kişi başı 3 kayıt); tahta ve eğitmen birleşik kopyayı ara ara saklı yayımlar, böylece sonradan açılan tahta sonuçları kaybetmez. "Sıfırla" tur sayacını artırır; eski tur yanıtları özete girmez. Uzunluk ve tür süzgeçleri `yanit-deposu.js`'te.
- **Risk:** Bağlantıyı bilen biri sahte yanıt basabilir. Eğitmen pano kaydını gizleyebilir; kelime için tek tek gizleme yok (sıfırlama var).

### K-11 · 2026-12-04 · Tahta eşleme kodu
- **Gerekçe:** Uzun oturum bağlantısını sınıf bilgisayarına yazmak zor. Tahta 6 karakterlik kod gösterir (32 harfli alfabe, ~10⁹ olasılık); eğitmen telefona girer, telefon yalnız AÇIK bağlantıyı (oda sırrı + açık anahtar) şifreli gönderir. Kod tahmin edilse bile ele geçen şey katılımcı düzeyinde erişimdir, yönetim değil.

### K-12 · 2026-12-04 · Otomatik sığdırma + kırpılma ölçümü
- **Gerekçe:** `data-sigdir="N"` öğelerinde yazı en az N px'e kadar ikili aramayla küçülür. Türkçe büyük harf işaretleri için %15 mürekkep payı. Test ölçümü ayrıca "üst öğe tarafından kırpılan" öğeleri arar: ilk turda tablonun son satırının kesildiği bu yolla değil, ekran görüntüsüne bakılarak bulundu; ölçüm bundan sonra genişletildi.

### K-13 · 2026-12-04 · Logo ve kurum adı yok; sistem yazı tipleri
- **Gerekçe:** İzin belgesi olmadan kurum logosu eklenmez. Google Fonts yerine sistem yazı tipleri: okul ağında dış istek ve gizlilik sorunu yok. Renkler `kurs.yaml → tema` ile değişir (MARİFET şablon renkleri varsayılan).

### K-14 · 2026-12-04 · Telefonda tablo yerine satır kartları
- **Gerekçe:** 390 px genişlikte 3 sütunlu tablo sözcükleri ortasından kırıyordu. Katılımcı kartında tablolar "satır başlığı + etiketli hücreler" olarak çizilir. Tahta tablo olarak kalır.

### K-15 · 2026-12-04 · Örnek ders içeriği taslaktır
- **Gerekçe:** MARİFET Modül 15 resmî program metni elimde değildi. Kazanımlar, süre (40 dk) ve aşamalar taslak; ön bilgide `[DOĞRULA]` yorumu var. Kaynak: Knowles, Holton ve Swanson (2015), The Adult Learner, 8. baskı. "Andragoji" teriminin ilk kullanımı (Kapp, 1833) ve varsayımların ekleniş yılları yalnız eğitmen notunda ve `[DOĞRULA]` işaretli.

### K-16 · 2026-12-04 · Etkinlik slaytında eğitmen önizlemesi küçülür
- **Gerekçe:** İlk test turunda 5 slaytta eğitmen kartı kaydırma gerektiriyordu (4'ü etkinlik). Etkinlik slaytında önizleme 300 px'ten 150 px'e iner; sonuçlar zaten tahtada ve denetim panelindeki yanıt sayısında görünür. Kullanıcı onayıyla seçildi.
- **Alternatif:** Denetim düğmelerini kılavuzun üstüne almak. Reddedildi: eğitmen önce ne söyleyeceğini görmeli.
- **Sonuç:** Toplam fazla yükseklik 693 px → 492 px. 5 slayt hâlâ kaydırma istiyor (51–195 px); kalan neden kılavuz metninin uzunluğu. Tam çözüm içerik tarafında: etkinlik slaytlarında en fazla 3 kılavuz kalemi ya da “kısa kılavuz” modu.

### K-17 · 2026-12-06 · İçerik kuralı: etkinlik slaytında en fazla 3 kılavuz kalemi
- **Gerekçe:** K-16 sonrası kalan kaydırmanın nedeni kılavuz uzunluğuydu. Kural `scripts/dogrula.mjs`'te hata olarak denetlenir. Örnek dersteki 4 kalemli üç slayt birleştirilerek kısaltıldı. Pano moderasyon listesi varsayılan kapalı (bir dokunuşla açılır). Kullanıcı seçimi.
- **Bedel:** Uzun yönergeler tek kaleme sıkışabilir; ayrıntı NOT'a taşınmalı.
- **Sonuç:** Kaydırma gereken slayt 5 → 2 (6. slayt +15 px, 12. içerik slaytı +54 px; kural yalnız etkinlik slaytlarına uygulanıyor).
