# Gece Protokolü — Uygulama Tasarımı ve Senaryo Akışı

## 1. Giriş, Oturum ve Yerel Veri Yönetimi (Local PWA)
- Sistem tamamen yerel (local) çalışan ve PWA özellikli bir uygulama olarak geliştirilir.
- Öğrenci uygulamayı açtığında ilk olarak **Kullanıcı Adı** ve **Şifre** giriş ekranıyla karşılaşır:
  - **Kullanıcı Adı:** Öğrencinin adı ve soyadı.
  - **Şifre:** Öğrencinin okul numarası.
- **Otomatik Giriş:** Öğrenci siteye tekrar girdiğinde veya yanlışlıkla çıkış yaptığında yerel (local) depolamadaki veri okunarak otomatik giriş yapılabilir.
- **Veri Sıfırlama:** Öğrenci verileri silip sıfırdan başlamak isterse:
  1. Uygulamanın üst bildirim panelindeki **Ayarlar** butonuna tıklar.
  2. Açılan panelde **Kullanıcı Verilerini Sıfırla** seçeneğine basar.
  3. **İki kez onay verdiğinde** hesaptan çıkış yapılır ve tüm senaryo başa sarar.

---

## 2. Sanal Siber Güvenlik Telefonu ve Arayüz Tasarımı
- Öğrenci giriş yaptıktan sonra karşısına siber güvenlik için kullanılan sanal bir telefon arayüzü çıkar.
- **Üst Bar (Durum ve Bildirim Çubuğu):** Normal bir telefon gibi Wi-Fi durumu, şarj durumu, saat, tarih vb. bilgileri içerir; ancak bu alan senaryoya göre dinamik olarak güncellenir ve oyun içi bildirimler buradan gelir.
- **Ana Ekran:**
  - Giriş yapıldığında birkaç uygulamanın bulunduğu, alt kısmında **Ana Menü** ve **Geri Git** butonlarının yer aldığı bir telefon ekranı açılır.
  - Arka plan duvar kağıdı olarak belirlenen görsel (`Gece Pratokölü.jpg`) kullanılır.
  - Tasarım sade ve bol yazıdan arındırılmış tutulur.
  - Uygulama açılır açılmaz öğrenciye ilk bildirim düşer.

---

## 3. Konsol Asistanı ("Konsol Bebişi" / "Bebik")
- Arayüzdeki yönlendirmeleri ve hikaye anlatımını yapan, ekrana tatlı tatlı bakan etkileşimli bir konsol asistanıdır.
- **Görünüm:** Siyah bir küre, minik kedi kulakları ve `>-<` gibi ASCII ifadelerinden oluşan bir yüze sahiptir.
- **Canlı İfadeler:** Sabit bir görünümü yoktur; metinleri söylerken ve olayların gidişatına göre yüz ifadesini değiştirir, hareketli bir yüze sahiptir.
- **Konum ve Üslup:** Ekranın sol alt köşesinden bildirim baloncuğuyla çıkar; uygulama ve öğrenci hakkında samimi, şirin mesajlar verir.

---

## 4. Senaryo ve Oynanış Akışı

### Aşama 1: Gece Vardiyası ve Saldırının Başlaması
1. Konsol asistanı, öğrenciye ne olduğunu ve neden bu gece vardiyasında saldırıya uğrayabileceklerini anlatır.
2. Tam bu sırada üst bildirim paneli anında uyarılar ve kırmızı bildirimlerle dolar.
3. Konsol bebişi hemen tetiklenir ve öğrenciye vakit kaybetmeden **Konsol** uygulamasına bakması gerektiğini söyler.
4. Öğrenci **Konsol** uygulamasına girdiğinde ekrandan uzun uzun kod satırlarının aktığını ve kayıtların büyük çoğunluğunun `bot1`, `bot2`... şeklinde olduğunu görür. Böylece bir **DDoS saldırısı** altında olunduğu anlaşılır.

