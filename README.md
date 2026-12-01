# Gece Protokolü

Ortaokul öğrencilerinin `if` ve `for` yapılarını öğrenmesi için hazırlanmış, kurgusal bir siber güvenlik oyunu.

## Oyunu açma

`index.html` dosyasını güncel bir tarayıcıda açın. Kurulum, internet bağlantısı, hesap, sunucu veya veritabanı gerekmez. Dosya mobil ve tablet ekranlarına uyum sağlar. Tek dosyalık `index.html`, bütün stil ve oyun kodunu içerir; paylaşmak için bu dosya yeterlidir.

Kullanıcı adı, öğrenci numarası, oyun ilerlemesi, coinler, taslaklar ve araçlar yalnızca kullanılan tarayıcının yerel depolamasında tutulur. Her tarayıcının ve cihazın kayıtları ayrıdır. Tarayıcı verilerini temizlemek veya görev dosyasındaki veri silme düğmesini kullanmak kayıtları siler. Başka bir cihaza kendiliğinden aktarılmazlar.

## Oynanış

- 1–5. görevlerde blokları sürükleyip bırakın. Dokunmatik cihazlarda bloklara dokunarak da yerleştirebilirsiniz.
- 6–10. görevlerde kodu yazarak farklı testlerden geçirin.
- İlk kez tamamlanan her görev 60 coin verir. Coinlerle araçların kilidi açılır; araçlar simülasyon günlüğüne bilgi ekler.
- Görevlerin ve FBI bildiriminin tamamı kurgusaldır. Gerçek ağlara, sistemlere veya kurumlara bağlantı kurulmaz.

## Geliştirme

Kaynak dosyalar `dist` klasöründedir. Değişikliklerden sonra tek dosyalık sürümü güncellemek için `node build.js` çalıştırılabilir. Oyun mantığı `node tests/game.test.js`, oyun akışı ise `node tests/flow.test.js --bundle` ile denetlenebilir. Öğrencinin yazdığı kod genel amaçlı JavaScript olarak çalıştırılmaz; sınırlı bir eğitim yorumlayıcısıyla değerlendirilir.
