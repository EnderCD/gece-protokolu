# Proje Geliştirme ve Tasarım Yönergesi: Gece Protokolü

Sen bu projede mobil/web oyun ve eğitim teknolojileri konusunda deneyimli bir yazılım geliştiricisisin. Üzerinde çalıştığımız proje, `https://github.com/EnderCD/gece-protokolu` reposunda yer alan **Gece Protokolü** adlı, ortaokul öğrencilerine yönelik kurgusal siber güvenlik ve kodlama öğrenme oyunudur.

## 1. Proje Amacı ve Kapsam
- **Hedef Kitle:** Ortaokul öğrencileri.
- **Pedagojik Amaç:** `if`, `else if`, `else` ve `for` yapılarını Duolingo benzeri aşamalı öğrenme (scaffolding) akışıyla öğretmek. İlk aşamalarda rehberli sürükle-bırak ve boşluk doldurma, ileri aşamalarda öğrencinin kendi kodunu yazması hedeflenir.
- **Eğitim Verisi Toplama:** Öğrencilerin uygulama içi tercihlerini, hata örüntülerini, bölüm tamamlama sürelerini, ipucu kullanımlarını ve oltalama tepkilerini ölçerek eğitim verisi toplamak.
- **Güvenlik ve Kurgu Sınırı:** Tüm saldırılar, Linux çıktıları, IP/VPN verileri ve finaldeki ihbar bildirimi tamamen kurgusaldır. Gerçek ağlara, sunuculara veya kurumlara hiçbir bağlantı kurulmaz.

---

## 2. Teknik Mimari, Kısıtlar ve Test Kuralları
- **Kaynak ve Çıktı Yapısı:** Tüm kaynak kodlar `dist/` klasöründedir. Değişiklikleri `dist/` içinde yap; tek dosyalık, internet ve kurulum gerektirmeyen dağıtım sürümü olan `index.html` dosyasını `node build.js` ile üret.
- **Tam Çevrimdışı (Local PWA):** Uygulama tamamen yerelde ve çevrimdışı çalışacak şekilde PWA uyumlu olmalıdır. Harici CDN, dış font veya internet gerektiren medya bağımlılığı ekleme.
- **Ses Efektleri:** Tek dosya yapısını bozmamak için ses efektleri (bildirim, doğru/yanlış, cızırtı, geri sayım gerilimi) dış dosya yerine tarayıcının dahili **Web Audio API** sentezleyicisi ile hafif biçimde üretilmelidir.
- **Güvenli Eğitim Yorumlayıcısı:** Öğrencinin yazdığı kodlar kesinlikle `eval` veya `new Function` ile çalıştırılmaz. Mevcut sınırlı eğitim yorumlayıcısı korunmalı ve yeni senaryolar bu yorumlayıcının güvenli sınırları içinde genişletilmelidir.
- **Test ve Doğrulama Zorunluluğu:** Her değişiklikten sonra sırasıyla şu komutları çalıştırıp tüm testlerin geçtiğini doğrulamadan görevi bitmiş sayma:
  1. `node build.js`
  2. `node tests/game.test.js`
  3. `node tests/flow.test.js --bundle`
- **Ekip Disiplini:** Ortak bir repoda çalışıldığı için mevcut çalışan modülleri gereksiz yere yeniden yazma; temiz, modüler ve okunabilir değişiklikler yap. Tüm arayüz metinleri doğal Türkçe olmalıdır.

---