### Aşama 2: `if` Yapısına Giriş ve Kapıları Kapatma
1. Saldırıyı hemen durdurmak (fixlemek) için konsoldan çıkılıp **Siber Güvenlik** uygulamasına girilir.
2. Bu uygulamada sürükle-bırak mantığıyla çalışan bir kodlama paneli ve konsoldaki hatanın ana kaynağı görünür.
3. Asistan sakin bir dille durumu açıklar:
   > *"Karşında gördüğün şey gerçek bilgiler eşliğinde bir DDoS saldırısıdır. Şirketimiz şu an tonla bot hesap tarafından kapılardan içeriye girmek istiyor. Öncelikle ilk adım olarak kapıları kapatmalıyız."*
4. **Temel `if` Öğretimi (Mini Test):** Asıl göreve geçmeden önce asistan `if` yapısından kısaca bahseder. Anlatım içerisinde `eğer (bu olursa) { bu olsun }` mantığıyla sürükle-bırak üzerinden minik bir alıştırma yaptırarak koşul mantığını oturtur.
5. **Görev 1 — Kapıları Kapat:**
   - Ekranda hazır bir `if` paneli açılır; kodun gerekli kısımları önceden yazılmıştır ve öğrenci sadece ilgili boşluğa doğru bloğu yerleştirir.
   - İlk aşama olduğu için öğrencinin elinde **2 seçenek** bulunur:
     - Yapı örneği: `if (...) { KapıyıKapat }`
     - Seçenekler: `kapı açıksa`, `kapı kapalıysa`
   - **Yanlış Seçim Geri Bildirimi:** Öğrenci yanlış bloğu seçerse, seçilen blok ekranda yanlış uyarısıyla parlayıp sallanır, kendi eski konumuna geri döner ve asistanla sohbete devam edilir.

### Aşama 3: Sistem Geliştirme ve Bot Filtresi (`if / else`)
1. Öğrenci doğru cevabı seçtiğinde asistan rahatlar ve yeni problemi aktarır:
   > *"Ohh sonunda bunu atlattık, ancak bu büyük bir sorun. Eğer şirketimiz para kaybetmek istemiyorsa hemen bu kapıları açmamız gerek. Bunun için sistemi geliştirmeliyiz."*
2. Geliştirme yapmak için Siber Güvenlik uygulaması içindeki **Geliştirme** sekmesine geçilir.
3. Asistan yol gösterir:
   > *"Eğer bu kapıları kapalı tutarsak sistemimizden kimse yararlanamaz, bu yüzden kapılara bir seçici koymalıyız. Bunun için konsolu oku ve hangi konuda seçici olmamız gerektiğini keşfet."*
4. **Hata/Örüntü Keşfi:**
   - Geliştirici ekranında sistem, kayıtları görmek için ekranı biraz yukarı kaydırmaya izin verir.
   - Normal kullanıcı adları arasında sürekli `bot` yazılı hesaplar göze çarpar.
   - Öğrenci `bot` isimli hesapların üzerine bir kez tıkladığında asistan **"AFFERİN"** diyerek onaylar ve açıklamaya devam eder:
     > *"Bizim seçici olmamız gereken yer botların isimleri. Bu saldırıyı yapan kişi normal kullanıcı isimleriyle değil de sadece `bot1`, `bot2`... şeklinde sisteme saldırmış. Bunu engellemek için kısa bir filtre yapmamız yeterli olur."*
5. **Görev 2 — İsim Filtresi Kurma:**
   - `if / else` sahnesi yeniden açılır ve hazır bir `if` kalıbı sunulur:
     - Yapı örneği: `if (kullanıcı adı = ....... ile başlıyorsa) { ... }` (örneğin kullanıcı girişine izin ver / engelle mantığı).
   - Öğrenci koşul boşluğuna `bot` kelimesini ya da `ahmet`, `mehmet` gibi normal isim seçeneklerini sürükleyebilir.
   - Bu aşamada artık `if` bloğunun iç kısmı da boştur; öğrenci bu bloğunun içini altta verilen buton/seçenek bloklarıyla kendisi doldurur.
