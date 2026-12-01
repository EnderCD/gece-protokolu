const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const storage = new Map();
const localStorage = {
  getItem: key => storage.has(key) ? storage.get(key) : null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key)
};

function createApp() {
  const listeners = {};
  const root = { innerHTML:'', addEventListener:(event,handler) => { listeners[event]=handler; } };
  const status = { textContent:'' };
  const error = { textContent:'' };
  const document = {
    getElementById:id => id === 'app' ? root : id === 'announcer' ? status : error,
    body:{appendChild(){}}, elementFromPoint(){return null;}
  };
  class FormData { constructor(form){this.form=form;} get(key){return this.form[key];} }
  const sandbox = {document,localStorage,FormData,console,setTimeout:fn=>fn()};
  sandbox.window = sandbox;
  sandbox.scrollTo = () => {};
  sandbox.confirm = () => true;
  vm.createContext(sandbox);
  if (process.argv.includes('--bundle')) {
    const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
    const scripts=[...html.matchAll(/<script>\s*([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length,3,'Tek dosyalık sürüm üç yerleşik kod parçası içermeli');
    scripts.forEach((script,i)=>vm.runInContext(script[1],sandbox,{filename:`embedded-${i}.js`}));
  } else {
    for (const file of ['levels.js','interpreter.js','game.js']) {
      vm.runInContext(fs.readFileSync(path.join(__dirname,'..','dist',file),'utf8'),sandbox,{filename:file});
    }
  }
  return {root,listeners,document};
}

function click(app, action, data = {}) {
  const button = {disabled:false,dataset:{action,...data},closest(){return this;}};
  app.listeners.click({target:button});
}
function profile() { return JSON.parse(storage.get('gece-protokolu-v1'))['12345']; }

let app = createApp();
assert.match(app.root.innerHTML, /Vardiyaya giriş/);
app.listeners.submit({target:{id:'login-form',username:'Deneme',studentNumber:'12345'},preventDefault(){}});
assert.equal(profile().username,'Deneme');
assert.match(app.root.innerHTML,/Vardiyan yeni başladı/);
click(app,'close-modal');
click(app,'run');
assert.match(app.root.innerHTML,/Önce tüm boş alanlara/);

const slot = {dataset:{slot:'0'},classList:{add(){},remove(){}},closest(){return this;}};
const ghost = {classList:{add(){}},style:{},removeAttribute(){},remove(){}};
const block = {dataset:{index:'0'},closest(){return this;},setPointerCapture(){},cloneNode(){return ghost;}};
app.document.elementFromPoint=()=>slot;
app.listeners.pointerdown({target:block,button:0,pointerId:7,clientX:10,clientY:10});
app.listeners.pointermove({pointerId:7,clientX:40,clientY:50,preventDefault(){}});
app.listeners.pointerup({type:'pointerup',pointerId:7});
assert.equal(profile().blocks['1'][0],'istek > 100','Dokunmatik sürükleme bloğu hedefe yerleştirmeli');

const blockChoices = [[0],[0,1],[0,2],[0,2],[0,2]];
for (let level=1;level<=5;level++) {
  for (const index of (level === 1 ? [] : blockChoices[level-1])) click(app,'block',{index:String(index)});
  click(app,'run');
  assert.ok(profile().completed.includes(level), `Görev ${level} tamamlanmalı`);
  if (level === 1) {
    assert.equal(profile().coins,60);
    click(app,'view',{value:'arsenal'});
    click(app,'buy',{value:'packet'});
    assert.equal(profile().coins,0);
    assert.ok(profile().unlockedTools.includes('packet'));
    click(app,'view',{value:'mission'});
    click(app,'use-tool',{value:'packet'});
    assert.match(app.root.innerHTML,/Örnek trafik: 40, 100, 140/,'Açılan araç kullanılabilmeli');
  }
  click(app,'next');
}

const answers = [
  'if (istek > 100) { engelle(); } else { izinVer(); }',
  'for (let i = 0; i < 5; i++) { tara(i); }',
  'for (let i = 0; i < paketler.length; i++) { if (paketler[i] > 100) { engelle(i); } }',
  'for (let i = 0; i < oturumlar.length; i++) { if (oturumlar[i] == "yetkisiz") { karantinayaAl(i); } }',
  'for (let i = 0; i < izler.length; i++) { if (izler[i] == "eslesme") { kanitEkle(i); } } if (kanitSayisi >= 2) { bildir(); }'
];
for (let level=6;level<=10;level++) {
  app.listeners.input({target:{id:'code-input',value:answers[level-6]}});
  click(app,'run');
  assert.ok(profile().completed.includes(level), `Görev ${level} tamamlanmalı`);
  if(level<10)click(app,'next');
}
assert.equal(profile().coins,540);
assert.match(app.root.innerHTML,/Geceyi sen kazandın/);
click(app,'close-modal');
click(app,'level',{value:'1'});
click(app,'run');
assert.equal(profile().coins,540,'Aynı görev ikinci kez coin vermemeli');

app = createApp();
assert.match(app.root.innerHTML,/Deneme/,'Oturum yerel veriden geri yüklenmeli');
assert.equal(profile().completed.length,10);
assert.ok(profile().unlockedTools.includes('packet'));
click(app,'logout');
assert.match(app.root.innerHTML,/Vardiyaya giriş/);
app.listeners.submit({target:{id:'login-form',username:'Deneme',studentNumber:'12345'},preventDefault(){}});
assert.equal(profile().completed.length,10,'Çıkış yapıp tekrar girince ilerleme korunmalı');
console.log('Giriş, 10 görev, coin, araç açma, tekrar ve yerel kayıt akışı başarılı.');
