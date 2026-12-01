# Gece Protokolü

Ortaokul öğrencileri için yerel bir siber güvenlik ve kodlama oyunu. Vardiya boyunca `if`, `else if`, `else` ve `for` yapıları kullanılır.

## Oyunu açma

`index.html` dosyasını güncel bir tarayıcıda açın. Oyun mobil ve tablet ekranlarına uyum sağlar ve telefon arayüzünü taklit eder. Tam PWA kurulumu ve çevrimdışı önbellek için siteyi HTTPS veya `localhost` üzerinden açın; `file://` ile açıldığında tarayıcı service worker çalıştırmadığı için uygulama yükleme/çevrimdışı PWA özellikleri etkinleşmez.

Kullanıcı adı, öğrenci numarası ve ilerleme tarayıcıda saklanır. Ayarlar’dan kayıtları iki onayla sıfırlayabilir veya eğitim ölçümlerini JSON olarak indirebilirsin. Eğitim dosyası ad ve okul numarası içermez. Deneme sayılarını, süreleri, hatalı blok seçimlerini, ipuçlarını ve mesaj kararlarını içerir.

## Oynanış

- N.O.V.A.’nın kısa eğitimini bitir. Telefon ön planda 10 saniye kalınca Nexus’tan alarm gelir.
- Nexus’ta varlıkları ve trafik kayıtlarını incele. İlk dalgada tek bir adı filtrele. Zinstagram’daki çevrimdışı mola kartlarının ardından numaralı botları bir döngüyle ayır.
- Nexus’un iç oturumlarını incele. Şüpheli mesajı bildir veya süreli mini oyunu tamamla. Resmi mesajdaki kodu Dosyalar ile karşılaştır, ardından iz takibinde üç kurgusal kayıt katmanını çöz.
- Kod bloklarını sürükleyebilir veya dokunarak yerleştirebilirsin. Ek kodlama atölyesinin ileri görevlerinde yazma seçeneği de var. İlk görev tamamlamaları coin kazandırır.
- Terminal, IP Bulucu, Brute Force ve finaldeki ihbar oyun verileriyle çalışır. Ses efektlerini Ayarlar’dan açabilirsin.

## Geliştirme

Kaynak dosyalar `dist` klasöründedir. Tek HTML sürümünü hazırlamak için `node build.js` çalıştır. Yorumlayıcıyı `node tests/game.test.js`, paketlenmiş oyun akışını `node tests/flow.test.js --bundle` ile doğrula.
