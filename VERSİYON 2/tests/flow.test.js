
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const storage = new Map();
function createApp() {
  let now=0, sequence=0;
  const timers=new Map(), listeners={}, windowListeners={}, documentListeners={};
  const root={innerHTML:'',addEventListener:(name,fn)=>{listeners[name]=fn;},querySelector:()=>null};
  const status={textContent:''}, error={textContent:''};
  const document={
    hidden:false, getElementById:id=>id==='app'?root:id==='announcer'?status:error,
    addEventListener:(name,fn)=>{documentListeners[name]=fn;},
    body:{appendChild(){}},elementFromPoint(){return null;}
  };
  class FormData { constructor(form){this.form=form;} get(key){return this.form[key];} }
  class LocalDate extends Date { static now(){return 1770000000000+now;} }
  const sandbox={
    console,document,FormData,Date:LocalDate,performance:{now:()=>now},navigator:{},location:{protocol:'file:'},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
    setTimeout(fn,ms=0){const id=++sequence;timers.set(id,{at:now+ms,fn});return id;},
    clearTimeout:id=>timers.delete(id), scrollTo(){},
    addEventListener:(name,fn)=>{windowListeners[name]=fn;}
  };
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  const fromBundle=process.argv.includes('--bundle');
  const base=path.join(__dirname,'..');
  const sources=fromBundle
    ? [...fs.readFileSync(path.join(base,'index.html'),'utf8').matchAll(/<script>\s*([\s\S]*?)<\/script>/g)].map(m=>m[1])
    : ['levels.js','interpreter.js','game.js'].map(file=>fs.readFileSync(path.join(base,'dist',file),'utf8'));
  assert.equal(sources.length,3);
  sources.forEach((source,i)=>vm.runInContext(source,sandbox,{filename:'game-'+i+'.js'}));
  return {
    root,listeners,document,
    visibility(hidden){document.hidden=hidden;documentListeners.visibilitychange();},
    advance(ms){
      const until=now+ms;
      while(timers.size){
        const [id,next]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
        if(next.at>until) break;
        now=next.at;timers.delete(id);next.fn();
      }
      now=until;
    }
  };
}
function click(app,action,data={}) {
  const button={disabled:false,dataset:{action,...data},closest(){return this;}};
  app.listeners.click({target:button});
}
const view=(app,value)=>click(app,'view',{value});
const pick=(app,board,value)=>click(app,'lab-block',{board,value});
const run=(app,board)=>click(app,'lab-run',{board});
const solve=(app,board,value)=>{pick(app,board,value); run(app,board);};
const profile=()=>JSON.parse(storage.get('gece-protokolu-v1'))['12345'];
const html=app=>app.root.innerHTML;