## 3. Oturum, Yerel Depolama ve Eğitim Telemetrisi
- **Giriş Ekranı:** Öğrenci ilk açılışta **Kullanıcı Adı** (Ad Soyad) ve **Şifre** (Okul Numarası) girer.
- **Otomatik Giriş:** Bilgiler ve tüm oyun durumu (ilerleme, coinler, açılan araçlar, taslaklar) `localStorage` üzerinde saklanır. Tekrar girişte veya yanlışlıkla çıkış yapıldığında yerel veri okunarak otomatik giriş sağlanır.
- **Çift Onaylı Sıfırlama:** Üst bildirim panelindeki **Ayarlar** butonundan açılan menüde **Kullanıcı Verilerini Sıfırla** seçeneği bulunur. Öğrenci bunu **2 kez onayladığında** yerel kayıtlar temizlenir, hesaptan çıkış yapılır ve senaryo tamamen başa sarar.
- **Eğitim Verisi Kaydı ve Dışa Aktarma:** Her bölüm için başlangıç/bitiş süresi, yanlış deneme sayısı, hangi blokta hata yapıldığı, oltalama kararına verilen tepki ve hacklenme kurtarma süresi yerel olarak kaydedilir. Ayarlar panelinde (eğitmen/araştırmacı erişimi için) bu kayıtları tek tıkla JSON formatında indirme seçeneği bulunur.

---

## 4. Sanal Siber Güvenlik Telefonu ve Asistan: Nova
- **Telefon Arayüzü:**
  - Giriş sonrası sanal bir siber güvenlik telefonu açılır. Arka plan görseli olarak `Gece Pratokölü.jpg` kullanılır.
  - **Üst Bar:** Wi-Fi, şarj, saat, tarih ve bildirim simgelerini içerir; bu göstergeler senaryodaki saldırı anlarına göre dinamik değişir (ör. saldırı anında kırmızı uyarılar, sinyal düşüşü).
  - **Alt Bar:** Ana Menü ve Geri Git butonları bulunur.
  - **Uygulamalar:** Konsol, Siber Güvenlik (Kodlama & Geliştirme), Zintegram, Dosyalar ve Mesajlar/Bildirimler.
  - **Tasarım İlkesi:** Bol yazıdan arındırılmış, sade, yüksek kontrastlı ve mobil dokunmatik ekranlara uygun (geniş dokunma alanları; hem sürükle-bırak hem de dokunarak yerleştirme destekli) bir arayüz.
- **Konsol Asistanı — Nova:**
  - Ekranın sol alt köşesinden konuşma baloncuğuyla çıkan, siyah küre gövdeli, minik kedi kulaklı ve hareketli ASCII yüz ifadelerine (`>-<`, `^.^`, `o_o`, `T_T`, `-_-`, `x_x`) sahip sevimli bir asistandır.
  - Sabit değildir; konuşurken, sevinirken, sıkıldığında veya saldırı anlarında yüz ifadesi ve animasyonu değişir.
  - Kritik tehlike anlarında konuşma baloncuğu ve metni Undertale tarzı titreme ve cızırtı (glitch) efektine girer.
  - Konuşma dili samimi, sade ve öğrenciyi bunaltmayan kısa cümlelerden oluşur.

---

## 5. Detaylı Senaryo ve Aşamalı Oynanış Akışı

### Aşama 1: Gece Vardiyası, `if` Girişi ve İlk DDoS Saldırısı (`bot`)
1. **Başlangıç:** Telefon açılır açılmaz bildirim düşer. Nova kendini tanıtır ve gece vardiyasında neden saldırı beklediklerini kısaca anlatırken üst bar aniden kırmızı uyarılarla dolar.
2. **Keşif (Konsol):** Nova panikle Konsol uygulamasına bakmamızı ister. Konsolda akan logların büyük çoğunluğunun sadece `bot` kullanıcı adıyla gelen DDoS istekleri olduğu görülür.
3. **Temel `if` Alıştırması:** Siber Güvenlik uygulamasına geçilir. Nova, DDoS saldırısını gerçek bilgilerle ama basitçe açıklar ve ilk adım olarak kapıları kapatmamız gerektiğini söyler. Koda geçmeden önce `eğer (bu olursa) { bu olsun }` mantığıyla 1 adımlık mini sürükle-bırak testi yaptırır.
4. **Görev 1 (Kapıları Kapat):** Hazır `if (...) { KapıyıKapat }` yapısında öğrenciye yalnızca 2 seçenek (`kapı açıksa`, `kapı kapalıysa`) sunulur. Yanlış blok seçilirse kırmızı parlayıp sallanır ve yerine geri döner; Nova motive edici kısa bir ipucu verir.
5. **Görev 2 (Geliştirme — `bot` Filtresi):** Kapılar kapanınca Nova rahatlar ama şirketin para kaybetmemesi için kapıları tekrar açıp seçici bir filtre kurmamız gerektiğini söyler. **Geliştirme** sekmesinde öğrenci ekranı hafifçe yukarı kaydırıp normal kullanıcı adları arasındaki `bot` kayıtlarına bir kez tıklar (örüntü keşfi). Nova tebrik eder ve `if / else` paneli açılır. Öğrenci hem koşul kısmını (`kullanıcıAdı == "bot"`) hem de blok içindeki eylemi (engelle / izin ver) alttaki bloklardan doldurur.

