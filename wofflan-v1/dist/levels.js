/* Tüm olaylar ve veriler eğitim amacıyla kurgulanmıştır. */
window.LEVELS = [
  {
    id: 1, short: 'İlk sinyal', title: 'Trafikteki ilk anomali', phase: 'DIŞ AĞ / A ŞİRKETİ',
    story: 'Saat 02.17. Nexus Güvenlik’teki gece vardiyanda, A Şirketi’nin ağına gelen istekler bir anda yükseliyor. İlk karar senin.',
    task: 'Gelen istek sayısı 100’den büyükse trafiği engelle. Önce doğru koşulu bul.',
    objective: '<code>istek &gt; 100</code> olduğunda <code>engelle()</code> çalışmalı.',
    lessonTitle: 'if: karar verme', lesson: '<code>if</code>, parantezdeki koşulu kontrol eder. Koşul doğruysa süslü parantez içindeki komut çalışır.',
    example: 'if (sicaklik > 30) {\n  uyar();\n}',
    intel: ['Normal trafik dakikada yaklaşık 40 istek.', '100 üzerindeki değerler bu senaryoda şüpheli.', 'Her karar, bir koşulla başlar.'],
    mode: 'blocks', code: 'if ({{0}}) {\n  engelle();\n}',
    options: ['istek > 100', 'istek < 100', 'istek == 100'], answers: ['istek > 100'],
    hint: '“100’den büyük” ifadesi için <code>&gt;</code> işaretini kullan. 100’ün kendisi büyük değildir.',
    success: 'Doğru! Koşul sağlandığında engelleme devreye girer. Trafikteki artış artık görünür durumda.'
  },
  {
    id: 2, short: 'Erişim kontrolü', title: 'Kimlikleri kontrol et', phase: 'ERİŞİM / A ŞİRKETİ',
    story: 'Şüpheli isteklerin bir kısmı geçersiz kimliklerle geliyor. Güvenli kullanıcıları engellemeden saldırganları ayırmalısın.',
    task: 'Kimlik geçersizse isteği engelle; değilse isteğe izin ver.',
    objective: '<code>if</code> ve <code>else</code> için doğru iki eylemi yerleştir.',
    lessonTitle: 'else: diğer yol', lesson: '<code>else</code>, <code>if</code> koşulu yanlış olduğunda çalışır. Böylece iki farklı durum için iki yol tanımlarsın.',
    example: 'if (yas >= 13) {\n  devamEt();\n} else {\n  bilgiVer();\n}',
    intel: ['Geçersiz kimlikler şüpheli kabul edilir.', 'Geçerli kullanıcıların işlemleri sürmeli.', 'İki olasılık da kurala dahil edilmeli.'],
    mode: 'blocks', code: 'if (kimlik == "gecersiz") {\n  {{0}};\n} else {\n  {{1}};\n}',
    options: ['engelle()', 'izinVer()', 'tara()'], answers: ['engelle()', 'izinVer()'],
    hint: 'İlk alan koşul doğruyken, <code>else</code> içindeki alan koşul yanlışken çalışır.',
    success: 'Harika. Geçersiz kimlikleri durdurdun ve güvenli trafiğin akışını korudun.'
  },
  {
    id: 3, short: 'Kayıt taraması', title: 'Dört kaydı sırayla tara', phase: 'GÜNLÜK / İNCELEME',
    story: 'İstekler tek bir kaynaktan gelmiyor. Operasyon ekibi, saldırının boyutunu anlamak için dört kayıt üzerinde tarama istiyor.',
    task: 'Döngüyü 0’dan başlat ve 0, 1, 2, 3 numaralı kayıtları tara.',
    objective: '<code>for</code> döngüsünün başlangıcını ve tekrar edilecek komutu tamamla.',
    lessonTitle: 'for: tekrar etme', lesson: '<code>for</code> bir işlemi tekrar eder: başlangıç değeri belirlenir, koşul doğru kaldıkça işlem çalışır ve sayaç artar.',
    example: 'for (let i = 0; i < 3; i++) {\n  tara(i);\n}',
    intel: ['Birçok programda sayma 0’dan başlar.', '<code>i++</code>, sayacı her turda 1 artırır.', 'Döngü koşulu yanlış olunca tarama biter.'],
    mode: 'blocks', code: 'for (let i = {{0}}; i < 4; i++) {\n  {{1}};\n}',
    options: ['0', '1', 'tara(i)', 'engelle(i)'], answers: ['0', 'tara(i)'],
    hint: '<code>i &lt; 4</code> koşulu 0, 1, 2 ve 3 değerleri için doğrudur. Her turda hangi işlemi yapmalısın?',
    success: 'Dört kaydı tek tek yazmadan taradın. Sonuçlar, koordineli bir bot ağına işaret ediyor.'
  },
  {
    id: 4, short: 'Botnet filtresi', title: 'Şüpheli paketleri ayır', phase: 'TRAFİK / BOTNET',
    story: 'Bir botnet, A Şirketi’nin sunucularını istek yağmuruna tutuyor. Şüpheli paketleri ayırarak hizmetin ayakta kalmasını sağla.',
    task: 'Dört paketin her birini kontrol et. Değeri 100’den büyük olanları engelle.',
    objective: 'Döngünün içine bir <code>if</code> koşulu ve doğru eylemi yerleştir.',
    lessonTitle: 'if + for: birlikte', lesson: '<code>for</code> listedeki öğeleri sırayla gezer. İçindeki <code>if</code> ise her öğe için ayrı bir karar verir.',
    example: 'for (let i = 0; i < 3; i++) {\n  if (puanlar[i] > 50) {\n    kaydet(i);\n  }\n}',
    intel: ['<code>paketler[i]</code>, sıradaki paketin değeridir.', 'Her paket için aynı koşul tekrar kontrol edilir.', 'Sadece şüpheli paketler engellenmeli.'],
    mode: 'blocks', code: 'for (let i = 0; i < 4; i++) {\n  if ({{0}}) {\n    {{1}};\n  }\n}',
    options: ['paketler[i] > 100', 'paketler[i] < 100', 'engelle(i)', 'izinVer(i)'], answers: ['paketler[i] > 100', 'engelle(i)'],
    hint: 'Döngü her paketi geziyor; koşul ise sadece <code>100</code> üzerindeki paketleri seçmeli.',
    success: 'Botnet trafiği filtrelendi. Ama günlüklerde saldırıyla açıklanamayan başka bir iz var…'
  },
  {
    id: 5, short: 'Gizli geçit', title: 'Arka kapıyı bul', phase: 'İÇ AĞ / KRİTİK BULGU',
    story: 'DDoS bir dikkat dağıtma hamlesiydi. Gizli bir arka kapı A Şirketi’ne değil, Nexus’un kendi ağına açılıyor.',
    task: 'Dört bağlantı noktasını kontrol et. Durumu “acik” olanları karantinaya al.',
    objective: 'Doğru metni ve karantina komutunu bloklarla yerleştir.',
    lessonTitle: 'Metinleri karşılaştır', lesson: 'Metinler tırnak içinde yazılır. <code>==</code>, iki değerin eşit olup olmadığını kontrol eder.',
    example: 'if (durum == "acik") {\n  karantinayaAl();\n}',
    intel: ['Asıl hedef: Nexus Güvenlik’in iç ağı.', 'Arka kapı, izinsiz erişim sağlayan gizli bir yoldur.', 'Açık bağlantıları karantinaya al.'],
    mode: 'blocks', code: 'for (let i = 0; i < 4; i++) {\n  if (kapilar[i] == {{0}}) {\n    {{1}};\n  }\n}',
    options: ['"acik"', '"kapali"', 'karantinayaAl(i)', 'izinVer(i)'], answers: ['"acik"', 'karantinayaAl(i)'],
    hint: 'Karşılaştırılan değer bir metin olduğu için tırnaklarını da düşün. Açık bağlantıyla ne yapılmalı?',
    success: 'Arka kapıyı izole ettin. Bundan sonra kodu kendin yazarak iç ağı koruyacaksın.'
  },
  {
    id: 6, short: 'İç ağ savunması', title: 'Kendi kuralını yaz', phase: 'İÇ AĞ / SAVUNMA',
    story: 'Saldırgan Nexus’un iç ağına yöneldi. Artık hazır bloklar yok: yeni güvenlik kuralını kendin yazmalısın.',
    task: '<code>istek</code> 100’den büyükse <code>engelle()</code>, değilse <code>izinVer()</code> çalışsın.',
    objective: 'Editördeki <code>if</code> koşulunu tamamla ve simülasyonu çalıştır.',
    lessonTitle: 'Kodla karar ver', lesson: 'Bloklarda gördüğün yapı aynı: <code>if (koşul)</code> doğru yolu, <code>else</code> diğer yolu seçer.',
    example: 'if (puan > 50) {\n  gecti();\n} else {\n  tekrarDene();\n}',
    intel: ['100 değeri “100’den büyük” değildir.', 'Komut adlarını ve parantezlerini koru.', 'Kodun farklı istek değerleriyle denenir.'],
    mode: 'blocks', code: 'if ({{0}}) {\n  engelle();\n} else {\n  izinVer();\n}',
    options: ['istek > 100','istek < 100','istek == 100'], answers: ['istek > 100'],
    hint: 'Paranteze <code>istek &gt; 100</code> yaz. Yorum satırını silebilirsin.',
    success: 'Kuralın farklı trafik değerlerinde doğru çalışıyor. İç ağın ilk savunma hattı hazır.', require: ['if'],
    tests: [
      {inputs:{istek:101},expected:[['engelle']]}, {inputs:{istek:100},expected:[['izinVer']]},
      {inputs:{istek:42},expected:[['izinVer']]}, {inputs:{istek:240},expected:[['engelle']]}
    ]
  },
  {
    id: 7, short: 'İz taraması', title: 'Kayıtları döngüyle tara', phase: 'İÇ AĞ / GÜNLÜKLER',
    story: 'İç ağ günlüklerinde beş kritik kayıt var. Aynı komutu beş kez yazmak yerine bir döngü oluştur.',
    task: '<code>tara(i)</code> komutunu sırasıyla 0, 1, 2, 3 ve 4 için çalıştır.',
    objective: 'Döngüdeki sınırı tamamla. Sayaç <code>0</code>’dan başlıyor.',
    lessonTitle: 'Döngünün sınırı', lesson: '<code>i &lt; 5</code>, <code>i</code> 5’e ulaşana kadar devam eder. Son çalışmada <code>i</code> değeri 4’tür.',
    example: 'for (let i = 0; i < 2; i++) {\n  tara(i);\n}',
    intel: ['İlk kayıt 0 numaralıdır.', 'Beş kayıt: 0, 1, 2, 3, 4.', 'Koşul yanlış olduğunda döngü biter.'],
    mode: 'blocks', code: 'for (let i = 0; i < {{0}}; i++) {\n  tara(i);\n}',
    options: ['4','5','6'], answers: ['5'],
    hint: 'Son taranan değer 4 olmalı. Bu nedenle sınırı <code>5</code> olarak yaz.',
    success: 'Beş kaydı taradın. Aynı şüpheli iz farklı zamanlarda tekrar ortaya çıkıyor.', require: ['for'],
    tests: [{inputs:{},expected:[['tara',0],['tara',1],['tara',2],['tara',3],['tara',4]]}]
  },
  {
    id: 8, short: 'Trafiği temizle', title: 'Paketleri tek tek incele', phase: 'İÇ AĞ / TRAFİK ANALİZİ',
    story: 'Saldırgan, gerçek etkinliğini normal trafik içine saklıyor. Değişen uzunluktaki paket listesini dikkatle kontrol et.',
    task: '<code>paketler</code> listesindeki değeri 100’den büyük her paket için <code>engelle(i)</code> çağır.',
    objective: '<code>if</code> koşulunu tamamla. Listedeki paket sayısı değişebilir.',
    lessonTitle: 'Dizi uzunluğu', lesson: '<code>paketler.length</code>, listedeki öğe sayısıdır. Böylece döngü liste büyüse veya küçülse de doğru sınırda durur.',
    example: 'for (let i = 0; i < liste.length; i++) {\n  if (liste[i] > 10) {\n    incele(i);\n  }\n}',
    intel: ['<code>paketler[i]</code> sıradaki değeri verir.', '100 eşik değerdir; 100’ün kendisi engellenmez.', 'Farklı listelerle test yapılır.'],
    mode: 'blocks', code: 'for (let i = 0; i < paketler.length; i++) {\n  if ({{0}}) {\n    engelle(i);\n  }\n}',
    options: ['paketler[i] > 100','paketler[i] < 100','paketler[i] == 100'], answers: ['paketler[i] > 100'],
    hint: 'Sıradaki paketi kontrol etmek için <code>paketler[i] &gt; 100</code> kullan.',
    success: 'Şüpheli paketleri ayırdın. İç ağdaki yetkisiz oturumlar daha net görünmeye başladı.', require: ['for','if'],
    tests: [
      {inputs:{paketler:[20,140,100,210]},expected:[['engelle',1],['engelle',3]]},
      {inputs:{paketler:[101,99]},expected:[['engelle',0]]}, {inputs:{paketler:[2,100,4]},expected:[]},
      {inputs:{paketler:[]},expected:[]}, {inputs:{paketler:[220,180,120]},expected:[['engelle',0],['engelle',1],['engelle',2]]}
    ]
  },
  {
    id: 9, short: 'Kimlik avı', title: 'Yetkisiz oturumları ayır', phase: 'İÇ AĞ / KİMLİK ANALİZİ',
    story: 'Olay kayıtları suç ağının kullandığı oturumlara ulaştırdı. Güvenli oturumlara dokunmadan yetkisiz olanları izole et.',
    task: '<code>oturumlar</code> listesini dolaş. Değeri <code>"yetkisiz"</code> olan her öğe için <code>karantinayaAl(i)</code> çalıştır.',
    objective: 'Döngünün içindeki koşulu yaz ve simülasyonu çalıştır.',
    lessonTitle: 'Dizide metin arama', lesson: 'Listedeki bir metni <code>oturumlar[i] == "yetkisiz"</code> biçiminde karşılaştırabilirsin.',
    example: 'if (renkler[i] == "kirmizi") {\n  isaretle(i);\n}',
    intel: ['Metinlerin etrafındaki tırnaklar önemlidir.', 'Liste uzunluğu her testte değişebilir.', 'Sadece yetkisiz oturumlar karantinaya alınmalı.'],
    mode: 'blocks', code: 'for (let i = 0; i < oturumlar.length; i++) {\n  if ({{0}}) {\n    karantinayaAl(i);\n  }\n}',
    options: ['oturumlar[i] == "yetkisiz"','oturumlar[i] == "guvenli"','oturumlar[i] != "yetkisiz"'], answers: ['oturumlar[i] == "yetkisiz"'],
    hint: 'Sıradaki oturumu <code>"yetkisiz"</code> metniyle karşılaştır: <code>oturumlar[i] == "yetkisiz"</code>.',
    success: 'Yetkisiz oturumlar izole edildi. Suç ağına ait kimlik izleri delil dosyasında birleştiriliyor.', require: ['for','if'],
    tests: [
      {inputs:{oturumlar:['guvenli','yetkisiz','guvenli','yetkisiz']},expected:[['karantinayaAl',1],['karantinayaAl',3]]},
      {inputs:{oturumlar:['yetkisiz']},expected:[['karantinayaAl',0]]}, {inputs:{oturumlar:['guvenli']},expected:[]},
      {inputs:{oturumlar:[]},expected:[]}, {inputs:{oturumlar:['yetkisiz','yetkisiz']},expected:[['karantinayaAl',0],['karantinayaAl',1]]}
    ]
  },
  {
    id: 10, short: 'Son rapor', title: 'Operasyonu tamamla', phase: 'DELİL / SON RAPOR',
    story: 'Suç ağının kimlik izleri toplandı. FBI’a gönderilecek kurgusal rapordan önce delilleri son bir kez doğrula.',
    task: '<code>izler</code> listesindeki her <code>"eslesme"</code> için <code>kanitEkle(i)</code> çağır. En az 2 kanıt varsa <code>bildir()</code> çalıştır.',
    objective: 'İki koşulu da tamamla: önce eşleşmeleri bul, sonra kanıt sayısına göre karar ver.',
    lessonTitle: 'Kanıta göre karar', lesson: '<code>kanitEkle(i)</code> her çağrıldığında <code>kanitSayisi</code> otomatik artar. <code>&gt;=</code>, “büyük veya eşit” demektir.',
    example: 'if (kanitSayisi >= 2) {\n  bildir();\n}',
    intel: ['2 kanıt bildirim için yeterlidir.', '1 veya 0 kanıtta bildirim yapılmaz.', 'Tüm eşleşmeler delil dosyasına eklenmeli.'],
    mode: 'blocks', code: 'for (let i = 0; i < izler.length; i++) {\n  if ({{0}}) {\n    kanitEkle(i);\n  }\n}\n\nif ({{1}}) {\n  bildir();\n}',
    options: ['izler[i] == "eslesme"','izler[i] != "eslesme"','kanitSayisi >= 2','kanitSayisi < 2'], answers: ['izler[i] == "eslesme"','kanitSayisi >= 2'],
    hint: 'İlk koşul <code>izler[i] == "eslesme"</code>; ikinci koşul <code>kanitSayisi &gt;= 2</code> olabilir.',
    success: 'Dosya doğrulandı. Suç ağının kimlikleri kurgusal FBI birimine bildirildi ve Nexus kurtarıldı.', require: ['for','if'],
    tests: [
      {inputs:{izler:['eslesme','yok','eslesme']},expected:[['kanitEkle',0],['kanitEkle',2],['bildir']]},
      {inputs:{izler:['yok','eslesme']},expected:[['kanitEkle',1]]}, {inputs:{izler:[]},expected:[]},
      {inputs:{izler:['eslesme','eslesme','eslesme']},expected:[['kanitEkle',0],['kanitEkle',1],['kanitEkle',2],['bildir']]}
    ]
  }
];

// Advanced exercises offer an editor as well as their scaffolded block version.
for (const level of window.LEVELS.slice(5)) {
  level.mode = 'code';
  level.initial = level.code.replace(/\{\{\d+\}\}/g, '/* complete this */');
}
