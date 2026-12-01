const assert = require('node:assert/strict');

global.window = global;
require('../dist/levels.js');
require('../dist/interpreter.js');

const answers = {
  6: 'if (istek > 100) { engelle(); } else { izinVer(); }',
  7: 'for (let i = 0; i <= 4; i++) { tara(i); }',
  8: 'for (let i = 0; i < paketler.length; i++) { if (paketler[i] >= 101) { engelle(i); } }',
  9: 'for (let i = 0; i < oturumlar.length; i++) { if (oturumlar[i] === "yetkisiz") { karantinayaAl(i); } }',
  10: 'for (let i = 0; i < izler.length; i++) { if (izler[i] == "eslesme") { kanitEkle(i); } } if (kanitSayisi >= 2) { bildir(); }'
};

for (const [number, code] of Object.entries(answers)) {
  const result = CodeLab.check(code, LEVELS[Number(number) - 1]);
  assert.equal(result.ok, true, `Görev ${number} doğru çözümü kabul etmeli: ${result.message}`);
}

assert.equal(CodeLab.check('if (istek >= 100) { engelle(); } else { izinVer(); }', LEVELS[5]).ok, false, 'Eşik değeri 100 engellenmemeli');
assert.equal(CodeLab.check('for (let i = 0; i < 4; i++) { tara(i); }', LEVELS[6]).ok, false, 'Eksik tekrar reddedilmeli');
assert.equal(CodeLab.check('for (let i = 0; i < paketler.length; i++) { if (paketler[i] >= 100) { engelle(i); } }', LEVELS[7]).ok, false, 'Paketlerde sınır değeri doğru kontrol edilmeli');
assert.equal(CodeLab.check('for (let i = 0; i < oturumlar.length; i++) { if (oturumlar[i] == "guvenli") { karantinayaAl(i); } }', LEVELS[8]).ok, false, 'Güvenli oturumlar karantinaya alınmamalı');
assert.equal(CodeLab.check(answers[10].replace('>= 2', '> 2'), LEVELS[9]).ok, false, 'İki kanıt yeterli olmalı');
assert.equal(CodeLab.check('for (let i = 0; i < 5; i = i) { tara(i); }', LEVELS[6]).ok, false, 'Sonsuz döngüler durdurulmalı');
assert.equal(CodeLab.check('window.alert("test");', LEVELS[5]).ok, false, 'Yalnızca tanımlı simülasyon dili çalışmalı');
assert.equal(LEVELS.length, 10);
assert.deepEqual(LEVELS.map(level => level.mode), ['blocks','blocks','blocks','blocks','blocks','code','code','code','code','code']);
console.log('10 görev yapısı, 5 çözüm ve sınır/güvenlik senaryoları başarılı.');