### Aşama 2: Zintegram Molası ve `for` Döngüsü (`bot1, bot2, bot3...`)
1. **Kısa Mola (Zintegram):** Nova sunucuyu tekrar açar, her şey yoluna girmiş gibi görünür ve öğrenciye Zintegram uygulamasında biraz dinlenebileceğini söyler.
   - *Çevrimdışı Çözüm:* Zintegram, gerçek internet bağlantısı gerektirmez; uygulama içine gömülü, kısa, eğlenceli yerel animasyonlu/kart tabanlı siber güvenlik ve kedi klipleri içerir.
2. **Yeni Saldırı Tarzı (~10 saniye sonra):** Saldırgan taktik değiştirir; bu kez istekler `bot1`, `bot2`, `bot3`... şeklinde artan numaralarla gelir. Konsola bakılıp sayısal örüntü işaretlenir.
3. **Sıkılma Mekaniği ile `for` Keşfi:** Sistem önce öğrenciye eski yöntemle `if` bloklarını kullanarak `bot1`, `bot2`, `bot3` için en az 3 kez tek tek kural ekletir. Her doğru adımda Nova sevinmek yerine giderek sıkılan tepkiler verir (`-_-`) ve sonunda *"Oooof sıkıldım, bunu daha kısa yolla çözemez miyiz?"* diyerek **`for` döngüsünü** tanıtır.
4. **Görev 3 (`for` ile Engelleme):** Öğrenci, `for (başlangıç = 1; konsoldaki son bot sayısına kadar; birer artır)` mantığını kurarak tek bir döngüyle tüm numaralı botları engeller.

### Aşama 3: İç Tehdit, Yetkisiz Admin ve Sürekli Döngü
1. **Glitch ve Kriz:** Kısa süre sonra Nova cızırdamaya ve titremeye başlar: *"KENDİ ŞİRKETİMİZDE BİR SORUN VAR!"*
2. **Linux Komutları ve Keşif:** Konsolda gerçekçi (kurgusal) Linux komut çıktılarıyla yetkili (admin) listesi ve IP adresleri listelenir. Bizim dışımızda yabancı bir admin hesabı ve bize ait olmayan bir IP tespit edilir. Nova, DDoS'un sadece dikkat dağıtmak için kullanıldığını ve saldırganın bu sırada içeri sızdığını açıklar.
3. **Görev 4 (Tekil `if` Yetersizliği -> Sürekli `for`):** Öğrenci önce tekil bir `if` ile saldırganın IP'sini atmayı dener ancak saldırgan anında geri girer. Bunun üzerine Nova, saldırganı sürekli sistemden atacak tekrarlayan bir `for` döngüsü kurmamızı sağlar.