let app=createApp();
assert.match(html(app),/Telefona giriş yap/);
app.listeners.submit({target:{id:'login-form',username:'Deneme',studentNumber:'12345'},preventDefault(){}});
assert.match(html(app),/Ben N.O.V.A./);
app.advance(15000);
assert.equal(profile().incidentActive,false);
click(app,'tutorial-next');
for(const value of ['requests > limit','allowRequest();','state === "queued"','for (const request of requests)']){
  pick(app,'tutorial',value);click(app,'tutorial-next');
}
assert.equal(profile().tutorialDone,true);
assert.match(html(app),/data-value="bruteforce"[^>]*><span/);
view(app,'bruteforce');
assert.match(html(app),/Sistemler kilitli değil/);
solve(app,'recovery','i < codes.length');
assert.equal(profile().coins,0,'Ransomware yokken Brute Force çalışmamalı');
view(app,'home');
app.advance(6000);
app.visibility(true);
app.advance(18000);
assert.equal(profile().incidentActive,false,'Arka planda alarm sayacı durmalı');
app.visibility(false);
app.advance(3999);
assert.equal(profile().incidentActive,false);
app.advance(1);
assert.equal(profile().incidentActive,true);
view(app,'nexus');
assert.match(html(app),/Kesinti/);
assert.match(html(app),/Yetkili şirketler/);
assert.match(html(app),/nx-map-attack/);
assert.match(html(app),/holo-packet/);
assert.match(html(app),/simülasyon trafik haritası/);
assert.equal((html(app).match(/nx-meter-critical/g)||[]).length,2);
click(app,'nexus-tab',{value:'systems'});
assert.match(html(app),/Dosya bütünlüğü/);
assert.match(html(app),/Zaman aşımı/);
view(app,'incident');
assert.match(html(app),/1\.240\.000/);
click(app,'enable-cloudflare');
solve(app,'gate','gate.isOpen === false');
assert.equal(profile().gateClosed,false);
solve(app,'gate','gate.isOpen === true');
assert.equal(profile().gateClosed,true);
click(app,'traffic-record',{value:'bot'});
for(const value of ['packet.label.startsWith("bot")','block(packet)','allow(packet)']) click(app,'defense-block',{value});
click(app,'run-defense');
assert.equal(profile().incidentStage,2);
view(app,'shorts');
assert.match(html(app),/<video src="\.\/assets\/artemis\.mp4"/);
assert.match(html(app),/<video src="\.\/assets\/ay-evreleri\.mp4"/);
app.advance(10000);
assert.equal(profile().waveReady,true);
view(app,'incident');
for(let i=1;i<=3;i++) solve(app,'numbered','request.label === "bot'+i+'"');
solve(app,'wave','i < 3');
assert.equal(profile().incidentStage,2);
solve(app,'wave','i <= 3');
assert.equal(profile().incidentStage,3);
view(app,'incident');
assert.match(html(app),/42\.300/);
assert.doesNotMatch(html(app),/1\.510\.000/);
view(app,'nexus');
assert.match(html(app),/42\.300/);
assert.doesNotMatch(html(app),/1\.510\.000/);
view(app,'internal');
assert.match(html(app),/night-ops/);
solve(app,'story','session.approved === false');
assert.equal(profile().casePhase,'patrol');
solve(app,'story','i < sessions.length');
assert.equal(profile().internalSolved,true);
app.advance(3200);
view(app,'messages');
assert.match(html(app),/A Şirketı Destek/);
click(app,'phish-link');
assert.match(html(app),/SİSTEM ELE GEÇİRİLİYOR/);
app.advance(2000);
assert.match(html(app),/KATMAN 1 \/ 3/);
app.advance(18000);
assert.match(html(app),/Sinyal koptu/);
app.advance(1600);
assert.equal(profile().incidentStage,3,'Geri sayım ilerlemeyi silmemeli');
assert.equal(profile().ransomware,true,'Mini oyun başarısız olunca sistem şifrelenmeli');
click(app,'open-brute');
solve(app,'recovery','i < codes.length');
assert.equal(profile().ransomware,false);
assert.ok(Number.isFinite(profile().recoveryMs));
view(app,'messages');
assert.match(html(app),/NXS-472/);
click(app,'official-reject');
solve(app,'story','message.sender === "A" && message.code === "NXS-472"');
assert.equal(profile().officialVerified,true);
solve(app,'story','hasAnyLetter(node.name, "nme")');
assert.match(html(app),/Araya bir kayıt karıştı/);
click(app,'route-choice',{value:'isolate'});
solve(app,'story','node.name[1] === "e" && node.lag > 100');
view(app,'file');
click(app,'file-tab',{value:'trace'});
assert.match(html(app),/NX-4/);
view(app,'trace');
solve(app,'story','keys[file][i] === "NX-4"');
click(app,'file-report');
assert.match(html(app),/Delilleri eşleştir/);
click(app,'send-evidence');
assert.equal(profile().caseReported,false);
for(const [key,value] of Object.entries({alias:'Gece-07',ip:'192.0.2.203',session:'OT-17'})) {
  app.listeners.change({target:{dataset:{evidence:key},value}});
}
click(app,'send-evidence');
assert.equal(profile().caseReported,true);
click(app,'restore-next',{value:'web'});
assert.equal(profile().restoreStep,0);
for(const value of ['dns','api','web']) click(app,'restore-next',{value});
assert.equal(profile().restoreStep,3);
view(app,'store');
const previousCoins=profile().coins;
click(app,'install-tool',{value:'ip'});
click(app,'install-tool',{value:'ip'});
assert.deepEqual(profile().installedTools,['ip']);
assert.equal(profile().coins,previousCoins-100);
view(app,'home');
assert.equal((html(app).match(/class="app-icon /g)||[]).length,8);
assert.doesNotMatch(html(app),/Boş slot/);
assert.match(html(app),/Olay dosyası/);
assert.match(html(app),/IP Tarama/);
assert.equal(profile().learning.wave.wrong,1);
assert.ok(profile().caseLog.some(row=>row.value==='geri sayım doldu'));

click(app,'start-missions');
const drop={dataset:{slot:'0'},classList:{add(){},remove(){}},closest(){return this;},hasAttribute(){return false;}};
const ghost={classList:{add(){}},style:{},removeAttribute(){},remove(){}};
const block={dataset:{index:'0'},closest(){return this;},setPointerCapture(){},cloneNode(){return ghost;}};
app.document.elementFromPoint=()=>drop;
app.listeners.pointerdown({target:block,button:0,pointerId:7,clientX:10,clientY:10});
app.listeners.pointermove({pointerId:7,clientX:40,clientY:50,preventDefault(){}});
app.listeners.pointerup({type:'pointerup',pointerId:7});
assert.equal(profile().blocks['1'][0],'istek > 100');
app.advance(50);
const blockChoices=[[0],[0,1],[0,2],[0,2],[0,2]];
for(let i=1;i<=5;i++){
  if(i>1) for(const index of blockChoices[i-1]) click(app,'block',{index:String(index)});
  click(app,'run'); assert.ok(profile().completed.includes(i));
  click(app,'next');
}
click(app,'editor-mode',{value:'code'});
app.listeners.input({target:{id:'advanced-code',value:'if (requests > 100) { block(); } else { allow(); }'}});
click(app,'run');
assert.ok(profile().completed.includes(6));
app=createApp();
assert.match(html(app),/Deneme/);
assert.equal(profile().caseReported,true);
view(app,'settings');
click(app,'clear-data');
assert.match(html(app),/Kullanıcı verileri sıfırlansın mı/);
click(app,'reset-next');
click(app,'reset-confirm');
assert.match(html(app),/Telefona giriş yap/);
assert.equal(storage.has('gece-protokolu-v1'),false);

app.listeners.submit({target:{id:'login-form',username:'Deneme',studentNumber:'12345'},preventDefault(){}});
assert.match(html(app),/Öğreticiyi geç/);
click(app,'tutorial-next');
assert.match(html(app),/Öğreticiyi geç/);
click(app,'tutorial-skip');
assert.equal(profile().tutorialDone,true);
assert.doesNotMatch(html(app),/data-action="tutorial-skip"/);
app.advance(9999);
assert.equal(profile().incidentActive,false);
app.advance(1);
assert.equal(profile().incidentActive,true);
app=createApp();
assert.doesNotMatch(html(app),/data-action="tutorial-skip"/);

console.log('Giriş, eğitimi tamamlama ve geçme, iki trafik dalgası, iç tehdit, mesaj kararları, kurtarma, delil, blok ve kod akışları başarılı.');
