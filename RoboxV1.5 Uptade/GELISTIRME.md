# ROBOX V1

## Çalıştırma

Python 3 yüklü bir bilgisayarda bu klasör içinde `python baslat.py` çalıştır. Tarayıcı yerel oyunu açar. Kayıtlar aynı tarayıcı ve adreste saklanır. Sunucuyu kapatmak için Ctrl+C kullan.

GitHub Pages üzerinde oyunu sunmak için HTML, CSS, JavaScript, manifest, iki PNG simgesi ve `assets` klasörünü birlikte yükle. Haricî paket, API anahtarı veya derleme adımı gerekmez. Kurulum seçeneğini destekleyen tarayıcılarda telefon ekranındaki Yükle düğmesi görünür. Çevrimdışı kullanım için ilk yükleme çevrimiçiyken hizmet çalışanının önbelleği hazırlaması gerekir.

## Kısa geliştirme günlüğü

- Kamera önce kasayı pencereye ortalar, sonra LCD açıklığını genişletir. Oyun sırasında metal çerçeve, hoparlör ve model etiketi görünür kalır. Dar ekranlarda paneller camın içinde kaydırılır.

- **Game Box.** Yeni oyun ve kayıt yükleme, cihazın ekranında çarkı çeviren bir İngiliz anahtarı ve mekanik seslerle başlıyor. Bağlantı hazır olunca kamera ekrana yaklaşıyor. Cihaz çerçevesi genişleyerek oyun panellerini içine alıyor.

- **Açılış.** El terminaline fosforlu LCD, frekans tarayıcısı ve hasarlı Robox'un canlı şemasını yerleştirdim. Harita, karakter ve ekipman yerel Canvas çizimleriyle oluşturuluyor. Motor sesi, konuşma ve müzik Web Audio ile üretiliyor.
- **Yerleşim.** Telefonda çizimdeki siyah canlı görüntü, kırmızı iletişim ve yeşil programlama sırası korunuyor. Geniş ekranda editör sağa geçiyor. Sürüklemeye alternatif olarak blok ve yuva art arda seçilebiliyor.
- **Öğrenme.** Beş kısa alıştırmayı iletişim panelindeki Blok dersi düğmesine bağladım. Oyuncu ders bitince kendi haritasına, programına ve konumuna dönüyor. Ana bulmacalar komut dizisini eşleştirmek yerine dünya durumunu değerlendiriyor.
- **Hareket.** Komutlar arasındaki süre uzuvlar bulundukça kısalıyor. İlk onarım itme ve çekmeyi açıyor. Presler her komutta durum değiştiriyor. Böylece bir sonraki tehlike, işlemci hızından bağımsız biçimde öngörülebiliyor.
- **Final.** Son hatıra Robox'un daha önce başka sinyallere yanıt verdiğini açığa çıkarıyor. Oyuncu beşinci bölgede yüzey antenini bağlayarak bu kez onun çağrısını tamamlıyor.
- **Tipografi.** VERSİYON 2 projesindeki Kode Mono Bold ve SIL OFL 1.1 lisansı `assets` klasörüne kopyalandı. Font yerel dosyadan yükleniyor ve Türkçe karakterleri destekliyor.
- **Müzik.** Web Audio ile üretilen sekiz ölçülük chiptune, bağlantı açılışı tamamlandığında başlayıp oyun boyunca döngüye giriyor. Ses seviyesi Ayarlar → Müzik üzerinden değiştiriliyor.
- **Checkpoint.** Başlangıç durumu ile ilk oynanış ve test edilmiş temel sürüm `checkpoints` klasöründe.

## Doğrulama

- `node tests/engine.cjs` iç içe döngüleri, üç koşul dalını, boş yuvaları, duvarları, kapıyı ve iki kol gerektiren etkileşimleri sınar.
- `node tests/browser.cjs` Chrome'da fare ve dokunma olaylarıyla sürüklemeyi, geri almayı, adımlamayı, durdurmayı, beş alıştırmayı, beş ana haritayı, finali ve kayıt yüklemeyi sınar. Chrome farklı konumdaysa CHROME_PATH ortam değişkenini kullan.
- `node tests/offline.cjs` önbellek listesini gerçek dosyalarla ve hizmet çalışanının kurulum, etkinleştirme ve çevrimdışı yanıt işleyicilerini benzetimli ağda doğrular.
- Chrome'da yerel HTTP üzerinden çevrimdışı yeniden yükleme, fontun yüklenmesi ve müzik kodunun erişilebilirliği doğrulandı. Font ve müzik doğrudan `index.html` açıldığında da çalıştı. Fiziksel telefonda kurulum ve cihaz üzerinde 60 FPS ölçümü henüz doğrulanmadı.