### Aşama 4: Oltalama (Phishing) Tuzağı ve Hacklenme Müdahalesi
1. **Sahte Şirket Mesajı:** Mücadele sürerken korumaya çalıştığımız şirketin adına çok benzeyen (ör. tek harf farklı/şüpheli alan adlı) sahte bir mesaj ve tıklanabilir link gelir.
   - **Tıklanırsa (Hacklenme Anı):** "Welcome to the Game" tarzında ekrana hacker maskesi, üstte orta seviye bir `if / else` kurtulma sorusu ve yanında yuvarlak bir geri sayım barı gelir. Süre azaldıkça müzik ve ekran titremesi artar.
   - *Adil Gerilim Kuralı:* Süre dolduğunda oyun tamamen bitmez veya ilerleme silinmez; ekran 2 saniye donup parazitlenir, Nova *"Ucuz atlattık, bağlantıyı zor kestim, tekrar dene!"* diyerek soruyu yeniler.
2. **Gerçek Şirket Mesajı:** Sonrasında gerçekten koruduğumuz şirketten resmi bir mesaj gelir. Öğrencinin bunu şansa değil dikkatle ayırt edebilmesi için mesajda **Dosyalar** uygulamasındaki resmi şirket doğrulama kodu ve hatasız şirket adı yer alır.
   - Öğrenci bu gerçek mesajı da oltalama sanıp reddederse ceza/telafi olarak mevcut seviyeye göre bir tık daha zorlu bir `if + for` sorusu çözerek devam eder.

### Aşama 5: 3 Aşamalı VPN Kırma, Dosyalar ve Final İhbarı
Saldırganın 3 katmanlı VPN'ini kırıp gerçek konumunu bulmak için iç içe `for` + `if` mantığı ve kod yazma (veya ileri seviye blok/boşluk doldurma) kullanılır. Bu aşama boyunca hacker dengeli aralıklarla (oyuncuyu boğmadan) hacklenme mini-oyunuyla müdahale etmeye çalışır:
1. **1. VPN Katmanı (Harf Filtresi):** Nova, saldırganın IP'sinin adında belirli harfler (ör. `n`, `m`, `e`) geçen ülke/sunucu düğümlerinden geçtiğini belirtir. Öğrenci `for` döngüsü içinde `if` kullanarak konsoldaki sunucu listesini tarar ve bu harfleri içeren şüpheli düğümleri ayıklar.
2. **2. VPN Katmanı (Çift Koşul):** Kalan şüpheli sunucular arasında ikinci bir ölçüt (ör. ikinci harf eşleşmesi + yüksek ping/gecikme veya belirli port) kullanılarak liste tek bir düğüme indirilir.
3. **3. VPN Katmanı (Sistem Dosyalarındaki Şifre):** Son katman kilitlidir. Öğrenci **Dosyalar** uygulamasından şifre/anahtar bilgisini bulur, bunu kodundaki koşula yerleştirerek kilitli paketi çözer.
4. **Final:** Saldırganın gerçek (kurgusal) konumu ve IP'si ortaya çıkar. Öğrenci Nova'ya ihbar komutunu verir, Nova kurgusal bildirimi tamamlar ve görev özeti ekranı açılır.

---

## 6. Ekonomi ve Araçlar
- İlk kez tamamlanan her görev **60 coin** kazandırır.
- Coinlerle açılan yardımcı araçlar (ör. Paket Analizörü, Ping Ölçer, Alan Adı Doğrulayıcı) doğrudan cevabı vermez; konsol ve simülasyon günlüğüne öğrencinin doğru koşulu kurmasını kolaylaştıran ek veriler ekler.

---

## İlk Görevin (Koda Dokunmadan Önce)
Henüz hiçbir dosyada değişiklik yapma. Önce:
1. Mevcut repodaki `dist/`, `build.js` ve `tests/` dosyalarını eksiksiz incele.
2. Mevcut kod tabanıyla yukarıdaki yeni tasarım arasındaki farkları (neler zaten var, neler güncellenecek, neler sıfırdan eklenecek) net bir liste halinde çıkar.
3. Mevcut testleri (`node tests/game.test.js` ve `node tests/flow.test.js --bundle`) çalıştırıp mevcut durumu doğrula.
4. Tüm bu yapıyı bozmadan hayata geçirecek adım adım (fazlara bölünmüş) bir uygulama planı sun ve onayımı iste.
