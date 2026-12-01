(function () {
  'use strict';
  const app = document.getElementById('app');
  const announcer = document.getElementById('announcer');
  const storageKey = 'gece-protokolu-v1';
  const activeKey = 'gece-protokolu-aktif-v1';
  let profiles = {};
  let activeId = null;
  let profile = null;
  let currentLevel = 1;
  let currentView = 'home';
  let selectedSlot = null;
  let hintVisible = false;
  let writingCode=false;
  let feedback = null;
  let overlay = null;
  let toolOutput = null;
  let storageAvailable = true;
  let drag = null;
  let suppressClick = false;
  let installPrompt = null;
  let bruteFeedback = null;
  let buddyOpen = false;
  let notificationVisible = '';
  let incidentTimer = null;
  let visibleSince = null;
  let smsTimer = null;
  let recoveryChoice = '';
  let defenseSelectedSlot = null;
  let tutorialStep = 0;
  let labPicks = {};
  let labResults = {};

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icon = (name, size = 20) => {
    const paths = {
      terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 8 4 4-4 4m6 0h4"/>',
      play:'<path d="m8 5 12 7-12 7Z"/>',
      message:'<path d="M4 5h16v12H9l-5 4Z"/><path d="M8 9h8M8 13h6"/>',
      settings:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
      shield:'<path d="M12 2 4 5v6c0 5 3.3 8.7 8 11 4.7-2.3 8-6 8-11V5l-8-3Z"/><path d="M8.5 12.2 11 14.7l4.8-5"/>',
      mission:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 17.5h7M17.5 14v7"/>',
      tools:'<path d="M14.5 6.5a5 5 0 0 0-6 6L3 18l3 3 5.5-5.5a5 5 0 0 0 6-6l-3 3-3-3 3-3Z"/>',
      file:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6M9 16h6"/>',
      radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m12 12 6-6M12 3v2M3 12h2M12 19v2M19 12h2"/>',
      wall:'<rect x="3" y="5" width="18" height="14"/><path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>',
      trace:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5M10 7v3l2 2"/>',
      lock:'<rect x="5" y="10" width="14" height="10" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2"/>'
    };
    return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name] || '')+'</svg>';
  };
  const brand = () => '<div class="brand"><span class="brand-mark">'+icon('shield',34)+'</span><div><div class="brand-name">NEXUS<span style="color:#83ae97">/</span>SEC</div><div class="brand-sub">GECE PROTOKOLÜ</div></div></div>';

  const tools = [
    {id:'packet',name:'Paket Analizörü',type:'TRAFİK ANALİZİ',price:60,icon:'radar',description:'Örnek trafik ölçümlerini analiz eder ve eşik değerlerini anlamana yardımcı olur.'},
    {id:'firewall',name:'Güvenlik Duvarı',type:'AĞ SAVUNMASI',price:120,icon:'wall',description:'Savunma kurallarını denetler ve koşula göre verilen kararları açıklar.'},
    {id:'trace',name:'İz Takipçisi',type:'ADLİ İNCELEME',price:180,icon:'trace',description:'Kurgusal olay kayıtlarını analiz eder ve liste tarama mantığını hatırlatır.'}
  ];

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) profiles = saved;
    activeId = localStorage.getItem(activeKey);
  } catch (_) { storageAvailable = false; }

  function normalizeProfile(p) {
    return {
      username:String(p.username || ''), studentNumber:String(p.studentNumber || ''),
      completed:Array.isArray(p.completed) ? p.completed.filter(n => Number.isInteger(n) && n >= 1 && n <= 10) : [],
      coins:Number.isFinite(p.coins) ? Math.max(0, p.coins) : 0,
      unlockedTools:Array.isArray(p.unlockedTools) ? p.unlockedTools.filter(id => tools.some(t => t.id === id)) : [],
      drafts:p.drafts&&typeof p.drafts==='object'?p.drafts:{},
      blocks:p.blocks && typeof p.blocks === 'object' ? p.blocks : {},
      currentLevel:Number.isInteger(p.currentLevel) ? Math.min(10, Math.max(1,p.currentLevel)) : 1,
      phishingSolved:Boolean(p.phishingSolved), ransomware:Boolean(p.ransomware),
      bruteCleared:Boolean(p.bruteCleared), smsRead:Boolean(p.smsRead),
      tutorialDone:Boolean(p.tutorialDone),
      clipActivity:p.clipActivity && typeof p.clipActivity==='object'?p.clipActivity:{},
      learning:p.learning&&typeof p.learning==='object'&&!Array.isArray(p.learning)?p.learning:{},
      caseLog:Array.isArray(p.caseLog)?p.caseLog:[],
      installedTools:Array.isArray(p.installedTools)?p.installedTools.filter(x=>x==='ip'):[],
      evidenceMatch:p.evidenceMatch&&typeof p.evidenceMatch==='object'?p.evidenceMatch:{},
      restoreStep:Number.isInteger(p.restoreStep)?Math.min(3,Math.max(0,p.restoreStep)):0,
      soundOn:Boolean(p.soundOn), recoveryMs:Number.isFinite(p.recoveryMs)?p.recoveryMs:null,
      recoveryAt:Number.isFinite(p.recoveryAt)?p.recoveryAt:null,
      waveReady:Boolean(p.waveReady), waveAt:Number.isFinite(p.waveAt)?p.waveAt:Date.now(),
      numberedRules:Number.isInteger(p.numberedRules)?Math.min(3,Math.max(0,p.numberedRules)):0,
      internalSolved:Boolean(p.internalSolved||p.smsReady), officialVerified:Boolean(p.officialVerified),
      officialRejected:Boolean(p.officialRejected), caseReported:Boolean(p.caseReported),
      casePhase:['once','patrol','verify','routes1','routes2','routes3','final'].includes(p.casePhase)?p.casePhase:p.smsReady?'verify':'once',
      activeMs:p.tutorialDone && Number.isFinite(p.activeMs)?Math.min(10000,Math.max(0,p.activeMs)):0, incidentNotified:Boolean(p.incidentNotified),
      incidentActive:Boolean(p.incidentActive), incidentStage:Number.isInteger(p.incidentStage)?Math.min(3,Math.max(0,p.incidentStage)):0,
      cloudflareEnabled:Boolean(p.cloudflareEnabled), gateClosed:Boolean(p.gateClosed)||p.incidentStage>=2,
      botFound:Boolean(p.botFound)||p.incidentStage>=2,
      smsReady:Boolean(p.smsReady)||Boolean(p.smsRead)||Boolean(p.phishingSolved)||Boolean(p.ransomware),
      defenseBlocks:p.defenseBlocks&&typeof p.defenseBlocks==='object'?p.defenseBlocks:{}
    };
  }
  if (activeId && profiles[activeId]) {
    profile = normalizeProfile(profiles[activeId]);
    profiles[activeId] = profile;
    currentLevel = Math.min(profile.currentLevel, Math.min(10,profile.completed.length + 1));
    currentView = 'home';
  }

  function save() {
    if (!profile || !activeId) return;
    profile.currentLevel = currentLevel;
    profiles[activeId] = profile;
    try {
      localStorage.setItem(storageKey, JSON.stringify(profiles));
      localStorage.setItem(activeKey, activeId);
      storageAvailable = true;
    } catch (_) { storageAvailable = false; }
  }
  function announce(message) { announcer.textContent = ''; setTimeout(() => { announcer.textContent = message; }, 30); }
  function showOverlay(content) { overlay = content; render(); }
  function navButton(id, label, symbol) { return '<button class="nav-button '+(currentView===id?'active':'')+'" data-action="view" data-value="'+id+'" '+(currentView===id?'aria-current="page"':'')+'>'+icon(symbol)+'<span>'+label+'</span></button>'; }
  function coins() { return '<div class="coin-display" aria-label="'+profile.coins+' coin"><span class="coin-icon">C</span><span>'+profile.coins+'</span><span class="tiny">coin</span></div>'; }
  function initials(name) { return name.trim().slice(0,2).toLocaleUpperCase('tr-TR'); }
  function unlockedLevel() {
    let next = 1;
    while (next < 10 && profile.completed.includes(next)) next++;
    return next;
  }

  function loginView(){
  return `<section class="phone-login"><div class="login-mark">${icon('shield',29)}</div><p class="eyebrow">NEXUS SECURITY</p><h1>Gece<br>Protokolü<span>.</span></h1><p class="login-story">Kişisel cihazına giriş yap.</p><form id="login-form" novalidate><label class="field"><span class="field-label">Kullanıcı adı</span><input name="username" autocomplete="off" maxlength="60" placeholder="Adın ve soyadın" required></label><label class="field"><span class="field-label">Okul numarası</span><input name="studentNumber" type="password" inputmode="numeric" maxlength="12" placeholder="Okul numaran" required></label><button class="button primary login-submit">Telefona giriş yap</button><p id="login-error" class="form-error" role="alert"></p></form><p class="local-note">${icon('lock',15)} Bilgilerin bu cihazda saklanır.</p></section>`;
}

  function shell(content) {
  const titles={home:'',nexus:'Nexus Security',shorts:'Zinstagram',incident:'Nexus Konsol',messages:'Mesajlar',settings:'Ayarlar',bruteforce:'Brute Force',mission:'Kodlama Atölyesi',arsenal:'Araçlar',file:'Operasyon Dosyası',trace:'İz Takibi',internal:'Nexus İç Ağ',store:'Araç mağazası',restore:'Hizmetleri geri aç',ip:'IP Bulucu',terminal:'Terminal'};
  const time=profile.incidentStage===3?'02:29':profile.incidentActive?'02:18':'02:17';
  const parent={incident:'nexus',mission:'nexus',arsenal:'nexus',file:'nexus',trace:'nexus',internal:'nexus'};
  const back=profile.ransomware?'home':parent[currentView]||'home';
  return `<div class="app-stage"><div class="phone-device ${profile.ransomware?'is-encrypted':''}" data-screen="${currentView}">
    <header class="phone-status"><time>${time}</time><span class="camera-pill" aria-hidden="true"></span><button class="status-settings" data-action="view" data-value="settings" ${profile.ransomware?'disabled':''} aria-label="Ayarları aç"><span aria-hidden="true">◔ ▰</span> <small>89%</small> ⚙</button></header>
    ${titles[currentView]?`<header class="phone-header"><button class="phone-back" data-action="view" data-value="${back}" aria-label="Geri">‹</button><div class="phone-title"><strong>${titles[currentView]}</strong></div>${coins()}</header>`:''}
    ${notificationView()}<main class="phone-screen">${storageAvailable?'':'<div class="storage-warning">Yerel kayıt kullanılamıyor.</div>'}${content}</main>
    ${buddyView()}<nav class="phone-nav" aria-label="Telefon kontrolleri"><button data-action="view" data-value="${back}" aria-label="Geri git">‹<span>Geri</span></button><button data-action="view" data-value="home">⌂<span>Ana ekran</span></button><button data-action="notifications">◉<span>Bildirimler</span></button></nav><div class="phone-indicator"></div>${modalView()}
  </div></div>`;
}

  function heroGraphic() {
    return '<div class="hero-graphic" aria-hidden="true"><svg viewBox="0 0 260 190" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#88b99d" stroke-opacity=".22"><circle cx="135" cy="94" r="72"/><circle cx="135" cy="94" r="53"/><circle cx="135" cy="94" r="33"/><path d="M25 94h220M135 0v190M55 30l160 130M55 160 215 30"/></g><path d="M6 122 31 122 43 110 56 117 72 86 84 99 96 70 109 83 120 60 131 78 144 48 156 80 170 65 184 90 199 80 215 102 232 95 260 95" fill="none" stroke="#a4cdb2" stroke-opacity=".85" stroke-width="1.5"/><circle cx="144" cy="48" r="4" fill="#c3ddca"/></svg><span class="hero-graphic-label">SİNYAL İZLEME // CANLI SİMÜLASYON</span></div>';
  }

  // Keep saved block values stable while displaying English JavaScript names.
  const codeNames={
    istek:'requests', engelle:'block', izinVer:'allow', tara:'scan', kimlik:'identity',
    gecersiz:'invalid', sicaklik:'temperature', uyar:'alert', yas:'age', devamEt:'continueSetup',
    bilgiVer:'showInfo', paketler:'packets', puanlar:'scores', puan:'score',
    kaydet:'saveRecord', kapilar:'ports', acik:'open', kapali:'closed', durum:'status',
    karantinayaAl:'quarantine', gecti:'pass', tekrarDene:'retry', liste:'list', incele:'inspect',
    oturumlar:'sessions', yetkisiz:'unauthorized', guvenli:'trusted', renkler:'colors',
    kirmizi:'red', isaretle:'mark', kanitEkle:'addEvidence', izler:'records', eslesme:'match',
    kanitSayisi:'evidenceCount', bildir:'report'
  };
  function englishCode(code) {
    return code.replace(/\b[A-Za-z]+\b/g,token=>Object.hasOwn(codeNames,token)?codeNames[token]:token);
  }
  const lessonNames=Object.fromEntries(Object.entries(codeNames).map(([oldName,newName])=>[newName,oldName]));
  function lessonCode(source) {
    return turkishCode(source,true).replace(/\b[A-Za-z]+\b/g,token=>Object.hasOwn(lessonNames,token)?lessonNames[token]:token);
  }
  function englishExamples(html) {
    return html.replace(/<code>(.*?)<\/code>/g,(_,code)=>'<code>'+turkishCode(englishCode(code))+'</code>');
  }

  function makeCodeBoard(level) {
    const selected = profile.blocks[level.id] || [];
    let result = '', last = 0;
    const regex = /\{\{(\d+)\}\}/g;
    let match;
    while ((match = regex.exec(level.code))) {
      result += esc(turkishCode(englishCode(level.code.slice(last,match.index))));
      const index = Number(match[1]), value = selected[index];
      result += '<button type="button" class="slot '+(value?'filled ':'')+(selectedSlot===index?'selected':'')+'" data-action="slot" data-slot="'+index+'" aria-label="'+(index+1)+'. alan: '+esc(value ? englishCode(value) : 'Boş kod alanı')+'">'+(value?esc(turkishCode(englishCode(value))):'<span class="slot-empty">▧ BLOK BIRAK</span>')+'</button>';
      last = regex.lastIndex;
    }
    return result + esc(turkishCode(englishCode(level.code.slice(last))));
  }

  function missionView() {
    const level = LEVELS[currentLevel-1];
    const completed = profile.completed.includes(currentLevel);
    const selection = LEVELS.map(l => '<option value="'+l.id+'" '+(l.id===currentLevel?'selected':'')+' '+(l.id>unlockedLevel()?'disabled':'')+'>'+String(l.id).padStart(2,'0')+' / '+esc(l.short)+(profile.completed.includes(l.id)?' ✓':l.id>unlockedLevel()?' · kilitli':'')+'</option>').join('');
    const blockEditor = '<p class="editor-instruction">Blokları sürükle veya dokun. Dolu bir alanı temizlemek için üzerine dokun.</p><div class="code-board"><pre class="code-lines">'+makeCodeBoard(level)+'</pre></div><div class="palette terminal-palette">'+level.options.map((value,i)=>'<button type="button" class="code-block" data-action="block" data-index="'+i+'">'+esc(turkishCode(englishCode(value)))+'</button>').join('')+'</div>';
    const canWrite=level.mode==='code';
    const modeButtons=canWrite?'<div class="editor-mode"><button class="button ghost" data-action="editor-mode" data-value="blocks" aria-pressed="'+!writingCode+'">Bloklar</button><button class="button ghost" data-action="editor-mode" data-value="code" aria-pressed="'+writingCode+'">Kod yaz</button></div>':'';
    const editor=modeButtons+(canWrite&&writingCode?'<label for="advanced-code">Boş koşulları tamamla</label><textarea id="advanced-code" class="code-textarea" spellcheck="false" autocapitalize="off">'+esc(profile.drafts[level.id]??turkishCode(englishCode(level.initial)))+'</textarea>':blockEditor);
    let notes = ['<span class="status-dot"></span> Simülasyon ortamı hazır.', '<span class="status-dot"></span> Görev verileri yüklendi.'];
    if (profile.unlockedTools.includes('packet')) notes.push('<span class="status-dot"></span> Paket Analizörü: trafik izleniyor.');
    if (profile.unlockedTools.includes('firewall')) notes.push('<span class="status-dot"></span> Güvenlik Duvarı: kurallar izleniyor.');
    if (profile.unlockedTools.includes('trace')) notes.push('<span class="status-dot"></span> İz Takipçisi: olay kayıtları hazır.');
    return '<div class="page-topline"><div class="breadcrumbs">OPERASYON MERKEZİ <span> / </span> <strong>GÖREV '+String(level.id).padStart(2,'0')+'</strong></div><div class="session-status"><span class="status-dot"></span> SİSTEM AKTİF</div></div>'+
      '<div class="level-picker"><label for="level-select">GÖREV SEÇ</label><select id="level-select" aria-label="Görev seç">'+selection+'</select></div>'+
      '<section class="mission-hero"><div class="hero-copy"><div class="eyebrow">GÖREV '+String(level.id).padStart(2,'0')+' / 10 &nbsp; · &nbsp; '+esc(level.phase)+'</div><h1>'+esc(level.title)+'</h1><p>'+esc(level.story)+'</p></div>'+heroGraphic()+'</section>'+
      '<div class="mission-strip"><div class="mission-stat">DURUM <strong>'+(completed?'TAMAMLANDI':'DEVAM EDİYOR')+'</strong></div><div class="mission-stat">MOD <strong>BLOK KODLAMA</strong></div><div class="mission-stat">ÖDÜL <strong>+60 COIN</strong></div><div class="mission-stat">İLERLEME <strong>'+profile.completed.length+' / 10</strong></div></div>'+
      '<div class="work-grid"><div class="work-primary"><section class="panel"><div class="panel-head"><div class="panel-title"><span class="status-dot"></span> GÖREV BRİFİNGİ</div><span class="panel-number">DOSYA / '+String(level.id).padStart(2,'0')+'</span></div><div class="panel-content"><h2 class="task-title">Sıradaki adım</h2><p class="task-text">'+englishExamples(level.task)+'</p><div class="objective-row"><span class="objective-icon">⌁</span><p><strong>HEDEF</strong>'+englishExamples(level.objective)+'</p></div></div></section>'+
      '<section class="panel"><div class="panel-head"><div class="panel-title"><span style="color:#9bcaad">&gt;_</span> KOD ATÖLYESİ</div><span class="panel-number">JAVASCRIPT</span></div><div class="editor-bar"><span>defense_rule.js</span><span>YEREL ORTAM</span></div><div class="editor-content">'+editor+'</div><div class="editor-actions"><div class="action-group"><button class="button primary" data-action="run"><span class="button-icon">▶</span> SİMÜLASYONU ÇALIŞTIR</button><button class="button ghost" data-action="reset">SIFIRLA</button></div><button class="button secondary" data-action="hint">'+(hintVisible?'İPUCUNU GİZLE':'İPUCU GÖSTER')+'</button></div>'+
      (hintVisible?'<div class="hint-box"><strong>İPUCU / '+String(level.id).padStart(2,'0')+'</strong>'+englishExamples(level.hint)+'</div>':'')+
      (feedback?'<div class="feedback '+(feedback.ok?'success':'')+'" role="status"><strong>'+(feedback.ok?'✓ SAVUNMA BAŞARILI':'! BİR DAHA DENE')+'</strong>'+esc(feedback.message)+'</div>':'')+
      ((completed && currentLevel<10)?'<div class="next-row"><button class="button secondary" data-action="next">SONRAKİ GÖREVE GEÇ</button></div>':'')+
      ((completed && currentLevel===10)?'<div class="next-row"><button class="button secondary" data-action="finale">OPERASYON SONUCUNU GÖR</button></div>':'')+'</section></div>'+
      '<aside class="work-side"><section class="panel"><div class="panel-head"><div class="panel-title">KISA NOT</div><span class="panel-number">ÖĞREN / </span></div><div class="panel-content"><div class="lesson-heading"><span class="lesson-icon">{ }</span><div><h3>'+esc(level.lessonTitle)+'</h3><span>KODLAMA TEMELİ</span></div></div><p class="lesson-text">'+englishExamples(level.lesson)+'</p><pre class="example-code">'+esc(turkishCode(englishCode(level.example)))+'</pre></div></section>'+
      '<section class="panel"><div class="panel-head"><div class="panel-title">İSTİHBARAT NOTLARI</div><span class="panel-number">0'+level.intel.length+' KAYIT</span></div><div class="panel-content"><ul class="intel-list">'+level.intel.map(x=>'<li>'+englishExamples(x)+'</li>').join('')+'</ul></div></section>'+
      (profile.unlockedTools.length?'<section class="panel"><div class="panel-head"><div class="panel-title">ARAÇ KONSOLU</div><span class="panel-number">AKTİF</span></div><div class="panel-content"><p class="tool-console-intro">Bir aracı çalıştırarak sanal analiz notunu görüntüle.</p><div class="tool-console-actions">'+tools.filter(t=>profile.unlockedTools.includes(t.id)).map(t=>'<button class="button secondary" data-action="use-tool" data-value="'+t.id+'">'+esc(t.name)+'</button>').join('')+'</div>'+(toolOutput?'<div class="tool-result" role="status"><strong>'+esc(toolOutput.title)+'</strong>'+esc(toolOutput.message)+'</div>':'')+'</div></section>':'')+
      '<section class="panel"><div class="panel-head"><div class="panel-title">SİSTEM GÜNLÜĞÜ</div><span class="panel-number">YEREL</span></div><div class="panel-content">'+notes.map((n,i)=>'<div class="log-line"><span>['+String(i+1).padStart(2,'0')+']</span><span>'+n+'</span></div>').join('')+'</div></section></aside></div><p class="safety-line">BU BİR EĞİTİM SİMÜLASYONUDUR. GERÇEK SİSTEMLERE VE AĞLARA BAĞLANMAZ.</p>';
  }

  function arsenalView() {
    return '<div class="page-topline"><div class="breadcrumbs">OPERASYON MERKEZİ / <strong>ARAÇLARIM</strong></div><div class="session-status"><span class="status-dot"></span> ENVANTER</div></div><div class="section-heading"><div><div class="eyebrow">OPERASYON EKİPMANLARI</div><h1>Araçlarını geliştir.</h1><p>Görevlerden kazandığın coinlerle sanal araçların kilidini aç.</p></div>'+coins()+'</div><div class="tool-grid">'+tools.map(tool=>{
      const owned=profile.unlockedTools.includes(tool.id), canBuy=profile.coins>=tool.price;
      return '<article class="tool-card '+(owned?'owned':'')+'"><div class="tool-top"><span class="tool-icon">'+icon(tool.icon,24)+'</span><span class="tag '+(owned?'owned':'')+'">'+(owned?'KİLİDİ AÇIK':'KİLİTLİ')+'</span></div><h2>'+esc(tool.name)+'</h2><div class="tiny">'+esc(tool.type)+'</div><p>'+esc(tool.description)+'</p>'+(owned?'<button class="button secondary" disabled>✓ ENVANTERDE</button>':'<button class="button '+(canBuy?'primary':'ghost')+'" data-action="buy" data-value="'+tool.id+'" '+(!canBuy?'disabled':'')+'>'+(canBuy?'KİLİDİ AÇ':'YETERSİZ COIN')+' / '+tool.price+' COIN</button>')+'</article>';
    }).join('')+'</div><p class="tool-footnote">Açılan araçları görev ekranındaki araç konsolunda kullanabilirsin. Görevleri tamamlamak için araç satın almak zorunlu değildir.</p>';
  }

  const candidatePasswords = ['KAPI-104','NEXUS-27','YILDIZ-818','KIRMIZI-51','GUVEN-004','DALGA-909','GECE-113','KILIT-72','SINYAL-300','ROBOT-18'];

  function homeView(){
  const locked=profile.ransomware;
  const apps=[
    ['nexus','shield','Nexus','red'],['shorts','play','Zinstagram','yellow'],
    ['messages','message','Mesajlar','green'],['settings','settings','Ayarlar','gray'],
    ['bruteforce','lock','Brute Force','yellow'],
    ...slotTools.filter(tool=>profile.installedTools.includes(tool.id)).map(tool=>[tool.id,tool.icon,tool.name,tool.color]),
    ['terminal','terminal','Terminal','green'],...(profile.officialVerified?[['file','file','Olay dosyası','yellow']]:[])
  ];
  if(apps.length<8) apps.push(['empty','','Boş slot','gray']);
  const time=profile.incidentStage===3?'02:29':profile.incidentActive?'02:18':'02:17';
  const tiles=apps.map(([view,glyph,label,tone])=>view==='empty'
    ? '<button class="app-icon empty-app" data-action="view" data-value="store"><span class="app-glyph gray">+</span><strong>Boş slot</strong></button>'
    : `<button class="app-icon ${locked?'is-locked':''} ${view==='bruteforce'&&!locked?'is-standby':''}" data-action="view" data-value="${view}" ${locked&&view!=='bruteforce'?'disabled':''}><span class="app-glyph ${tone}">${icon(glyph,25)}${view==='messages'&&profile.smsReady&&!profile.phishingSolved?'<i>1</i>':''}</span><strong>${label}</strong></button>`).join('');
  return `<section class="home-screen"><div class="home-welcome"><p class="home-date">Salı, 1 Aralık</p><time class="home-clock">${time}</time><h1>İyi geceler, ${esc(profile.username.split(/\s+/)[0])}.</h1></div><div class="home-apps">${locked?'<div class="home-notice">Dosyalar kilitlendi. Kurtarma uygulaması açık.</div>':''}<div class="app-grid">${tiles}</div>${installPrompt?'<button class="install-pwa" data-action="install-pwa">Ana ekrana yükle</button>':''}</div></section>`;
}


  let nexusTab='mission';

  function nexusBrief(live) {
    if(profile.restoreStep===3) return ['Vardiya tamamlandı','DNS, uygulama ve web yeniden çalışıyor. Olay özetine bakabilirsin.','Dosyayı aç','file','clear','Hizmetler açık'];
    if(profile.caseReported) return ['Hizmetleri sırayla aç','Önce DNS, sonra uygulama. Web trafiğini en son aç.','Hizmet sırasına geç','restore','warn','Kurtarma'];
    if(profile.officialVerified) return ['İzleri birleştir','Kayıtları karşılaştır ve olay dosyasını tamamla.','İz takibine geç','trace','warn','İnceleme'];
    if(profile.incidentStage===3&&profile.internalSolved) return ['Göndereni kontrol et','Gelen mesajdaki adı ve kodu vardiya dosyasıyla karşılaştır.','Mesajları aç','messages','warn','Doğrulama'];
    if(profile.incidentStage===3) return ['Nexus iç ağında uyarı','A Şirketi toparlandı. Nexus kayıtlarında tanımadığımız bir yetkili hesap var.','Oturumları incele','internal','alert','İç ağ uyarısı'];
    if(profile.incidentStage===2&&!profile.waveReady) return ['İlk dalga durdu','Site tekrar yanıt veriyor. Yeni bir alarm gelirse seni haber vereceğiz.','Zinstagram’a geç','shorts','clear','Site erişilebilir'];
    if(live.stage===2) return ['Botlar isim değiştirdi','Kayıtlardaki bot adları numaralı. Bu kez döngüyle sırayla kontrol et.','İkinci dalgayı incele','incident','alert','İkinci dalga'];
    if(live.stage===1) return ['Savunma kuralını kur','Konsolda tekrarlanan kullanıcı adını bul. Güvenli istekler geçebilsin.','Savunmaya devam et','incident','warn','Koruma devrede'];
    if(live.stage===0) return ['A Şirketi yanıt vermiyor','İstekler bir anda arttı. Trafik ekranını açıp yükün nereden geldiğine bak.','Trafiği incele','incident','alert','Kesinti'];
    return ['Gece vardiyası','A Şirketi’nin sitesi açık. Trafik grafiğine bakıp olağan yükü öğren.','Trafiğe bak','incident','clear','Sistemler normal'];
  }

  function nexusView() {
    const live=getTraffic();
    const fault=live.stage>=0&&live.stage<3;
    const maintenance=profile.caseReported&&profile.restoreStep<3;
    const [title,lead,action,target,tone,status]=nexusBrief(live);
    const format=n=>n.toLocaleString('tr-TR');
    const sections=[
      ['Web sitesi',fault?'Erişim sınırlı':maintenance?'Kapalı':'Çevrimiçi','Ziyaretçilerin açtığı sayfa · web-01.a-sirketi.example'],
      ['Uygulama',fault?live.latency:maintenance&&profile.restoreStep<2?'Kontrol bekliyor':live.latency,'Sipariş ve hesap işlemlerini yöneten servis · api-01'],
      ['DNS',maintenance&&profile.restoreStep<1?'Doğrulama bekliyor':'18 ms','Site adını IP adresine çevirir · a-sirketi.example / 203.0.113.53'],
      ['Dosya bütünlüğü','248 / 248 doğrulandı','Dosyaların değişip değişmediği kontrol edilir · SHA-256'],
      ['Depo','128,4 GB / %64 dolu','Arşiv ve uygulama dosyaları · AES-256 ile şifreli'],
      ['Yedekler','3 / 3 hazır','Bir sorun olursa dosyaların geri alınabileceği kopyalar · son kayıt 02:10']
    ];
    const nav='<nav class="nexus-tabs" aria-label="Nexus bölümleri">'+[['mission','Görev'],['systems','Sistemler']].map(([id,label])=>
      '<button type="button" data-action="nexus-tab" data-value="'+id+'" aria-pressed="'+(nexusTab===id)+'">'+label+'</button>').join('')+'</nav>';
    const details='<section class="nx-systems"><h2>Sistem durumu</h2>'+sections.map(([label,value,desc])=>
      '<details><summary><span>'+label+'</span><strong>'+value+'</strong></summary><p>'+desc+'</p></details>').join('')+'</section>';
    const tasks=[
      ['Trafik','İstek ve filtre kayıtları','radar','incident'],
      ['Terminal','Kayıtları ve komut geçmişini aç','terminal','terminal'],
      ['Dosyalar','Doğrulama fişi ve deliller','file','file'],
      ['Araçlar','Savunma araçlarını incele','tools','arsenal']
    ];
    const quick='<div class="nx-quick">'+tasks.map(([name,subtitle,glyph,dest])=>
      '<button data-action="view" data-value="'+dest+'"><span class="nx-quick-icon">'+icon(glyph,19)+'</span><span><strong>'+name+'</strong><small>'+subtitle+'</small></span></button>').join('')+'</div>';
    const bars=live.series.map(value=>'<i style="--nexus-bar:'+value+'%"></i>').join('');
    const trafficCritical=live.stage>=0&&live.stage<3&&live.incoming>=1000000;
    const loadCritical=live.load>=85;
    const meters='<section class="nx-metrics" aria-label="A Şirketi trafik özeti"><div class="nx-meter '+(trafficCritical?'nx-meter-critical':'')+'"><span>Gelen istek</span><strong>'+format(live.incoming)+'</strong><small>'+(trafficCritical?'Kritik trafik · dakikada':'Dakikada')+'</small><div class="nx-meter-chart" aria-hidden="true">'+bars+'</div></div><div class="nx-meter '+(loadCritical?'nx-meter-critical':'')+'"><span>Sunucu yükü</span><strong>%'+live.load+'</strong><meter min="0" max="100" value="'+live.load+'" aria-label="Sunucu yükü"></meter><small>'+(loadCritical?'Kritik yük · ':'')+live.latency+'</small></div></section>';
    const body=nexusTab==='systems'?details:meters+'<section class="nx-access"><h2>Çalışma alanı</h2>'+quick+'</section>';
    const holoState=fault?(live.stage===2?'DALGA 2 · DDoS':live.stage===1?(profile.gateClosed?'KAPI KAPALI':'FİLTRE DEVREDE'):'CANLI DDoS'):'KÜRESEL AĞ';
    const holoRate=format(Math.max(120,Math.round(live.incoming/60)))+' pkt/sn';
    const holoBottomLeft=fault
      ?'<span class="nx-holo-legend"><i><b class="is-atk"></b>Saldırı</i><i><b class="is-blk"></b>Filtrelenen</i><i><b class="is-ok"></b>Normal</i></span>'
      :'<span class="nx-holo-meta">TR-IST-01 · 39.9°N 32.8°E</span>';
    const phaseSteps=[
      ['Dalga 1',profile.incidentStage>=2],
      ['Dalga 2',profile.incidentStage>=3],
      ['İç Ağ',profile.internalSolved],
      ['Doğrulama',profile.officialVerified],
      ['İz Takibi',profile.caseReported],
      ['Kurtarma',profile.restoreStep===3]
    ];
    const donePhases=phaseSteps.filter(([,ok])=>ok).length;
    const activeIdx=Math.min(phaseSteps.length-1,donePhases);
    const phaseBar='<section class="nx-phases" aria-label="Operasyon ilerleme aşamaları"><div class="nx-phases-head"><span>OPERASYON AŞAMASI</span><strong>'+donePhases+' / '+phaseSteps.length+' · '+phaseSteps[activeIdx][0]+'</strong></div><div class="nx-phases-track">'+phaseSteps.map(([label,ok],idx)=>'<span class="nx-phase-step '+(ok?'is-done':idx===activeIdx&&profile.incidentActive?'is-active':'')+'"><i></i><small>'+label+'</small></span>').join('')+'</div></section>';
    return '<section class="app-content nexus-redesign" data-tone="'+tone+'">'+
      '<header class="nx-heading"><div><p>A ŞİRKETİ</p><h1>Görev merkezi</h1></div><span class="nx-status"><i aria-hidden="true"></i>'+status+'</span></header>'+
      '<div class="nx-map-shell">'+
      '<button type="button" class="nx-map '+(fault?'nx-map-attack':'')+' nx-map-stage-'+live.stage+'" data-stage="'+live.stage+'" data-incoming="'+live.incoming+'" data-blocked="'+live.blocked+'" data-load="'+live.load+'" data-action="view" data-value="'+target+'" aria-label="'+esc(action)+' · A Şirketi simülasyon trafik haritası">'+
      '<span class="nx-holo-hud nx-holo-top" aria-hidden="true"><span class="nx-holo-label"><i class="nx-holo-dot"></i>'+holoState+' · <span data-holo-rate>'+holoRate+'</span></span></span>'+
      '<canvas class="nx-earth-canvas" width="420" height="240" aria-hidden="true"></canvas>'+
      '<svg class="nx-map-svg" viewBox="0 0 360 280" aria-hidden="true" focusable="false"><defs><clipPath id="nx-map-clip"><circle cx="180" cy="140" r="118"/></clipPath><radialGradient id="nx-ocean" cx="38%" cy="28%"><stop stop-color="#19232c"/><stop offset="1" stop-color="#0b0f14"/></radialGradient><path id="nx-continents" d="M7 65l18-10 15 3 9 9 17 2 3 11-11 7-7 12-11-2-5-11-15-4-12-9zm38 34 15 1 12 11 3 13-7 13-5 22-9 8-4-16-9-15-5-18zM101 51l15-8 12 5-1 7 13 6 2 10-9 7-12-2-5 7-13-4-5-10-10-6zm11 40 16-4 11 8 8 16-7 13-8 21-10 9-7-18-8-14-4-16zm34-42 25-8 14 5 13-2 19 9 19 13-6 8-18-1-10 9-16-2-8 9-17-6-7-12-13-5zm36 55 15-5 15 6 6 11-11 9-15-3-11-9zM245 65l18-10 15 3 9 9 17 2 3 11-11 7-7 12-11-2-5-11-15-4-12-9zm38 34 15 1 12 11 3 13-7 13-5 22-9 8-4-16-9-15-5-18z"/></defs><circle cx="180" cy="140" r="118" fill="url(#nx-ocean)" stroke="#2e3b48"/><g clip-path="url(#nx-map-clip)"><g class="nx-map-land"><use href="#nx-continents"/><use href="#nx-continents" x="-238"/><use href="#nx-continents" x="238"/></g><g class="nx-map-grid"><ellipse cx="180" cy="140" rx="38" ry="118"/><ellipse cx="180" cy="140" rx="76" ry="118"/><ellipse cx="180" cy="140" rx="104" ry="118"/><ellipse cx="180" cy="140" rx="118" ry="37"/><ellipse cx="180" cy="140" rx="118" ry="76"/><path d="M62 140h236M180 22v236"/></g><g class="nx-map-traffic"><path class="flow f1" d="M90 100 Q130 38 196 124"/><path class="flow f2" d="M270 87 Q236 56 196 124"/><path class="flow f3" d="M104 189 Q132 113 196 124"/><path class="flow f4" d="M258 197 Q235 112 196 124"/><path class="flow f5" d="M171 49 Q215 58 196 124"/><g class="holo-packets"><circle class="holo-packet packet-one" r="2"/><circle class="holo-packet packet-two" r="2"/><circle class="holo-packet packet-three" r="2"/><circle class="holo-packet packet-four" r="2"/><circle class="holo-packet packet-five" r="2"/></g><circle class="map-destination" cx="196" cy="124" r="3"/></g></g></svg>'+
      '<span class="nx-holo-hud nx-holo-bottom" aria-hidden="true">'+holoBottomLeft+'<span class="nx-holo-meta">3B · Sürükle</span></span></button>'+
      '<button type="button" class="nx-holo-ctrl" data-holo-toggle aria-pressed="true" aria-label="3B dünya animasyonunu duraklat">Duraklat</button>'+
      '</div>'+
      phaseBar+
      '<section class="nx-companies" aria-label="Yetkili şirketler"><div><span>YETKİLİ ŞİRKETLER</span><strong>A Şirketi</strong><small>Aktif görev · '+(fault?'İnceleme gerekiyor':'İzleniyor')+'</small></div><button type="button" data-action="nexus-tab" data-value="systems" aria-label="A Şirketi sistemlerini görüntüle">Görüntüle</button></section>'+nav+body+(profile.restoreStep===3?'<button class="nx-workshop" data-action="start-missions">Kodlama atölyesi (10 Ek Görev)</button>':'')+'</section>';
  }

  function shortsView() {
    const clips=[
      ['artemis.mp4','Artemis','Ay yolculuğundan kısa bir kesit.'],
      ['ay-evreleri.mp4','Ay’ın evreleri','Ay’ın görünüşü zamanla nasıl değişiyor?']
    ];
    return '<section class="shorts-app" aria-label="Zingstagram"><div class="shorts-feed" tabindex="0" aria-label="Kısa videolar">'+clips.map(([file,title,body],index)=>{
      const activity=profile.clipActivity[file]||{};
      const comments=activity.comments||[];
      return `<article class="short-video" data-clip="${file}"><video src="./assets/${file}" muted playsinline loop preload="${index?'metadata':'auto'}" aria-label="${title}"></video>
        <button type="button" class="clip-toggle" aria-label="Videoyu oynat"><span aria-hidden="true">▶</span></button>
        <div class="clip-caption"><span class="clip-channel">${index+1} / ${clips.length} · YÖRÜNGE GÜNLÜĞÜ</span><strong>${title}</strong><p>${body}</p><a href="./assets/${file}" target="_blank" rel="noopener" hidden>Videoyu ayrı aç</a></div>
        <div class="clip-actions">
          <button type="button" class="clip-like" aria-pressed="${Boolean(activity.liked)}"><span class="clip-action-icon" aria-hidden="true">♥</span><span>Beğen</span><small>${activity.liked?1:0}</small></button>
          <button type="button" class="clip-comment" aria-expanded="false"><span class="clip-action-icon">${icon('message',22)}</span><span>Yorum</span><small>${comments.length}</small></button>
          <button type="button" class="clip-share" aria-expanded="false"><span class="clip-action-icon" aria-hidden="true">↗</span><span>Paylaş</span></button>
        </div>
        <section class="clip-comments" aria-label="Yorumlar" hidden>
          <header><strong>Yorumlar</strong><button type="button" class="clip-close" aria-label="Yorumları kapat">×</button></header>
          <div class="clip-comment-list" aria-live="polite">${comments.length?comments.map(comment=>`<p>${esc(comment)}</p>`).join(''):'<p>Henüz yorum yok.</p>'}</div>
          <form><input name="comment" aria-label="Yorumun" placeholder="Yorum yaz…" maxlength="240" required><button type="submit">Gönder</button></form>
        </section>
        <section class="clip-comments clip-share-sheet" aria-label="Videoyu paylaş" hidden>
          <header><strong>Videoyu paylaş</strong><button type="button" class="clip-close" aria-label="Paylaşımı kapat">×</button></header>
          <p role="status">Bu içerik paylaşılamaz</p>
        </section></article>`;
    }).join('')+'</div></section>';
  }

  function mountClipActions(card, feed) {
    const activity=profile.clipActivity[card.dataset.clip] ||= {liked:false,comments:[]};
    const like=card.querySelector('.clip-like');
    const comment=card.querySelector('.clip-comment');
    const sheet=card.querySelector('.clip-comments');
    const share=card.querySelector('.clip-share');
    const shareSheet=card.querySelector('.clip-share-sheet');
    const list=sheet.querySelector('.clip-comment-list');
    const input=sheet.querySelector('input');
    const setOpen=(panel,trigger,open)=>{
      sheet.hidden=panel!==sheet||!open;
      shareSheet.hidden=panel!==shareSheet||!open;
      feed.classList.toggle('comments-open',open);
      comment.setAttribute('aria-expanded',String(!sheet.hidden));
      share.setAttribute('aria-expanded',String(!shareSheet.hidden));
      (open?panel.querySelector('.clip-close'):trigger).focus({preventScroll:true});
    };
    like.addEventListener('click',()=>{
      activity.liked=!activity.liked;
      like.setAttribute('aria-pressed',String(activity.liked));
      like.querySelector('small').textContent=activity.liked?1:0;
      save();
    });
    for(const [trigger,panel] of [[comment,sheet],[share,shareSheet]]){
      trigger.addEventListener('click',()=>setOpen(panel,trigger,panel.hidden));
      panel.querySelector('.clip-close').addEventListener('click',()=>setOpen(panel,trigger,false));
      panel.addEventListener('keydown',event=>{if(event.key==='Escape')setOpen(panel,trigger,false);});
    }
    sheet.querySelector('form').addEventListener('submit',event=>{
      event.preventDefault();
      const value=input.value.trim();
      if(!value)return;
      if(!activity.comments.length) list.replaceChildren();
      activity.comments.push(value);
      const item=document.createElement('p');
      item.textContent=value;
      list.append(item);
      item.scrollIntoView({block:'nearest'});
      comment.querySelector('small').textContent=activity.comments.length;
      input.value='';
      save();
    });
  }

  let syncClips;
  function mountClips(feed) {
    const videos=[...feed.querySelectorAll('video')];
    let active, paused=false;
    syncClips=()=>{
      const index=Math.round(feed.scrollTop/Math.max(1,feed.clientHeight));
      const next=videos[index];
      if(active!==next){ active?.pause(); active=next; paused=false; }
      if(!active) return;
      if(document.hidden || paused) active.pause();
      else if(active.paused && !active.error) active.play().catch(()=>{});
    };
    for(const video of videos){
      mountClipActions(video.parentElement,feed);
      const toggle=video.parentElement.querySelector('.clip-toggle');
      const update=()=>{
        toggle.setAttribute('aria-label',video.paused?'Videoyu oynat':'Videoyu duraklat');
        toggle.firstElementChild.hidden=!video.paused;
      };
      video.addEventListener('play',update);
      video.addEventListener('pause',update);
      video.addEventListener('error',()=>{
        toggle.hidden=true;
        video.parentElement.querySelector('a').hidden=false;
      });
      toggle.addEventListener('click',()=>{
        if(video!==active) return;
        paused=!video.paused;
        syncClips();
      });
    }
    feed.addEventListener('scroll',syncClips,{passive:true});
    syncClips();
  }

  const tutorialLessons = [
    {title:'Ben N.O.V.A.', description:'Bu senin telefonun. Nexus kontrol panelinde A Şirketi’nin sunucularını, yedeklerini, dosya bütünlüğünü ve trafiğini görebilirsin. Terminal’de komutları bloklarla çalıştırır, IP Bulucu’da envanteri tararsın. Önce dört kısa kod alıştırması yapalım.',next:'İlk alıştırma'},
    {title:'if',description:'Koşul doğruysa süslü parantez içindeki işlem çalışır. Yalnızca trafik sınırı geçince uyarı ver.',before:'if (',after:') {\n  alert();\n}',choices:['requests > limit','requests < limit'],expected:'requests > limit',hint:'Trafik sınırdan büyükse > kullanılır.',next:'Koşulu kontrol et'},
    {title:'if / else',description:'Koşul doğruysa ilk yol çalışır. Koşul yanlışsa else çalışır. Normal isteğe izin veren bloğu seç.',before:'if (isBot) {\n  blockRequest();\n} else {\n  ',after:'\n}',choices:['allowRequest();','blockRequest();'],expected:'allowRequest();',hint:'Normal istek geldiğinde allowRequest() çağrılır.',next:'İki yolu kontrol et'},
    {title:'else if',description:'İlk koşul yanlışsa ikinciyi kontrol eder. Sırada bekleyen bir isteği yeniden denemeye gönder.',before:'if (state === "blocked") {\n  stop();\n} else if (',after:') {\n  retry();\n}',choices:['state === "queued"','state === "blocked"'],expected:'state === "queued"',hint:'İkinci durum queued, yani beklemede.',next:'Devam et'},
    {title:'for',description:'Döngü, listedeki her öğe için aynı işlemi bir kez yapar. Tüm istekleri sırayla incele.',before:'',after:' {\n  inspect(request);\n}',choices:['for (const request of requests)','if (requests.length === 1)'],expected:'for (const request of requests)',hint:'Listedeki her istek için çalışan for bloğunu seç.',next:'Eğitimi bitir'}
  ];

  const companyInventory = [
    {host:'web-01',address:'192.0.2.24',role:'Web sunucusu'},
    {host:'api-01',address:'198.51.100.24',role:'Uygulama sunucusu'},
    {host:'dns-01',address:'203.0.113.53',role:'DNS'}
  ];

  function labCode(board, before, after, choices, {runLabel='Çalıştır',showRun=true}={}) {
    const chosen=labPicks[board];
    const result=labResults[board];
    return `<div class="lab-code">
      <pre class="terminal-code"><code>${esc(turkishCode(before))}</code><button class="slot lab-slot ${chosen?'filled':''}" data-action="lab-slot" data-board="${board}" aria-label="${chosen?'Bloğu kaldır: '+esc(chosen):'Kod bloğu yerleştir'}">${esc(chosen?turkishCode(chosen):'▧ BLOK BIRAK')}</button><code>${esc(turkishCode(after))}</code></pre>
      <div class="palette terminal-palette">${choices.map(choice=>`<button class="code-block" data-action="lab-block" data-board="${board}" data-value="${esc(choice)}" aria-pressed="${chosen===choice}">${esc(turkishCode(choice))}</button>`).join('')}</div>
      ${showRun?`<button class="button primary terminal-run" data-action="lab-run" data-board="${board}">${runLabel}</button>`:''}
      ${result?`<pre class="terminal-output ${result.ok?'':'terminal-error'}" role="status">${esc(result.text)}</pre>`:''}
    </div>`;
  }

  function tutorialView() {
    const lesson=tutorialLessons[tutorialStep];
    learning('intro-'+tutorialStep,'start');
    const practice=tutorialStep>0?labCode('tutorial',lesson.before,lesson.after,lesson.choices,{showRun:false}):'';
    return `<div class="nova-training">
      <div class="tutorial-nova" aria-hidden="true"><span>^ᴗ^</span></div>
      <p class="eyebrow">N.O.V.A. · ${tutorialStep+1} / ${tutorialLessons.length}</p>
      <h2>${lesson.title}</h2><p>${lesson.description}</p>${practice}
      <div class="modal-actions">
        <button type="button" class="button primary" data-action="tutorial-next">${lesson.next}</button>
        <button type="button" class="button ghost" data-action="tutorial-skip">Öğreticiyi geç</button>
      </div>
    </div>`;
  }

  function advanceTutorial() {
    const lesson=tutorialLessons[tutorialStep];
    const lessonId='intro-'+tutorialStep;
    if(lesson.expected && labPicks.tutorial!==lesson.expected){
      learning(lessonId,'wrong',labPicks.tutorial);
      labResults.tutorial={ok:false,text:lesson.hint};
      render();
      return;
    }
    learning(lessonId,'finish');
    if(tutorialStep===tutorialLessons.length-1){
      finishTutorial('N.O.V.A. eğitimi tamamlandı.');
      return;
    }
    delete labPicks.tutorial;
    delete labResults.tutorial;
    tutorialStep++;
    render();
  }

  function finishTutorial(message) {
    if(overlay!=='tutorial') return;
    delete labPicks.tutorial;
    delete labResults.tutorial;
    profile.tutorialDone=true;
    if(!profile.incidentNotified) profile.activeMs=0;
    overlay=null;
    buddyOpen=false;
    save();
    render();
    syncIncidentClock();
    if(!profile.incidentActive) showNotice('welcome');
    announce(message);
  }

  function placeLabBlock(board,value) {
    if(!board||!value) return;
    if(['gate','wave','numbered','recovery'].includes(board)) learning(board==='numbered'?'manual-bot-'+(profile.numberedRules+1):board,'start');
    labPicks[board]=value;
    if(board==='recovery') bruteFeedback=null;
    delete labResults[board];
    render();
  }

  function runLab(board) {
    const choice=labPicks[board];
    let result;
    switch(board){
      case 'story': finishStoryStep(); return;
      case 'numbered': runNumbered(); return;
      case 'wave': runWave(); return;
      case 'gate':
        if(choice!=='gate.isOpen === true'){
          learning('gate','wrong',choice);
          delete labPicks.gate;
          sound('fail');
          result={ok:false,text:'Kapı açıksa closeGate() çalışmalı.'};
          break;
        }
        profile.gateClosed=true;
        earn('gate');
        feedback=null;
        save();
        render();
        announce('Açık kapı kapatıldı. Şimdi konsolda bot kayıtlarını bul.');
        return;
      case 'terminal': {
        const output=terminalCommands()[choice];
        if(output){ terminalHistory.push({choice,output}); if(terminalHistory.length>8) terminalHistory.shift(); }
        result=output?{ok:true,text:output}:{ok:false,text:'[ERROR] Drop a command block first.'};
        break;
      }
      case 'ip': {
        let address='';
        for(const server of companyInventory){
          if(choice===`server.host === "${server.host}"`) address=server.address;
        }
        result=address?{ok:true,text:`[MATCH] ${address}\nSource: A Company local inventory`}:{ok:false,text:'[NO MATCH] Select a host condition.'};
        break;
      }
      case 'recovery':
        recoveryChoice=choice==='i < codes.length'?'all':choice==='i < 1'?'once':'';
        runRecovery();
        return;
      default:
        return;
    }
    labResults[board]=result;
    render();
  }

  function terminalWindow(title,inner) {
    return `<section class="terminal-window" aria-label="${esc(title)}"><header class="terminal-chrome"><span class="term-indicator" aria-hidden="true"></span><strong>${esc(title)}</strong><span class="terminal-local">LOCAL</span></header><div class="terminal-content">${inner}</div></section>`;
  }

  function terminalCommands() {
    const live=getTraffic();
    const integrity=profile.ransomware?'LOCKED':'VERIFIED';
    return {
      'showServers();':companyInventory.map(server=>{
        const status=server.role==='DNS'||live.stage<0||live.stage===3?'ONLINE':live.stage===0?'TIMEOUT':'DEGRADED';
        return `${server.host.padEnd(8)} ${server.address.padEnd(15)} ${status}`;
      }).join('\n'),
      'showTraffic();':`Incoming: ${live.incoming.toLocaleString('en-US')} req/min\nOrigin:   ${live.origin.toLocaleString('en-US')} req/min\nStatus:   ${live.status}`,
      'checkIntegrity();':`Snapshot: NX-A-0217\nSHA-256: ${integrity}\nBackups: 3 / 3 verified\nStorage: encrypted`
    };
  }

  function terminalView(){
    const tabs=[['commands','Komutlar'],['history','Geçmiş'],['traffic','Trafik']];
    const nav=`<div class="folder-tabs">${tabs.map(([id,label])=>`<button class="button ghost ${id===terminalTab?'is-current':''}" data-action="terminal-tab" data-value="${id}">${label}</button>`).join('')}</div>`;
    let body;
    if(terminalTab==='history') body=terminalHistory.length?terminalHistory.map(({choice,output})=>`<article class="command-entry"><strong>${esc(turkishCode(choice))}</strong><pre class="terminal-output">${esc(output)}</pre></article>`).join(''):'<p class="term-hint">Henüz komut çalıştırılmadı.</p>';
    else if(terminalTab==='traffic') body=trafficMonitor();
    else body='<p class="term-hint">Bir komut bloğu seç veya komut satırına sürükle.</p>'+labCode('terminal','NEXUS > ','',Object.keys(terminalCommands()),{runLabel:'Komutu çalıştır'});
    return contentPage('Nexus / Operatör oturumu','Terminal','A Şirketi’nin yerel kayıtlarını incele.',nav+terminalWindow('Nexus Komut Konsolu',body));
  }

  function ipView() {
    const hosts=companyInventory.map(server=>`server.host === "${server.host}"`);
    return `<section class="app-content utility-app"><h1>IP Bulucu</h1><p class="app-lead">Envanterdeki bir sunucuyu seç. Döngü, eşleşen örnek IP kaydını bulur.</p>${terminalWindow('Nexus Inventory Lookup',labCode('ip','for (const server of inventory) {\n  if (',') {\n    print(server.ip);\n  }\n}',hosts,{runLabel:'IP kaydını bul'}))}<p class="local-note">A Şirketi’nin yerel simülasyon kayıtları kullanılır.</p></section>`;
  }

  function notificationView(){
  const notices={
    welcome:['N.O.V.A.','Vardiya başladı. A Şirketi sistemleri normal.','nexus'],
    incident:['Nexus Security','A Şirketi’nin sunucuları çöktü. Nexus panelinden kontrol et.','nexus'],
    sms:['Mesajlar','A Şirketı Destek · Acil doğrulama','messages'],
    wave:['Nexus Security','Yeni trafik dalgası. Bot adları değişti.','incident'],
    internal:['Nexus İç Ağ','Tanımadığımız bir yetkili oturumu var.','internal']
  };
  if(!notificationVisible||profile.ransomware) return '';
  const [name,message,target]=notices[notificationVisible];
  return `<div class="notification-wrap ${notificationVisible!=='welcome'?'ghost-alert':''}"><button class="system-notification" data-action="view" data-value="${target}"><span class="notification-icon">${icon(target==='messages'?'message':'shield',19)}</span><span><strong>${name}</strong><small>${message}</small></span><time>şimdi</time></button><button class="dismiss-notice" data-action="dismiss-notification" aria-label="Bildirimi kapat">×</button></div>`;
}

  const defenseRules = {
    1: {
      labels:{'packet.label.startsWith("bot")':'request.label === "bot"','packet.ip.startsWith("203.")':'request.label === "deniz"','block(packet)':'block(request);','allow(packet)':'allow(request);'},
      expected:['packet.label.startsWith("bot")','block(packet)','allow(packet)']
    },
    2: {
      labels:{'header.isValid === false':'request.headerVerified === false','header.ip === source.ip':'request.headerVerified === true','quarantine(packet)':'quarantine(request);','rateLimit(packet)':'rateLimit(request);'},
      expected:['header.isValid === false','quarantine(packet)','rateLimit(packet)']
    }
  };

  function defenseBoard(){
    const stage=profile.incidentStage;
    const rule=defenseRules[stage];
    const chosen=profile.defenseBlocks[String(stage)]||[];
    const slot=i=>`<button type="button" class="slot defense-slot ${chosen[i]?'filled':''} ${defenseSelectedSlot===i?'selected':''}" data-action="defense-slot" data-defense-slot="${i}" aria-label="Kod alanı ${i+1}">${esc(chosen[i]?turkishCode(rule.labels[chosen[i]]||chosen[i]):'▧ BLOK BIRAK')}</button>`;
    const code=`<pre class="terminal-code"><code>if (</code>${slot(0)}<code>) {\n    </code>${slot(1)}<code>\n  } else {\n    </code>${slot(2)}<code>\n}</code></pre>`;
    const palette=`<div class="palette terminal-palette">${Object.entries(rule.labels).map(([value,label])=>`<button type="button" class="code-block" data-action="defense-block" data-value="${esc(value)}">${esc(turkishCode(label))}</button>`).join('')}</div>`;
    const result=feedback?`<pre class="terminal-output ${feedback.ok?'':'terminal-error'}" role="status">${esc(feedback.message)}</pre>`:'';
    return terminalWindow(stage===1?'Bot Filter':'Header Verification',`<p class="term-hint">${stage===1?'Adı tam olarak bot olan isteği engelle. Diğer kullanıcılara izin ver.':'Doğrulanmayan başlığı ayır. Diğer istekleri hız sınırından geçir.'}</p>${code}${palette}<button class="button primary terminal-run" data-action="run-defense">Filtreyi çalıştır</button>${result}`);
  }
  function getTraffic(){
    const stage=profile.incidentActive?profile.incidentStage:-1;
    const waiting=stage===2&&!profile.waveReady;
    if(stage<0||waiting) return {stage:waiting?3:-1,incoming:42300,origin:42300,clean:42300,blocked:0,load:26,latency:'32 ms',status:'Olağan',series:[22,24,20,31,22,29,34,26,29,33,31,35]};
    const levels=[
      {incoming:1240000,origin:1240000,clean:42300,blocked:0,load:100,latency:'Zaman aşımı',status:'Kesinti',series:[5,8,10,17,27,47,61,78,87,94,96,99]},
      {incoming:1240000,origin:690000,clean:42300,blocked:550000,load:89,latency:'780 ms',status:'Koruma devrede',series:[94,88,92,80,75,67,59,54,49,47,44,43]},
      {incoming:1510000,origin:802000,clean:42300,blocked:708000,load:96,latency:'1.420 ms',status:'İkinci dalga',series:[34,42,46,56,63,58,69,76,81,80,90,99]},
      {incoming:42300,origin:42300,clean:42300,blocked:0,load:27,latency:'34 ms',status:'Toparlandı',series:[22,24,20,25,23,26,24,22,25,23,24,25]}
    ];
    const data=levels[stage];
    if(stage===1&&profile.gateClosed) return {...data,stage,origin:0,blocked:data.incoming,load:31,latency:'Kapı kapalı',status:'Geçici olarak kapalı'};
    if(stage===2&&profile.numberedRules){
      const count=profile.numberedRules, filtered=count*28500;
      return {...data,stage,origin:data.origin-filtered,blocked:data.blocked+filtered,load:data.load-count*3};
    }
    return {...data,stage};
  }

  function trafficMonitor(){
    const live=getTraffic();
    const urgent=live.stage>=0&&live.stage<3;
    const format=n=>n.toLocaleString('tr-TR');
    const rps=Math.max(120,Math.round(live.incoming/60));
    const mitPct=live.incoming?Math.round((live.blocked/live.incoming)*100):0;
    const attackReach=Math.max(0,live.origin-live.clean);
    const atkPct=live.incoming?Math.round((attackReach/live.incoming)*100):0;
    const cleanPct=Math.max(4,100-mitPct-atkPct);
    const wafState=!urgent?'İZLEME':profile.gateClosed&&live.stage===1?'KAPI KAPALI':mitPct>0?`%${mitPct} ENGEL`:'PASİF';
    const originState=live.load>=90?'KRİTİK':live.load>=60?'YOĞUN':'STABİL';
    return `<div class="traffic-monitor ${urgent?'traffic-urgent':''}" data-live-monitor data-urgent="${urgent?1:0}" data-rps="${rps}" data-load="${live.load}">
      <div class="traffic-heading"><span class="status-dot ${urgent?'red':''}"></span><strong>${live.status}</strong><span class="traffic-rps" data-live-rps>${format(rps)} pkt/sn</span><small>CANLI TELEMETRİ</small></div>
      <div class="traffic-pipeline" aria-label="Trafik savunma hattı">
        <div class="pipe-node ${urgent?'is-hot':''}"><span>DIŞ TRAFİK</span><strong>${format(live.incoming)}</strong><small>istek / dk</small></div>
        <span class="pipe-arrow" aria-hidden="true">→</span>
        <div class="pipe-node ${mitPct>0?'is-shield':''}"><span>NEXUS WAF</span><strong>${wafState}</strong><small>${format(live.blocked)} engel</small></div>
        <span class="pipe-arrow" aria-hidden="true">→</span>
        <div class="pipe-node ${live.load>=85?'is-hot':'is-ok'}"><span>ORIGIN</span><strong>%${live.load}</strong><small>${originState}</small></div>
      </div>
      <div class="traffic-volume"><strong>${format(live.incoming)}</strong><span>istek / dakika</span><em class="traffic-latency-pill">API · ${live.latency}</em></div>
      <div class="traffic-ratio" aria-hidden="true"><span class="ratio-atk" style="width:${atkPct}%"></span><span class="ratio-blk" style="width:${mitPct}%"></span><span class="ratio-ok" style="width:${cleanPct}%"></span></div>
      <div class="traffic-chart" role="img" aria-label="Sunucuya ulaşan örnek trafik" data-live-chart>${live.series.map(value=>`<i style="--signal:${value}%"></i>`).join('')}</div>
      <div class="traffic-breakdown">
        <div class="tb-atk"><span>Sunucuya ulaşan</span><strong>${format(live.origin)}</strong></div>
        <div class="tb-blk"><span>WAF engellenen</span><strong>${format(live.blocked)}</strong></div>
        <div class="tb-ok"><span>Normal trafik</span><strong>${format(live.clean)}</strong></div>
        <div class="tb-load"><span>Sunucu yükü</span><strong>%${live.load}</strong></div>
      </div><p class="traffic-latency">API yanıtı <strong>${live.latency}</strong></p></div>`;
  }

  function incidentView(){
    const {incidentActive,incidentStage:stage,gateClosed,botFound,numberedRules}=profile;
    if(!incidentActive) return contentPage('A Şirketi / Nexus Konsol','Trafik olağan','Vardiya boyunca giriş trafiği ve WAF kuralları burada izlenir.',trafficMonitor());
    if(stage===3){
      const next=profile.internalSolved?'messages':'internal';
      return contentPage('A Şirketi / Nexus Konsol','Saldırı durduruldu','İki DDoS dalgası WAF kurallarıyla tamamen bastırıldı. Nexus iç oturum kayıtlarını kontrol et.',
        trafficMonitor()+`<button class="button primary" data-action="view" data-value="${next}">${next==='messages'?'Mesajları aç':'Nexus iç ağına bak'}</button>`);
    }
    if(stage===2 && !profile.waveReady) return contentPage('A Şirketi / Nexus Konsol','İlk dalga bastırıldı','Sunucu yeniden erişilebilir. N.O.V.A. konsolu izlerken kısa bir mola verebilirsin.',
      trafficMonitor()+'<button class="button primary" data-action="view" data-value="shorts">Zinstagram’a geç</button>');
    const rows=stage===2?['deniz','bot1','bot2','ece','bot3']:['deniz','bot','bot','ece','bot'];
    const canPick=stage===1&&gateClosed&&!botFound;
    const isDropped=(name)=>{
      if(!name.startsWith('bot')) return false;
      if(stage===1&&gateClosed) return true;
      if(stage===2&&name==='bot1'&&numberedRules>=1) return true;
      if(stage===2&&name==='bot2'&&numberedRules>=2) return true;
      if(stage===2&&name==='bot3'&&numberedRules>=3) return true;
      return false;
    };
    const consoleLines=rows.map((name,i)=>{
      const isBot=name.startsWith('bot');
      const dropped=isDropped(name);
      const held=!isBot&&stage===1&&gateClosed;
      const badge=dropped?'403 DROP':isBot?'429 FLOOD':held?'503 BEKLE':'200 OK';
      const badgeCls=dropped?'is-drop':isBot?'is-flood':held?'is-hold':'is-ok';
      return `<button class="log-record ${isBot?'bot-log':''} ${dropped?'is-mitigated':''} ${canPick?'is-selectable':''}" data-action="traffic-record" data-value="${name}" ${canPick?'':'disabled'}><time>02:18:${String(11+i).padStart(2,'0')}</time><strong>${name}</strong><code>192.0.2.${14+i*17}</code><span class="log-badge ${badgeCls}">${badge}</span></button>`;
    }).join('');
    const logHead='<div class="log-table-head"><span>SAAT</span><span>KİMLİK</span><span>KAYNAK IP</span><span>DURUM</span></div>';
    const tickerInit=stage===2
      ?`[WAF] bot${Math.min(3,numberedRules+1)} → /api/login · 429 FLOOD · hız sınırı aşıldı`
      :gateClosed?'[WAF] Geçici kapı kapalı · bot imzası seçimi bekleniyor':'[WAF] 192.0.2.31 (bot) → /api/order · 429 FLOOD';
    const logTicker=`<div class="waf-ticker" data-waf-ticker data-stage="${stage}" data-blocked-bots="${numberedRules}" data-gate="${gateClosed?1:0}"><span class="waf-ticker-tag">CANLI</span><code data-waf-ticker-text>${tickerInit}</code></div>`;
    let task;
    if(stage===0) task=terminalWindow('Acil Müdahale · Adım 1/3','<p class="term-hint">Sunucu yükü %100. Önce kenar koruma modunu (WAF) devreye alarak saldırıyı tamponla.</p><button class="button primary terminal-run" data-action="enable-cloudflare">Koruma modunu aç</button>');
    else if(stage===1&&!gateClosed) task=terminalWindow('Geçici Güvenlik Kuralı · Adım 2/3','<p class="term-hint">Gelen yükü kesmek için açık kapıyı kapatacak <code>if</code> koşulunu tamamla.</p>'+labCode('gate','if (',') {\n  closeGate();\n}',['gate.isOpen === true','gate.isOpen === false'],{runLabel:'Kuralı uygula'}));
    else if(stage===1&&!botFound) task=terminalWindow('İmza Analizi · Adım 2/3','<p class="term-hint">Kapı kapalı, tüm istekler bekliyor. Yukarıdaki <strong>WAF Canlı Paket Akışı</strong> tablosundan tekrar eden bot kaydına dokun.</p>');
    else if(stage===1) task=defenseBoard();
    else if(numberedRules<3){
      const key='bot'+(numberedRules+1);
      task=terminalWindow(`WAF Kural Editörü · ${numberedRules} / 3`, `<p class="term-hint">Aktif saldırgan: <strong>${key}</strong>. Yalnızca bu imzayı düşürecek kuralı ekle.</p>`+
        labCode('numbered','if (',') {\n  block(request);\n}',[`request.label === "${key}"`,'request.label === "deniz"'],{runLabel:'Kuralı ekle'}));
    } else task=terminalWindow('Otomatik Döngü Kuralı · Final','<p class="term-hint">Üç kuralı tek bir <code>for</code> döngüsünde birleştir: <code>i</code> değeri 1’den 3’e kadar çalışmalı.</p>'+
      labCode('wave','for (let i = 1; ','; i++) {\n  block("bot" + i);\n}',['i <= 3','i < 3'],{runLabel:'Döngüyü çalıştır'}));
    return contentPage('A Şirketi / Nexus Konsol',stage===2?'İkinci dalga: numaralı botlar':'A Şirketi yanıt vermiyor',
      stage===2?'Her bot farklı numara kullanıyor. WAF kurallarıyla saldırıyı adım adım bastır.':'Aynı adla gelen bot seli gerçek kullanıcıları düşürüyor.',
      trafficMonitor()+terminalWindow('WAF Canlı Paket Akışı',logHead+'<div class="traffic-records">'+consoleLines+'</div>'+logTicker)+task+(feedback&&!feedback.ok&&!botFound?'<p class="term-hint" role="status">'+esc(feedback.message)+'</p>':''));
  }

  function messagesView(){
    if(!profile.smsReady) return contentPage('İletişim / Mesajlar','Gelen kutusu','Henüz yeni mesaj yok.', '<div class="msg-empty"><strong>Gelen kutusu boş</strong><small>N.O.V.A. · Vardiya kaydı açık · yeni iletiler burada listelenir.</small></div>');
    const fake=`<article class="message-thread msg-unverified ${profile.phishingSolved?'is-read':''}">
      <header class="msg-head">
        <span class="msg-avatar is-warn" aria-hidden="true">A?</span>
        <div class="msg-sender"><strong>A Şirketı Destek</strong><small>Doğrulanmamış gönderen</small></div>
        <div class="msg-meta"><time>02:26</time><span class="msg-tag ${profile.phishingSolved?'is-quarantined':'is-warn'}">${profile.phishingSolved?'KARANTİNA':'DOĞRULANMAMIŞ'}</span></div>
      </header>
      <p class="msg-body">Nexus bağlantısı askıya alınacak. Hemen bağlantıyı açarak hesabı doğrula.</p>
      ${profile.phishingSolved
        ?'<div class="msg-footer"><span class="message-state is-quarantined">Şüpheli olarak ayrıldı</span></div>'
        :'<button type="button" class="sms-link" data-action="phish-link"><span class="sms-link-host">a-sirketi-destek.invalid</span><span class="sms-link-tag">DIŞ BAĞLANTI ↗</span></button><div class="msg-actions"><button type="button" class="button msg-btn-danger" data-action="report-sms">Şüpheli olarak bildir</button></div>'}
    </article>`;
    if(!profile.phishingSolved) return contentPage('İletişim / Mesajlar','Gelen kutusu','Gönderenin adını ve adresini kontrol et.','<div class="msg-list">'+fake+'</div>');
    const verified=`<article class="message-thread msg-official ${profile.officialVerified?'is-verified':''}">
      <header class="msg-head">
        <span class="msg-avatar is-ok" aria-hidden="true">AŞ</span>
        <div class="msg-sender"><strong>A Şirketi</strong><small>a-sirketi.example</small></div>
        <div class="msg-meta"><time>02:27</time><span class="msg-tag ${profile.officialVerified?'is-ok':'is-neutral'}">${profile.officialVerified?'DOĞRULANDI':'ONAY BEKLİYOR'}</span></div>
      </header>
      <p class="msg-body">Servis toparlandı. Vardiya doğrulama kodumuz <code class="msg-code">${officialCode}</code>.</p>
      ${profile.officialVerified
        ?'<div class="msg-footer"><span class="message-state is-verified">Kodu doğrulandı</span></div>'
        :'<div class="msg-actions"><button type="button" class="button msg-btn-secondary" data-action="view" data-value="file">Dosyalardaki kodu kontrol et</button>'+(!profile.officialRejected?'<div class="msg-action-row"><button type="button" class="button msg-btn-primary" data-action="official-accept">Kod eşleşiyor</button><button type="button" class="button msg-btn-muted" data-action="official-reject">Bu mesaj da şüpheli</button></div>':'')+'</div>'}
    </article>`;
    const correction=profile.officialRejected&&!profile.officialVerified?terminalWindow('Mesaj doğrulama',labCode('story',caseTask().before,caseTask().after,caseTask().choices,{runLabel:'Kuralı dene'})):'';
    const next=profile.officialVerified?'<button type="button" class="button msg-btn-primary msg-next" data-action="view" data-value="trace">İz takibine geç →</button>':'';
    return contentPage('İletişim / Mesajlar','Gelen kutusu','Kodu vardiya dosyasıyla karşılaştır.','<div class="msg-list">'+verified+correction+fake+next+'</div>');
  }

  function settingsView() {
    const done=profile.completed.length;
    const pct=Math.min(100,Math.round((done/10)*100));
    return '<section class="app-content settings-app">'+
      '<header class="st-heading"><div><p class="app-kicker">SİSTEM / CİHAZ AYARLARI</p><h1>Ayarlar</h1></div><span class="st-env">YEREL</span></header>'+
      '<div class="settings-card">'+
        '<div class="settings-avatar">'+esc(initials(profile.username))+'</div>'+
        '<div class="st-profile-meta"><strong>'+esc(profile.username)+'</strong><small>Operatör · #'+(esc(profile.studentNumber||''))+' · bu cihazda</small></div>'+
        '<div class="st-profile-stats"><strong>'+done+'/10</strong><small>GÖREV</small></div>'+
      '</div>'+
      '<div class="st-section-label">SİSTEM VE DEPOLAMA</div>'+
      '<div class="settings-group">'+
        '<div class="settings-row"><span><strong>Çevrimdışı kayıt</strong><small>İlerleme localStorage içinde saklanır.</small></span><b class="st-pill is-on">AÇIK</b></div>'+
        '<div class="settings-row"><span><strong>PWA önbelleği</strong><small>Uygulama ve 3B motor dosyaları cihazda tutulur.</small></span><b class="st-pill is-on">ETKİN</b></div>'+
        '<div class="settings-row st-progress-row"><span><strong>Öğrenme ilerlemesi</strong><small>'+done+' / 10 görev · '+profile.coins+' coin</small><div class="st-bar" aria-hidden="true"><i style="width:'+pct+'%"></i></div></span><b class="st-pill">YEREL</b></div>'+
      '</div>'+
      '<div class="st-section-label">TERCİHLER VE VERİ</div>'+
      '<div class="settings-group">'+
        '<button type="button" class="settings-row prefs-btn" data-action="toggle-sound" aria-pressed="'+Boolean(profile.soundOn)+'"><span><strong>Ses efektleri</strong><small>Konsol ve uyarı geri bildirim sesleri</small></span><span class="st-switch '+(profile.soundOn?'is-on':'')+'"><i></i><b>'+(profile.soundOn?'Açık':'Kapalı')+'</b></span></button>'+
        '<button type="button" class="settings-row prefs-btn" data-action="export-learning"><span><strong>Eğitim kaydını indir</strong><small>Ad ve okul numarası içermeyen ölçüm özeti</small></span><b class="st-pill st-pill-action">JSON ↓</b></button>'+
      '</div>'+
      '<div class="st-section-label">OTURUM VE GÜVENLİK</div>'+
      '<div class="st-actions">'+
        '<button type="button" class="button ghost settings-logout" data-action="logout">OTURUMU KAPAT</button>'+
        '<button type="button" class="button danger-button" data-action="clear-data">LOCAL CİHAZ VERİLERİNİ SIFIRLA</button>'+
      '</div>'+
      '<p class="local-note">Sıfırlama işlemi bu tarayıcıdaki tüm profilleri, görevleri ve coinleri iki aşamalı onayla siler.</p>'+
    '</section>';
  }

  function bruteView(){
    if(!profile.ransomware){
      const doneNote=profile.bruteCleared?'<p class="standby-meta">Son kurtarma kaydı: sistem kilidi başarıyla çözüldü.</p>':'';
      return `<section class="app-content utility-app"><p class="app-kicker">NEXUS / ACİL KURTARMA ARACI</p><h1>Brute Force</h1><p class="app-lead">Şifreleme kilidi kurtarma modülü.</p><div class="standby-card"><span class="standby-badge">BEKLEMEDE</span><h2>Sistemler kilitli değil</h2><p>Brute Force kurtarma aracı yalnızca fidye yazılımı (ransomware) şifrelemesi algılandığında devreye girer. Aktif tehdit yokken çalıştırılamaz.</p>${doneNote}<button type="button" class="button msg-btn-secondary" data-action="view" data-value="nexus">Nexus paneline dön</button></div></section>`;
    }
    const codes=candidatePasswords.map((code,i)=>`[${String(i+1).padStart(2,'0')}] ${code}`).join('\n');
    const board=labCode('recovery','for (let i = 0; ','; i++) {\n  if (codes[i] === unlockCode) {\n    unlockFiles();\n  }\n}',['i < codes.length','i < 1'],{runLabel:'Kurtarmayı çalıştır'});
    const result=bruteFeedback?`<pre class="terminal-output ${bruteFeedback.ok?'':'terminal-error'}" role="status">${esc(bruteFeedback.message)}</pre>`:'';
    return `<section class="app-content utility-app"><p class="app-kicker">NEXUS / ACİL KURTARMA</p><h1>Brute Force</h1><p class="app-lead">Oyun kilidini açan kodu bulmak için örnekleri sırayla kontrol et.</p>${terminalWindow('Nexus kurtarma konsolu',`<pre class="terminal-output recovery-codes">${codes}</pre>${board}${result}`)}</section>`;
  }

  function buddyView(){
    const alarm=profile.incidentActive&&getTraffic().stage<3;
  const startled=profile.ransomware||['glitch','phish-challenge'].includes(overlay);
  const face=startled?'o_o':profile.incidentStage===2&&profile.numberedRules>0&&profile.numberedRules<=3?'-_-':alarm?'>-<':buddyOpen?'^.^':'•ᴗ•';
  const tips={
    home:profile.ransomware?'Eyvah! Kurtarma uygulamasına gir, dosyaları birlikte açalım.':alarm?'A Şirketi yanıt vermiyor! Nexus’u hemen açalım.':'Selam! Ben N.O.V.A. Nexus’tan vardiyaya bakabilir ya da Zinstagram’a geçebilirsin.',
    nexus:alarm?'Konsolu açıp isteklerin nereden geldiğine bakalım.':'A Şirketi hazır. Kartlardan sunucu, alan adı ve DNS durumunu görebilirsin.',
    incident:['Önce kayıtlara bak, ardından açık kapıyı kapatalım.','Bot kayıtlarındaki ortak kelimeyi bul. Sonra döngünün içinde bir karar ver.','İsimler değişse bile kayıtların güvenilirlik işaretine bakabiliriz.','Ağ toparlandı! Mesaj kutusuna yeni bir SMS düştü.'][profile.incidentStage],
    terminal:'Komut bloğunu yeşil satıra sürükle. Terminal, telefonun yerel simülasyon kayıtlarını okur.',
    ip:'Bir koşulla aradığın sunucuyu seç. IP adresi envanter kaydından gelir.',
    shorts:'Videolar arasında yukarı kaydırabilirsin.',
    messages:profile.incidentStage===3?'Bir dur. Biz A Şirketi’ne bakıyoruz. Gönderen kim?':'Yeni vardiya mesajı gelince seni haberdar edeceğim.',
    bruteforce:'Döngü kartları sırayla dener. Eşleşme bulunca kilit açılır.',
    trace:'Kayıtları sırayla incele. “Eşleşiyor” işareti gördüğünde delile ekle.',
    mission:'Boş yerlere dokun ya da blokları sürükle. İpucuna istediğin zaman bakabilirsin.',
    settings:'Sıfırlama öncesi iki kez onay isteyeceğim.',
    arsenal:'Kazandığın coinlerle yeni araçlar açabilirsin.',
    internal:'Hesap adını izin listesiyle karşılaştır.',
    file:'Vardiya boyunca topladığın kayıtlar burada.'
  };
  return `<aside class="buddy-widget ${startled?'is-surprised':''}">${buddyOpen?`<div class="buddy-bubble ${alarm||startled?'nova-critical':''}" role="status"><strong>N.O.V.A.</strong><p>${esc(novaLine||tips[currentView]||tips.home)}</p></div>`:''}<button class="buddy-button" data-action="buddy" aria-expanded="${buddyOpen}" aria-label="N.O.V.A. ile konuş"><span class="nova-orb" aria-hidden="true"><i></i><em>${face}</em></span></button></aside>`;
}

  function fileView(){
    if(fileTab==='match') return contentPage('Dosyalar','Eşleştirme formu','Olay GP-047',fileTabs()+evidenceForm());
    const officialOpen=Boolean(profile.smsReady||profile.phishingSolved||profile.officialVerified);
    const traceOpen=['routes3','final'].includes(profile.casePhase);
    const files={
      official:['Şirket kaydı','Yetkili alan adı ve vardiya doğrulama kodu.','A Şirketi / a-sirketi.example / '+officialCode],
      trace:['Rota fişi','İnceleme düğümü ve oyun anahtarı.','Nemo • NX-4'],
      access:['Erişim günlüğü','Yetkili hesabın şüpheli oturumu.','02:24 · OT-17 · 192.0.2.203'],
      network:['Nexus rota dökümü','Aynı oturumla ilişkilendirilen düğüm.','OT-17 · Nemo · 192.0.2.203'],
      identity:['Takma ad tutanağı','Oturum ve kaynak adresi eşleştirilmiş kayıt.','Gece-07 · OT-17 · 192.0.2.203']
    };
    const active=files[fileTab];
    const list=Object.entries(files).filter(([id])=>(id==='official'&&officialOpen)||(id==='trace'&&traceOpen)||profile.casePhase==='final');
    const body=!list.length
      ?'<div class="standby-card"><span class="standby-badge">KAYIT YOK</span><h2>Henüz vardiya belgesi açılmadı</h2><p>Doğrulama fişleri ve iz kayıtları operasyon ilerledikçe bu klasöre otomatik eklenir.</p><button type="button" class="button msg-btn-secondary" data-action="view" data-value="nexus">Görev merkezine dön</button></div>'
      :active&&list.some(([id])=>id===fileTab)?
      `<article class="file-record"><h2>${active[0]}</h2><p>${active[1]}</p><pre class="terminal-output">${esc(active[2])}</pre><button class="button ghost" data-action="file-tab" data-value="list">Klasöre dön</button></article>`:
      `<div class="file-stack">${list.map(([id,file],i)=>`<button class="file-entry" data-action="file-tab" data-value="${id}"><span>${icon('file',19)}</span><span><strong>${file[0]}</strong><small>GP-047 / Kayıt ${i+1} · ${file[1]}</small></span><b aria-hidden="true">›</b></button>`).join('')}</div>`;
    return contentPage('Dosyalar','Vardiya klasörü','A Şirketi / GP-047',fileTabs()+body+(list.length?'<button class="button ghost" data-action="view" data-value="'+(profile.officialVerified?'trace':'messages')+'">'+(profile.officialVerified?'İz takibine dön':'Mesajlara dön')+'</button>':''));
  }

  function modalView() {
    if (!overlay) return '';
    let body = '';

    if (overlay === 'tutorial') body=tutorialView();
    if (overlay === 'finale') body = '<div class="eyebrow">OPERASYON TAMAMLANDI / 10.10</div><h2>Geceyi sen kazandın.</h2><p>DDoS saldırısının arkasındaki dikkat dağıtma planını çözdün. Nexus’un arka kapısını kapattın ve suç ağına ait kurgusal kimlik izlerini doğruladın.</p><div class="modal-highlight">&gt; A ŞİRKETİ: KORUNDU<br>&gt; NEXUS İÇ AĞI: GÜVENLİ<br>&gt; DELİL DOSYASI: KURGUSAL FBI BİRİMİNE BİLDİRİLDİ</div><p><strong>'+esc(profile.username)+'</strong>, koşullarla karar verdin ve döngülerle tekrar eden işleri yönettin. Operasyon başarıyla tamamlandı.</p><div class="modal-actions"><button class="button primary" data-action="close-modal">OPERASYON MERKEZİNE DÖN</button><button class="button ghost" data-action="view-file">GÖREV DOSYASI</button></div>';
    if (overlay === 'glitch') body = '<div class="wtg-breach"><div class="wtg-scanlines" aria-hidden="true"></div><div class="wtg-skull" aria-hidden="true">☠</div><div class="wtg-alert-tag">CRITICAL BREACH // WTG-02</div><h2 class="wtg-glitch-title" data-text="SİSTEM ELE GEÇİRİLİYOR">SİSTEM ELE GEÇİRİLİYOR</h2><pre class="wtg-payload">&gt; REMOTE_HOOK: a-sirketi-destek.invalid\n&gt; BYPASSING NEXUS_EDGE_WAF... [OK]\n&gt; DEPLOYING CRYPT_LOCK.BIN... [94%]\n&gt; COUNTERMEASURE WINDOW OPENING...</pre><div class="glitch-meter"><span></span></div><p class="tiny">SAVUNMA MİNİ OYUNU BAŞLATILIYOR...</p></div>';
    if (overlay === 'route-interrupt') body='<h2>Araya bir kayıt karıştı</h2><p>N.O.V.A. · Kayıt doğrulanmadı. Listede tutalım mı?</p><div class="modal-actions"><button class="button primary" data-action="route-choice" data-value="isolate">Doğrulanmayan kaydı ayır</button><button class="button ghost" data-action="route-choice" data-value="accept">Kaydı tut</button></div>';
    if (overlay === 'phish-timeout') body='<div class="skull-glitch">✕</div><h2>Sinyal koptu</h2><p>Süre doldu. Saldırgan şifreleme yükünü tamamladı.</p>';
    if (overlay === 'phish-retry') body='<h2>Tekrar deneyelim</h2><p>N.O.V.A. · Bağlantıyı kestim. Kayıtların burada.</p><button class="button primary" data-action="phish-retry">Yeniden dene</button>';
    if (overlay === 'phish-challenge') body = hackGameView();
    if (overlay === 'phish-isolate') body = '<div class="eyebrow">N.O.V.A. / SON ADIM</div><h2>Sinyali kes.</h2><p>Gönderen uyuşmuyorsa hangi kararı verirsin?</p><div class="modal-actions challenge-actions"><button class="button primary" data-action="phish-answer" data-value="block">Bağlantıyı izole et</button><button class="button ghost" data-action="phish-answer" data-value="trust">Bağlantıyı açık bırak</button></div>';
    if (overlay === 'phish-success') body = '<div class="success-mark">✓</div><div class="eyebrow">N.O.V.A. / HACK ENGELLENDİ</div><h2>Saldırıyı durdurdun!</h2><p>Tüm zararlı çekirdek düğümlerini zamanında kestin. Sistem şifrelenmeden saldırgan bağlantısı sonlandırıldı. <strong>+60 coin</strong></p><div class="modal-actions"><button class="button primary" data-action="back-messages">MESAJLARA DÖN</button></div>';
    if (overlay === 'ransomware') body = '<div class="skull-glitch ransom-skull">☠</div><div class="eyebrow">KRİTİK ALARM // SİSTEM ŞİFRELENDİ</div><h2>Uygulamalar kilitlendi.</h2><p>Savunma mini oyunu başarısız oldu. Saldırgan Nexus ve Mesajlar uygulamalarını kilitledi. Kilidi kırmak için <strong>Brute Force</strong> kurtarma aracını kullan.</p><div class="modal-highlight">HACKER // “Savunmayı geçtim. 10 parola bloğu bıraktım — for döngüsüyle doğru anahtarı bulabilirsen cihazını geri alırsın.”</div><div class="modal-actions"><button class="button danger-button" data-action="open-brute">BRUTE FORCE’U AÇ</button></div>';
    if (overlay === 'reset-first') body='<h2>Kullanıcı verileri sıfırlansın mı?</h2><p>Bu cihazdaki profiller, görevler ve coinler silinecek.</p><div class="modal-actions"><button class="button danger-button" data-action="reset-next">Devam et</button><button class="button ghost" data-action="close-modal">Vazgeç</button></div>';
    if (overlay === 'reset-final') body='<h2>Son onay</h2><p>Telefon giriş ekranına dönecek ve hikâye baştan başlayacak.</p><div class="modal-actions"><button class="button danger-button" data-action="reset-confirm">Verileri sil ve başa dön</button><button class="button ghost" data-action="close-modal">Vazgeç</button></div>';
    const dialogTitle=overlay==='tutorial'?'N.O.V.A. ile ilk ders':overlay==='glitch'?'Sinyal ele geçirildi':overlay==='phish-challenge'?'SMS güvenlik testi':overlay==='ransomware'?'Uygulamalar kilitlendi':'Nexus operasyonu';
    return '<div class="modal-backdrop '+(overlay==='glitch'?'glitch-backdrop':'')+'"><section tabindex="-1" class="modal '+(overlay==='glitch'?'glitch-modal':'')+'" role="dialog" aria-modal="true" aria-label="'+dialogTitle+'"><div class="modal-head"><span class="eyebrow">NEXUS / OPERASYON MERKEZİ</span><span class="tiny">'+(overlay==='ransomware'?'ALARM':'GÜVENLİ BAĞLANTI')+'</span></div><div class="modal-body">'+body+'</div></section></div>';
  }

  function render() {
    syncClips=null;
    app.querySelector('.shorts-feed')?.querySelectorAll('video').forEach(video=>video.pause());
    if(profile && !profile.tutorialDone && !overlay) overlay='tutorial';
    if (!profile) { app.innerHTML = '<div class="app-stage login-stage"><div class="phone-device login-device"><div class="phone-status"><span>02:17</span><span class="status-icons">● ▰ ▴</span></div><main class="phone-screen login-screen">'+loginView()+'</main><div class="phone-indicator"></div></div></div>'; return; }
    const content = currentView==='home'?homeView():currentView==='nexus'?nexusView():currentView==='shorts'?shortsView():currentView==='incident'?incidentView():currentView==='messages'?messagesView():currentView==='settings'?settingsView():currentView==='bruteforce'?bruteView():currentView==='trace'?routeView():currentView==='store'?shopView():currentView==='restore'?restoreView():currentView==='internal'?(profile.internalSolved?messagesView():internalView()):currentView==='ip'?ipView():currentView==='terminal'?terminalView():currentView === 'arsenal' ? arsenalView() : currentView === 'file' ? fileView() : missionView();
    const oldScreen = app.querySelector('.phone-device')?.dataset.screen;
    const previousScroll = app.querySelector('.phone-screen')?.scrollTop || 0;
    const oldModal=app.querySelector('.modal');
    const previousModalScroll=oldModal?.scrollTop||0;
    const previousClip = app.querySelector('.shorts-feed')?.scrollTop || 0;
    app.innerHTML = shell(content);
    if(oldScreen===currentView){
      app.querySelector('.phone-screen').scrollTop=previousScroll;
      if(currentView==='shorts') app.querySelector('.shorts-feed').scrollTop=previousClip;
    }
    const clips=app.querySelector('.shorts-feed');
    if(clips) mountClips(clips);
    const device=app.querySelector('.phone-device');
    if(overlay && device && device.children){
      for(const child of device.children){
        if(!child.classList?.contains('modal-backdrop')) child.inert=true;
      }
    }
    if(buddyOpen){
      clearTimeout(novaTimer);
      const bubble=app.querySelector('.buddy-bubble');
      novaTimer=window.setTimeout(()=>{
        if(!bubble?.isConnected) return;
        bubble.classList.add('ghost-leave');
        window.setTimeout(()=>{if(bubble.isConnected){ bubble.remove(); buddyOpen=false; app.querySelector('.buddy-button')?.setAttribute('aria-expanded','false'); }},260);
      },4200);
    }
    if(overlay){
      const dialog=app.querySelector('.modal');
      dialog?.focus({preventScroll:true});
      if(dialog && oldModal?.ariaLabel===dialog.ariaLabel) dialog.scrollTop=previousModalScroll;
    }

  }

  function paintNotification() {
    const device=app.querySelector('.phone-device');
    device?.querySelector('.notification-wrap')?.remove();
    device?.querySelector('.phone-status')?.insertAdjacentHTML('afterend',notificationView());
  }

  function syncIncidentClock() {
    clearTimeout(incidentTimer);
    if(profile && visibleSince!==null && !profile.incidentNotified) {
      profile.activeMs=Math.min(10000,profile.activeMs+Math.max(0,performance.now()-visibleSince));
      save();
    }
    visibleSince=null;
    if(!profile || !profile.tutorialDone || profile.incidentNotified || document.hidden) return;
    if(profile.activeMs>=10000){
      profile.incidentNotified=true;
      profile.incidentActive=true;
      notificationVisible='incident';
      buddyOpen=false;
      save();
      novaLine='A Şirketi yanıt vermiyor. Nexus’taki trafik kayıtlarına bakalım.';
      buddyOpen=true;
      if(currentView!=='shorts') render();
      showNotice('incident');
      announce('Nexus Security: A Şirketi’nin sitesi çöktü. Sunucular yanıt vermiyor.');
      return;
    }
    visibleSince=performance.now();
    incidentTimer=window.setTimeout(syncIncidentClock,10000-profile.activeMs);
  }

  function scheduleSms() {
    clearTimeout(smsTimer);
    if(!profile || profile.incidentStage!==3 || !profile.internalSolved || profile.smsReady) return;
    const recipient=activeId;
    smsTimer=window.setTimeout(()=>{
      if(activeId!==recipient || !profile || profile.smsReady) return;
      profile.smsReady=true;
      save();
      if(currentView==='messages') render();
      showNotice('sms');
      announce('Doğrulanmamış bir göndericiden yeni mesaj geldi.');
    },3200);
  }

  function placeDefenseBlock(index,value) {
    const stage=profile.incidentStage, options=Object.keys(defenseRules[stage]?.labels||{});
    if(![1,2].includes(stage) || index<0 || index>2 || !options.includes(value)) return;
    learning('bot-filter','start');
    const key=String(stage), blocks=Array.isArray(profile.defenseBlocks[key])?profile.defenseBlocks[key]:[];
    blocks[index]=value; profile.defenseBlocks[key]=blocks; defenseSelectedSlot=null; feedback=null; save(); render();
  }

  function runDefense() {
    const stage=profile.incidentStage;
    if(stage!==1||!profile.gateClosed||!profile.botFound) return;
    const chosen=profile.defenseBlocks['1']||[];
    const expected=defenseRules[1].expected;
    if(expected.some((value,i)=>chosen[i]!==value)) {
      learning('bot-filter','wrong',chosen.map((x,i)=>x===expected[i]?'':x||'boş blok').filter(Boolean).join(' / '));
      feedback={ok:false,message:'Tam olarak bot adını engelle. Diğer istekler else yolundan geçsin.'};
      sound('fail'); render(); return;
    }
    earn('bot-filter');
    profile.incidentStage=2; profile.waveAt=Date.now()+10000;
    defenseSelectedSlot=null; feedback=null; buddyOpen=true;
    novaLine='Kapı yeniden açık. İstersen Zinstagram’a biraz bak. Konsol bende.';
    save(); render(); scheduleWave();
  }

  function runNumbered() {
    if(profile.incidentStage!==2||!profile.waveReady||profile.numberedRules>=3) return;
    const id='manual-bot-'+(profile.numberedRules+1);
    const expected='request.label === "bot'+(profile.numberedRules+1)+'"';
    if(labPicks.numbered!==expected){
      learning(id,'wrong',labPicks.numbered);
      labResults.numbered={ok:false,text:'Kayıttaki bot adıyla aynı yazdığına bak.'};
      sound('fail'); render(); return;
    }
    earn(id);
    profile.numberedRules++;
    delete labPicks.numbered;
    labResults.numbered={ok:true,text:`[OK] bot${profile.numberedRules} WAF kuralına eklendi · -28.500 istek/dk`};
    novaLine=profile.numberedRules===3?'Üç kez aynı işi yaptık. Şimdi bunu tek bir for döngüsüyle yapalım.':'Bir kural daha. Yine sadece sayı değişti.';
    buddyOpen=true; save(); render();
  }

  function runWave() {
    if(profile.incidentStage!==2||profile.numberedRules<3) return;
    const condition=labPicks.wave;
    const checked=CodeLab.check('for (let i = 1; '+(condition==='i <= 3'?'i <= 3':'i < 3')+'; i++) { engelle(i); }',{
      require:['for'],tests:[{inputs:{},expected:[['engelle',1],['engelle',2],['engelle',3]]}]
    });
    if(!condition||!checked.ok){
      learning('wave','wrong',condition); labResults.wave={ok:false,text:'bot3 için i değeri 3 iken de döngü çalışmalı.'};
      sound('fail'); render(); return;
    }
    earn('wave'); profile.incidentStage=3; save();
    novaLine='Dur… Nexus’un kendi ağında tanımadığımız bir yetkili oturumu var.';
    buddyOpen=true; render(); showNotice('internal');
  }

  function runRecovery() {
      if(!profile.ransomware) return;
      const limit=recoveryChoice==='all'?candidatePasswords.length:recoveryChoice==='once'?1:0;
      let match=-1;
      for(let i=0;i<limit;i++) {
        if(candidatePasswords[i]==='NEXUS-27') match=i;
      }
      bruteFeedback=match<0?{ok:false,message:'Eşleşme bulunamadı. Döngünün her oyun kodunu denemesini sağla.'}:{ok:true,message:'10 kod denendi. '+(match+1)+'. kod eşleşti. Oyun dosyaları açıldı.'};
      if(match>=0){
        if(!profile.bruteCleared){ profile.bruteCleared=true; earn('recovery'); }
        if(profile.ransomware){ profile.phishingSolved=true; profile.recoveryMs=Date.now()-(profile.recoveryAt??Date.now()); rememberDecision('kurtarma tamamlandı'); }
        profile.ransomware=false;
      }
      if(match<0) learning('recovery','wrong',labPicks.recovery);
      save(); render();
    }

  const officialCode='NXS-472';
  const routeRows=[
    {name:'Menu',lag:88},
    {name:'Mint',lag:62},
    {name:'Nemo',lag:139},
    {name:'Atlas',lag:82}
  ];
  let waveTimer=null, challengeTimer=null, noticeTimer=null, novaTimer=null, soundContext=null, novaLine='';

  function sound(kind) {
    if(!profile || !profile.soundOn || !window.AudioContext) return;
    try {
      soundContext ||= new window.AudioContext();
      if(soundContext.state!=='running') soundContext.resume().catch(()=>{});
      const tones={notice:[660,880],pass:[523,784],fail:[220,165],static:[76,112,58]};
      const start=soundContext.currentTime;
      (tones[kind]||[]).forEach((frequency,i)=>{
        const oscillator=soundContext.createOscillator(), gain=soundContext.createGain();
        oscillator.type=kind==='static'?'triangle':'sine';
        oscillator.frequency.value=frequency;
        const at=start+i*.105;
        gain.gain.setValueAtTime(.001,at);
        gain.gain.exponentialRampToValueAtTime(.038,at+.015);
        gain.gain.exponentialRampToValueAtTime(.001,at+.125);
        oscillator.connect(gain).connect(soundContext.destination);
        oscillator.start(at); oscillator.stop(at+.13);
      });
    } catch (_) {}
  }

  function learning(id,event,detail) {
    if(!profile) return;
    const now=Date.now();
    const item=profile.learning[id] ||= {startedAt:now,wrong:0,hints:0};
    if(event==='wrong'){
      item.wrong++;
      (item.mistakes ||= []).push(detail||'boş blok');
      if(item.mistakes.length>20) item.mistakes.shift();
    } else if(event==='hint') item.hints++;
    else if(event==='finish'&&!item.finishedAt){
      item.finishedAt=now; item.durationMs=now-item.startedAt;
    }
    save();
  }
  function earn(id) {
    if(profile.learning[id]?.finishedAt) return;
    profile.coins+=60;
    learning(id,'finish');
    sound('pass');
  }
  function exportLearning() {
    const data={version:1,sections:profile.learning,decisions:profile.caseLog,recoveryMs:profile.recoveryMs??null};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url; link.download='gece-protokolu-egitim.json'; link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function rememberDecision(value) {
    profile.caseLog.push({value,at:Date.now()});
    save();
  }

  function showNotice(kind) {
    notificationVisible=kind;
    paintNotification();
    clearTimeout(noticeTimer);
    noticeTimer=window.setTimeout(dismissNotice,7200);
    sound('notice');
  }
  function dismissNotice() {
    clearTimeout(noticeTimer);
    notificationVisible='';
    const notice=app.querySelector('.notification-wrap');
    notice?.classList.add('ghost-leave');
    if(notice) window.setTimeout(()=>notice.remove(),340);
  }
  function scheduleWave() {
    clearTimeout(waveTimer);
    if(!profile || profile.incidentStage!==2 || profile.waveReady || document.hidden) return;
    const owner=profile;
    const delay=Math.max(0,profile.waveAt-Date.now());
    waveTimer=window.setTimeout(()=>{
      if(profile!==owner || document.hidden) return;
      profile.waveReady=true; save();
      novaLine='Yeni kayıtlar geldi. Bu kez botun sonuna sayı eklemişler.';
      buddyOpen=true; render(); showNotice('wave');
    },delay);
  }
  let hackGame = null;
  const HEX_POOL = ['1A','2F','3C','4E','5B','6D','7F','8A','9C','A4','B8','C2','D6','E9','F1','0E','3B','7C','9E','B4','C7','D2','E5','F8'];

  function initHackRound(round) {
    const pool = HEX_POOL.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    const grid = pool.slice(0, 16);
    const target = grid[Math.floor(Math.random() * 16)];
    hackGame = {
      round,
      total: 3,
      strikes: hackGame ? hackGame.strikes : 0,
      maxStrikes: 2,
      grid,
      target,
      note: round === 1 ? 'Hedef imzayı matriste bul ve bağlantıyı kes.' : `Katman ${round - 1} kesildi. Sıradaki zararlı imzayı seç.`
    };
  }

  function hackGameView() {
    if (!hackGame) initHackRound(1);
    const g = hackGame;
    const lives = Array.from({length: g.maxStrikes}, (_, i) => `<i class="wtg-life ${i < g.maxStrikes - g.strikes ? 'is-on' : 'is-lost'}"></i>`).join('');
    const cells = g.grid.map(code => `<button type="button" class="wtg-cell" data-action="hack-node" data-value="${code}">${code}</button>`).join('');
    return `<div class="wtg-game">
      <div class="wtg-game-bar">
        <span class="wtg-round">KATMAN ${g.round} / ${g.total}</span>
        <span class="wtg-lives" aria-label="Kalan hata hakkı">${lives}</span>
      </div>
      <div class="challenge-clock wtg-clock" aria-label="18 saniye"></div>
      <div class="wtg-target-box">
        <span>HEDEF ZARARLI İMZA</span>
        <strong data-hack-target>${g.target}</strong>
      </div>
      <p class="wtg-note">${esc(g.note)}</p>
      <div class="wtg-grid" role="group" aria-label="Hex güvenlik matrisi">${cells}</div>
    </div>`;
  }

  function triggerRansomware(reason) {
    clearTimeout(challengeTimer);
    hackGame = null;
    profile.ransomware = true;
    profile.recoveryAt = Date.now();
    rememberDecision(reason || 'kurtarma başladı');
    buddyOpen = true;
    overlay = 'ransomware';
    sound('static');
    save();
    render();
  }

  function startChallenge() {
    clearTimeout(challengeTimer);
    hackGame = null;
    profile.smsRead=true;
    rememberDecision('şüpheli bağlantı açıldı');
    showOverlay('glitch');
    sound('static');
    const owner=profile;
    challengeTimer=window.setTimeout(()=>{
      if(profile!==owner||overlay!=='glitch') return;
      initHackRound(1);
      showOverlay('phish-challenge');
      challengeTimer=window.setTimeout(()=>{
        if(profile!==owner||overlay!=='phish-challenge') return;
        rememberDecision('geri sayım doldu');
        showOverlay('phish-timeout');
        sound('static');
        challengeTimer=window.setTimeout(()=>{
          if(profile===owner&&overlay==='phish-timeout') triggerRansomware('süre doldu · sistem şifrelendi');
        },1600);
      },18000);
    },2000);
  }

  function routeTask() {
    const phase=profile.casePhase;
    if(phase==='routes1') return {
      title:'Düğüm listesini daralt',hint:'Önce adı n, m veya e harflerinden en az birini içeren kayıtları ayır.',
      before:'for (const node of nodes) {\n  if (',after:') {\n    keep(node);\n  }\n}',
      choices:['hasAnyLetter(node.name, "nme")','node.name === "Atlas"'],expected:'hasAnyLetter(node.name, "nme")'
    };
    if(phase==='routes2') return {
      title:'İki koşulu birleştir',hint:'İkinci harfi e olan ve gecikmesi 100 ms üstünde kalan düğümü bul. && iki koşulun da doğru olmasını ister.',
      before:'for (const node of candidates) {\n  if (',after:') {\n    keep(node);\n  }\n}',
      choices:['node.name[1] === "e" && node.lag > 100','node.name[1] === "e" || node.lag > 100'],expected:'node.name[1] === "e" && node.lag > 100'
    };
    return {
      title:'Son oyun kaydını aç',hint:'Dosyalar’daki inceleme fişine bak. Fişte yazan oyun anahtarını seç.',
      before:'for (let file = 0; file < keys.length; file++) {\n  for (let i = 0; i < keys[file].length; i++) {\n    if (',after:') {\n      openEvidence(file);\n    }\n  }\n}',
      choices:['keys[file][i] === "NX-4"','keys[file][i] === "NX-7"'],expected:'keys[file][i] === "NX-4"'
    };
  }

  function caseTask() {
    switch(profile.casePhase){
      case 'once': return {title:'Tanımadığın oturumu ayır',hint:'Nexus envanterindeki iki görev hesabı işaretli. Yetkisiz oturumu bir kez ayır.',
        before:'if (',after:') {\n  isolate(session);\n}',choices:['session.approved === false','session.approved === true'],expected:'session.approved === false'};
      case 'patrol': return {title:'Üç kaydı da kontrol et',hint:'Bir oturum tekrar belirdi. Geçmişteki üç kayıt için aynı kontrolü yap.',
        before:'for (let i = 0; ',after:'; i++) {\n  if (sessions[i].approved === false) {\n    isolate(sessions[i]);\n  }\n}',choices:['i < sessions.length','i < 1'],expected:'i < sessions.length'};
      case 'verify': return {title:'Doğrulama kuralını düzelt',hint:'Yalnızca doğru şirket adı ve doğru kod birlikte gelirse mesajı kabul et.',
        before:'for (const message of inbox) {\n  if (',after:') {\n    accept(message);\n  } else if (message.urgent) {\n    report(message);\n  }\n}',
        choices:['message.sender === "A" && message.code === "NXS-472"','message.sender === "A" || message.urgent'],expected:'message.sender === "A" && message.code === "NXS-472"'};
      default: return routeTask();
    }
  }

  function routeView() {
    if(!profile.officialVerified) return contentPage('İz takibi','Mesajı doğrula','Devam etmek için Mesajlar’daki resmi kodu Dosyalar ile karşılaştır.', '<button class="button primary" data-action="view" data-value="messages">Mesajları aç</button>');
    if(profile.casePhase==='final'){
      const summary=profile.caseReported
        ? '<p class="case-done" role="status">Vardiya tamamlandı. Kurgusal FBI ihbarı dosyaya işlendi.</p>'
        : '<button class="button primary" data-action="file-report">N.O.V.A. ile ihbarı kaydet</button>';
      return contentPage('İz takibi','Delil dosyası hazır','Kurgusal düğüm Nemo · 192.0.2.203 · Test Bölgesi',summary);
    }
    const phase=profile.casePhase, task=routeTask();
    learning(phase,'start');
    const rows=routeRows.filter(row=>phase==='routes1'||(/[nme]/i.test(row.name)&&(phase==='routes2'||(row.name[1]==='e'&&row.lag>100))));
    const log=rows.map(row=>row.name.padEnd(7)+'  '+String(row.lag).padStart(3)+' ms').join('\n');
    const files='<button class="button ghost" data-action="view" data-value="file">İnceleme fişini aç</button>';
    return contentPage('Yerel rota kayıtları',task.title,task.hint,
      terminalWindow('Kayıtlar','<pre class="terminal-output">'+esc(log)+'</pre>'+labCode('story',task.before,task.after,task.choices,{runLabel:'Kuralı dene'}))+(phase==='routes3'?files:''));
  }

  function contentPage(kicker,title,lead,body) {
    return '<section class="app-content case-screen"><p class="app-kicker">'+esc(kicker)+'</p><h1>'+esc(title)+'</h1><p class="app-lead">'+esc(lead)+'</p>'+body+'</section>';
  }
  function internalView() {
    if(profile.incidentStage<3){
      return contentPage('Nexus iç ağ','İç ağ taraması beklemede','Önce A Şirketi’ndeki DDoS dalgalarını durdur. İç ağ oturum denetimi ardından açılır.','<div class="standby-card"><span class="standby-badge">AŞAMA KİLİTLİ</span><h2>Öncelik: DDoS Savunması</h2><p>A Şirketi trafiği stabilize edilmeden iç oturum denetimi başlatılamaz.</p><button type="button" class="button msg-btn-primary" data-action="view" data-value="incident">Nexus Konsola git</button></div>');
    }
    const task=caseTask();
    const log='nexus@ops:~$ cat training-admins.log\noperator    192.0.2.41     approved\nbackup-svc  192.0.2.42     approved\nnight-ops   198.51.100.77  unknown';
    learning(profile.casePhase,'start');
    return contentPage('Nexus iç ağ',task.title,task.hint,terminalWindow('Yetkili oturumlar', '<pre class="terminal-output">'+esc(log)+'</pre>'+labCode('story',task.before,task.after,task.choices,{runLabel:'Kuralı dene'})));
  }

  function finishStoryStep() {
    const phase=profile.casePhase, task=caseTask();
    if(labPicks.story!==task.expected){
      learning(phase,'wrong',labPicks.story);
      labResults.story={ok:false,text:task.hint};
      sound('fail'); render(); return;
    }
    earn(phase);
    delete labPicks.story; delete labResults.story;
    switch(phase){
      case 'once': profile.casePhase='patrol'; labResults.story={ok:true,text:'[OK] night-ops oturumu ayrıldı. Tekrar eden oturumlar için döngü gerekli.'}; novaLine='Bak, aynı oturum bir sonraki kayıtta geri gelmiş. Tek kontrol yetmedi.'; break;
      case 'patrol': profile.internalSolved=true; profile.casePhase='verify'; novaLine='İç ağdaki şüpheli oturum ayrıldı. Mesajları takip et.'; scheduleSms(); break;
      case 'verify': profile.officialVerified=true; profile.casePhase='routes1'; currentView='trace'; break;
      case 'routes1': profile.casePhase='routes2'; overlay='route-interrupt'; sound('static'); break;
      case 'routes2': profile.casePhase='routes3'; labResults.story={ok:true,text:'[OK] Aday düğüm izole edildi: Nemo (139 ms).'}; break;
      case 'routes3': profile.casePhase='final'; break;
    }
    save(); render();
  }

  const slotTools=[
    {id:'ip',name:'IP Tarama',price:100,icon:'trace',color:'gray',description:'Kurgusal envanterde sunucu adıyla örnek IP kaydını bul.'}
  ];
  const evidenceFields=[
    {id:'alias',label:'Takma ad',expected:'Gece-07',options:['Şafak-12','Gece-07','Kuzey-03']},
    {id:'ip',label:'Kaynak IP',expected:'192.0.2.203',options:['192.0.2.204','192.0.2.203','198.51.100.77']},
    {id:'session',label:'Oturum',expected:'OT-17',options:['OT-17','OT-71','OT-28']}
  ];
  const recoveryServices=[
    {id:'dns',name:'DNS',result:'Alan adı kaydı doğrulandı.',action:'DNS kaydını doğrula'},
    {id:'api',name:'Uygulama',result:'Sağlık kontrolü geçti · 34 ms.',action:'Sağlık kontrolünü çalıştır'},
    {id:'web',name:'Web',result:'Web trafiği güvenli biçimde açıldı.',action:'Trafiği aç'}
  ];
  let fileTab='list', terminalTab='commands';
  const terminalHistory=[];

  function turkishCode(source,reverse=false){
    const text={let:'değişken',const:'her',of:'içinde',true:'doğru',false:'yanlış',
      requests:'istekler', request:'istek', limit:'sınır', alert:'uyar', isBot:'botMu',
      allowRequest:'isteğeİzinVer',blockRequest:'isteğiEngelle', inspect:'incele',
      state:'durum',queued:'bekliyor',blocked:'engellendi',stop:'durdur',retry:'yenidenDene',
      gate:'kapı',isOpen:'açıkMı',closeGate:'kapıyıKapat',label:'ad',block:'engelle',allow:'izinVer',
      server:'sunucu',host:'ad',inventory:'envanter',print:'yaz',ip:'ipAdresi',
      isolate:'ayır',session:'oturum',sessions:'oturumlar',approved:'onaylıMı',
      message:'mesaj',inbox:'gelenKutusu',code:'kod',sender:'gönderen',urgent:'acilMi',accept:'kabulEt',report:'bildir',
      node:'düğüm',name:'ad',nodes:'düğümler',keep:'listedeTut',candidates:'adaylar',lag:'gecikme',
      hasAnyLetter:'harfİçeriyor', keys:'anahtarlar', file:'dosya',openEvidence:'deliliAç',
      codes:'kodlar',length:'uzunluk',unlockCode:'kilitKodu',unlockFiles:'dosyalarıAç',
      showServers:'sunucularıGöster',showTraffic:'trafiğiGöster',checkIntegrity:'bütünlüğüDenetle',quarantine:'karantinayaAl',
      scan:'tara',identity:'kimlik',invalid:'geçersiz',temperature:'sıcaklık',age:'yaş',
      continueSetup:'kurulumaDevamEt',showInfo:'bilgiVer',packets:'paketler',scores:'puanlar',score:'puan',
      saveRecord:'kayıtEkle',ports:'bağlantılar',open:'açık',closed:'kapalı',status:'durum',
      pass:'geç',list:'liste',unauthorized:'yetkisiz',trusted:'güvenilir',colors:'renkler',red:'kırmızı',
      mark:'işaretle',addEvidence:'kanıtEkle',records:'kayıtlar',match:'eşleşme',evidenceCount:'kanıtSayısı',
      headerVerified:'başlıkDoğrulandıMı',rateLimit:'hızıSınırla'
    };
    const labels=reverse?Object.fromEntries(Object.entries(text).map(([a,b])=>[b,a])):text;
    return source.replace(/[\p{L}_][\p{L}\p{N}_]*/gu,token=>Object.hasOwn(labels,token)?labels[token]:token);
  }

  function shopView(){
    return contentPage('Araç mağazası','Boş slota araç ekle','Açılan araçlar ana ekrana eklenir.',slotTools.map(tool=>{
      const owned=profile.installedTools.includes(tool.id), canBuy=profile.coins>=tool.price;
      return `<article class="file-record store-card"><span class="app-glyph ${tool.color}">${icon(tool.icon,23)}</span><div><h2>${tool.name}</h2><p>${tool.description}</p><button class="button ${owned?'ghost':'primary'}" data-action="${owned?'view':'install-tool'}" data-value="${tool.id}" ${!owned&&!canBuy?'disabled':''}>${owned?'Aracı aç':canBuy?`${tool.price} coin · Yükle`:`${tool.price} coin gerekiyor`}</button></div></article>`;
    }).join(''));
  }

  function installSlotTool(id){
    const tool=slotTools.find(item=>item.id===id);
    if(!tool||profile.installedTools.includes(id)||profile.coins<tool.price) return;
    profile.coins-=tool.price;
    profile.installedTools.push(id);
    save(); render(); announce(tool.name+' ana ekrana eklendi.');
  }

  function evidenceForm(){
    if(profile.casePhase!=='final') return '<p class="case-note">Eşleştirme formu, iz takibi tamamlanınca açılır.</p><button class="button ghost" data-action="view" data-value="trace">İz takibini aç</button>';
    if(profile.caseReported) return '<div class="file-record"><h2>İhbar kaydı</h2><p>Kimlik: Gece-07 · 192.0.2.203 · OT-17</p><p>Kurgusal FBI dosya numarası: GP-047</p></div><button class="button primary" data-action="view" data-value="restore">A Şirketi hizmetlerini yönet</button>';
    return `<div class="file-record"><h2>Delilleri eşleştir</h2><p>Üç dosyada aynı oturumun izini bul. Alanları doğrulayınca kurgusal ihbarı gönder.</p>
      ${evidenceFields.map(field=>`<label class="evidence-field"><span>${field.label}</span><select data-evidence="${field.id}"><option value="">Seç</option>${field.options.map(value=>`<option ${profile.evidenceMatch[field.id]===value?'selected':''}>${value}</option>`).join('')}</select></label>`).join('')}
      <button class="button primary" data-action="send-evidence">Doğrula ve FBI’a bildir</button>
      ${feedback?`<p role="status">${esc(feedback.message)}</p>`:''}</div>`;
  }

  function submitEvidence(){
    if(profile.casePhase!=='final'||profile.caseReported) return;
    const wrong=evidenceFields.filter(f=>profile.evidenceMatch[f.id]!==f.expected);
    if(wrong.length){
      learning('evidence-match','wrong',wrong.map(f=>f.id).join(','));
      feedback={ok:false,message:'Şu alanları dosyalardan tekrar kontrol et: '+wrong.map(f=>f.label).join(', ')+'.'};
      sound('fail');render();return;
    }
    profile.caseReported=true;
    feedback=null;
    earn('evidence-match');
    rememberDecision('kurgusal FBI ihbarı GP-047 kaydedildi');
    currentView='restore';
    novaLine='İhbar kaydedildi. Şimdi A Şirketi’nin hizmetlerini sırayla açalım.';
    buddyOpen=true;
    save(); render();
  }

  function restoreView(){
    if(!profile.caseReported) return contentPage('A Şirketi','Hizmetleri yeniden aç','Önce olay dosyasındaki eşleştirmeyi tamamla.', '<button class="button ghost" data-action="view" data-value="file">Olay dosyasına dön</button>');
    const step=profile.restoreStep;
    return contentPage('A Şirketi',step===3?'Vardiya tamamlandı':'Hizmetleri yeniden aç',step===3?'DNS, uygulama ve web girişleri çevrimiçi. Olay dosyası arşivlendi.':'Önce adres kaydını doğrula. Ardından uygulama sağlığını kontrol et ve web trafiğini aç.',
      recoveryServices.map((item,i)=>`<article class="file-record restore-row"><div><h2>${item.name}</h2><p>${i<step?item.result:i===step?'İşlem bekliyor':'Önceki adım bekleniyor'}</p></div>${i===step?`<button class="button primary" data-action="restore-next" data-value="${item.id}">${item.action}</button>`:i<step?'<span class="message-state">Tamam</span>':''}</article>`).join('')+(step===3?'<button class="button ghost" data-action="view" data-value="nexus">Kontrol paneline dön</button>':''));
  }

  function restoreService(id){
    if(!profile.caseReported||recoveryServices[profile.restoreStep]?.id!==id) return;
    profile.restoreStep++;
    if(profile.restoreStep===3){
      earn('restore-services');
      novaLine='Web tekrar erişilebilir. Vardiya bitti.';
      buddyOpen=true;
    }
    save();render();
  }

  function fileTabs(){
    return `<div class="folder-tabs"><button class="button ghost" data-action="file-tab" data-value="list">Belgeler</button>${profile.officialVerified?'<button class="button ghost" data-action="file-tab" data-value="match">Eşleştirme</button>':''}</div>`;
  }

  function chooseLevel(id) {
    if (!Number.isInteger(id) || id < 1 || id > unlockedLevel()) return;
    writingCode=false;
    currentLevel = id; currentView = 'mission'; hintVisible = false; feedback = null; selectedSlot = null; toolOutput = null; save(); render();
    window.scrollTo({top:0,behavior:'smooth'});
  }

  function placeBlock(index, value) {
    const level = LEVELS[currentLevel-1];
    if (!level || !level.options.includes(value) || index < 0 || index >= level.answers.length) return;
    if (!Array.isArray(profile.blocks[level.id])) profile.blocks[level.id] = [];
    profile.blocks[level.id][index] = value; selectedSlot = null; feedback = null; save(); render();
    announce((index+1)+'. alana '+englishCode(value)+' yerleştirildi.');
  }

  function runLevel() {
    const level = LEVELS[currentLevel-1];
    const chosen=profile.blocks[level.id]||[];
    let result={ok:true,message:'Blokların doğru sırada.'};
    if(level.answers.some((_,i)=>!chosen[i])) result={ok:false,message:'Önce tüm boş alanlara birer blok yerleştir.'};
    else if(level.answers.some((answer,i)=>chosen[i]!==answer)) result={ok:false,message:'Koşulu ve işlem sırasını tekrar incele. İstersen ipucunu aç.'};
    if(writingCode&&level.mode==='code') result=CodeLab.check(lessonCode(profile.drafts[level.id]??turkishCode(englishCode(level.initial))),level);
    const lessonId='atelier-'+currentLevel;
    if(result.ok) learning(lessonId,'finish');
    else learning(lessonId,'wrong',writingCode?'kod denemesi':chosen.map((block,i)=>block===level.answers[i]?'':block||'boş blok').filter(Boolean).join(' / '));
    sound(result.ok?'pass':'fail');
    if (result.ok) {
      const firstTime = !profile.completed.includes(currentLevel);
      if (firstTime) { profile.completed.push(currentLevel); profile.completed.sort((a,b)=>a-b); profile.coins += 60; }
      feedback = {ok:true,message:level.success+' '+result.message+(firstTime?' +60 coin kazandın.':' Bu görevin ödülünü daha önce aldın.')};
      save();
      if (currentLevel === 10 && firstTime) overlay = 'finale';
    } else feedback = result;
    render(); announce(feedback.message);
  }

  app.addEventListener('submit', event => {
    if (event.target.id !== 'login-form') return;
    event.preventDefault();
    const form = new FormData(event.target);
    const username = String(form.get('username') || '').trim();
    const studentNumber = String(form.get('studentNumber') || '').trim();
    const error = document.getElementById('login-error');
    if (username.length < 2 || username.length > 60) { error.textContent = 'Kullanıcı adı 2 ile 60 karakter arasında olmalı.'; return; }
    if (!/^\d{1,12}$/.test(studentNumber)) { error.textContent = 'Öğrenci numaranı yalnızca rakam kullanarak gir.'; return; }
    activeId = studentNumber;
    const returning = Boolean(profiles[activeId]);
    profile = returning ? normalizeProfile(profiles[activeId]) : normalizeProfile({username,studentNumber});
    profile.username = username;
    currentLevel = Math.min(profile.currentLevel,unlockedLevel()); currentView = 'home'; writingCode=false;
    feedback = null; hintVisible = false; selectedSlot = null; buddyOpen = !returning; overlay = null;
    visibleSince=null;
    notificationVisible=''; tutorialStep=0; labPicks={}; labResults={};
    novaLine=''; save(); render(); syncIncidentClock(); scheduleSms(); scheduleWave();
    announce('Hoş geldin, '+username+'.');
  });

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!profile || !button || button.disabled || (overlay && !button.closest('.modal'))) {
      if(profile&&!overlay) fadeNova();
      return;
    }
    const action = button.dataset.action;
    if(action!=='buddy') fadeNova();
    if(action==='nexus-tab'){ nexusTab=button.dataset.value; render(); app.querySelector('.nexus-tabs [aria-pressed="true"]')?.focus({preventScroll:true}); return; }
    if(action==='install-tool'){ installSlotTool(button.dataset.value); return; }
    if(action==='terminal-tab'){ terminalTab=button.dataset.value; render(); return; }
    if(action==='file-tab'){ fileTab=button.dataset.value; render(); return; }
    if(action==='send-evidence'){ submitEvidence(); return; }
    if(action==='restore-next'){ restoreService(button.dataset.value); return; }
    if (action==='lab-slot') {
      delete labPicks[button.dataset.board];
      if(button.dataset.board==='recovery') bruteFeedback=null;
      delete labResults[button.dataset.board];
      render();
      return;
    }
    if (action==='lab-block') {
      if(!suppressClick) placeLabBlock(button.dataset.board,button.dataset.value);
      return;
    }
    if (action==='tutorial-next') { advanceTutorial(); return; }
    if (action==='tutorial-skip') { finishTutorial('N.O.V.A. öğreticisi geçildi.'); return; }
    if (action==='lab-run') { runLab(button.dataset.board); return; }
    if (action === 'block') {
      if (suppressClick) { suppressClick=false; return; }
      const level=LEVELS[currentLevel-1], current=profile.blocks[level.id] || [];
      let index=selectedSlot;
      if (index === null) index=level.answers.findIndex((_,i)=>!current[i]);
      if (index < 0) { announce('Önce değiştirmek istediğin dolu alanı temizle.'); return; }
      placeBlock(index,level.options[Number(button.dataset.index)]); return;
    }
    if (action === 'slot') {
      const index=Number(button.dataset.slot), level=LEVELS[currentLevel-1];
      if (!Array.isArray(profile.blocks[level.id])) profile.blocks[level.id]=[];
      if (profile.blocks[level.id][index]) { profile.blocks[level.id][index]=null; selectedSlot=index; }
      else selectedSlot=index;
      feedback=null; save(); render(); announce((index+1)+'. alan seçildi.'); return;
    }
    if (action === 'view') {
      const target=button.dataset.value;
      if(target==='ip'&&!profile.installedTools.includes(target)&&!profile.ransomware){ currentView='store'; render(); return; }
      if(profile.ransomware && target!=='home' && target!=='bruteforce') return;
      novaLine='';
      if(target==='file') fileTab='list';
      if(target==='nexus') nexusTab='mission';
      currentView=target; feedback=null; hintVisible=false; overlay=null; bruteFeedback=null;
      notificationVisible='';
      render();
    }
    else if (action === 'open-brute') { currentView='bruteforce'; overlay=null; bruteFeedback=null; recoveryChoice=''; render(); }
    else if (action === 'open-incident') { notificationVisible=''; currentView='incident'; overlay=null; render(); }
    else if (action === 'dismiss-notification') dismissNotice();
    else if (action === 'notifications') {
      if(notificationVisible) dismissNotice();
      else showNotice(profile.smsReady&&!profile.phishingSolved?'sms':profile.incidentStage===3&&!profile.internalSolved?'internal':profile.incidentStage===2&&profile.waveReady?'wave':profile.incidentActive&&profile.incidentStage<2?'incident':'welcome');
    }
    else if (action === 'enable-cloudflare') { if(profile.incidentActive && profile.incidentStage===0){profile.cloudflareEnabled=true;profile.incidentStage=1;feedback=null;save();render();announce('Cloudflare eğitim protokolü etkin.');} }
    else if (action === 'traffic-record') {
      if(button.dataset.value.startsWith('bot')){
        profile.botFound=true; feedback=null; save(); render();
        announce('Aferin! Bot kayıtlarının başındaki ortak kelimeyi buldun.');
      } else {
        feedback={ok:false,message:'Bu olağan bir kullanıcı adı. Tekrar eden başlangıca bak.'}; render();
      }
    }
    else if (action === 'run-defense') runDefense();
    else if (action === 'start-missions') { currentLevel=1;currentView='mission';feedback=null;overlay=null;render(); }
    else if (action === 'buddy') {
      buddyOpen=!buddyOpen;
      const widget=app.querySelector('.buddy-widget');
      if(!buddyOpen){
        const bubble=widget?.querySelector('.buddy-bubble');
        bubble?.classList.add('ghost-leave');
        if(bubble) window.setTimeout(()=>{if(!buddyOpen) bubble.remove();},260);
        widget?.querySelector('.buddy-button')?.setAttribute('aria-expanded','false');
      } else if(widget) {
        widget.outerHTML=buddyView();
        app.querySelector('.buddy-button')?.focus();
        clearTimeout(novaTimer); novaTimer=window.setTimeout(fadeNova,4200);
      }
    }
    else if (action==='route-choice') {
      if(button.dataset.value==='isolate'){ rememberDecision('doğrulanmayan rota kaydı ayrıldı'); overlay=null; render(); }
      else { learning('routes2','wrong','doğrulanmayan kayıt'); showOverlay('route-interrupt'); announce('Doğrulanmamış kayıtları delile eklememelisin.'); }
    }
    else if (action === 'phish-retry') { startChallenge(); }
    else if (action === 'phish-link') {
      if(profile.ransomware || profile.phishingSolved || !profile.smsReady) return;
      startChallenge();
    }
    else if (action === 'report-sms') {
      if(!profile.smsReady || profile.phishingSolved) return;
      profile.phishingSolved=true; earn('phishing'); rememberDecision('sahte mesaj bildirildi'); showOverlay('phish-success');
    }
    else if (action === 'hack-node') {
      if (!hackGame || overlay !== 'phish-challenge') return;
      if (button.dataset.value === hackGame.target) {
        sound('pass');
        if (hackGame.round >= hackGame.total) {
          clearTimeout(challengeTimer);
          hackGame = null;
          profile.phishingSolved = true;
          earn('phishing');
          rememberDecision('hack mini oyunuyla engellendi');
          overlay = 'phish-success';
          save(); render();
        } else {
          initHackRound(hackGame.round + 1);
          render();
        }
      } else {
        sound('fail');
        hackGame.strikes++;
        if (hackGame.strikes >= hackGame.maxStrikes) {
          triggerRansomware('hack mini oyunu başarısız');
        } else {
          hackGame.note = 'Hatalı düğüm! 1 hakkın kaldı — doğru imzayı seç.';
          render();
        }
      }
    }
    else if (action === 'phish-answer') {
      clearTimeout(challengeTimer);
      if(button.dataset.value==='sender') { showOverlay('phish-isolate'); return; }
      if(button.dataset.value==='block') { profile.phishingSolved=true; earn('phishing'); rememberDecision('bağlantı kesildi'); overlay='phish-success'; }
      else { triggerRansomware('kurtarma başladı'); return; }
      save(); render();
    }
    else if (action==='official-accept' && profile.phishingSolved && !profile.officialVerified) {
      rememberDecision('resmi kod doğrulandı'); earn('verify');
      profile.officialVerified=true; profile.casePhase='routes1'; save(); render();
    }
    else if (action==='official-reject' && profile.phishingSolved && !profile.officialVerified) {
      rememberDecision('resmi mesaj reddedildi'); learning('verify','wrong','resmi mesaj'); profile.officialRejected=true; save(); render();
    }
    else if (action==='file-report' && profile.casePhase==='final' && !profile.caseReported) {
      currentView='file'; fileTab='match'; render();
    }
    else if (action==='export-learning') exportLearning();
    else if (action==='toggle-sound') { profile.soundOn=!profile.soundOn; save(); sound('notice'); render(); }
    else if (action === 'back-messages') { overlay=null; currentView='messages'; render(); }
    else if (action === 'defense-slot') {
      const index=Number(button.dataset.defenseSlot), key=String(profile.incidentStage), blocks=Array.isArray(profile.defenseBlocks[key])?profile.defenseBlocks[key]:[];
      if(blocks[index]){blocks[index]=null;defenseSelectedSlot=index;}else defenseSelectedSlot=index;
      profile.defenseBlocks[key]=blocks;feedback=null;save();render();
    }
    else if (action === 'defense-block') {
      if(suppressClick){suppressClick=false;return;}
      const key=String(profile.incidentStage), blocks=Array.isArray(profile.defenseBlocks[key])?profile.defenseBlocks[key]:[];
      let index=defenseSelectedSlot;
      if(index===null) index=[0,1,2].find(i=>!blocks[i]);
      if(index===undefined || index<0){announce('Önce doldurmak istediğin bloğu seç.');return;}
      placeDefenseBlock(index,button.dataset.value);
    }
    else if (action === 'install-pwa' && installPrompt) { installPrompt.prompt(); installPrompt.userChoice.then(()=>{installPrompt=null;render();}); }
    else if (action === 'view-file') { overlay=null; currentView='file'; render(); }
    else if (action === 'level') chooseLevel(Number(button.dataset.value));
    else if (action === 'next') chooseLevel(currentLevel+1);
    else if (action === 'run') runLevel();
    else if (action === 'editor-mode') { writingCode=button.dataset.value==='code'; feedback=null; render(); }
    else if (action === 'hint') { hintVisible=!hintVisible; if(hintVisible) learning('atelier-'+currentLevel,'hint'); render(); }
    else if (action === 'reset') {
      const level=LEVELS[currentLevel-1];
      if(writingCode) delete profile.drafts[level.id]; else profile.blocks[level.id]=[];
      selectedSlot=null; feedback=null; save(); render(); announce('Görev kodu sıfırlandı.');
    }
    else if (action === 'buy') {
      const tool=tools.find(t=>t.id===button.dataset.value);
      if(tool && !profile.unlockedTools.includes(tool.id) && profile.coins>=tool.price){profile.coins-=tool.price;profile.unlockedTools.push(tool.id);save();render();announce(tool.name+' envanterine eklendi.');}
    }
    else if (action === 'use-tool') {
      const id=button.dataset.value;
      const result={
        packet:{title:'PAKET ANALİZÖRÜ / SONUÇ',message:'Örnek trafik: 40, 100, 140. Eşik 100 ise yalnızca 140 bu eşiği aşar.'},
        firewall:{title:'GÜVENLİK DUVARI / SONUÇ',message:'Koşul doğruysa ilgili savunma eylemi çalışır. Yanlışsa varsa else yolu seçilir.'},
        trace:{title:'İZ TAKİPÇİSİ / SONUÇ',message:'Kayıtlar sırayla incelenir. Listelerde ilk öğenin sıra numarası 0’dır.'}
      };
      if(profile.unlockedTools.includes(id) && result[id]) {toolOutput=result[id];render();announce(toolOutput.title+': '+toolOutput.message);}
    }
    else if (action === 'logout') {
      syncIncidentClock();
      clearTimeout(incidentTimer); clearTimeout(smsTimer); clearTimeout(waveTimer); clearTimeout(challengeTimer); clearTimeout(noticeTimer); clearTimeout(novaTimer); visibleSince=null;
      try { localStorage.removeItem(activeKey); } catch (_) {}
      activeId=null; profile=null; overlay=null; notificationVisible=''; render();
    }
    else if (action === 'close-modal') { overlay=null; render(); }
    else if (action === 'finale') showOverlay('finale');
    else if (action === 'clear-data') showOverlay('reset-first');
    else if (action === 'reset-next') showOverlay('reset-final');
    else if (action === 'reset-confirm') {
      clearTimeout(incidentTimer); clearTimeout(smsTimer); clearTimeout(waveTimer); clearTimeout(challengeTimer); clearTimeout(noticeTimer); clearTimeout(novaTimer); visibleSince=null; notificationVisible='';
      feedback=null; bruteFeedback=null; recoveryChoice=''; buddyOpen=false; tutorialStep=0; labResults={}; labPicks={};
      try { localStorage.removeItem(storageKey); localStorage.removeItem(activeKey); } catch (_) {}
      profiles={};activeId=null;profile=null;overlay=null;render();
    }
  });

  app.addEventListener('change', event => {
    if(event.target.dataset?.evidence){ profile.evidenceMatch[event.target.dataset.evidence]=event.target.value; save(); }
    if(event.target.id==='level-select') chooseLevel(Number(event.target.value));
  });
  app.addEventListener('input',event=>{
    if(profile&&event.target.id==='advanced-code'){
      profile.drafts[currentLevel]=event.target.value.slice(0,8000);
      save();
    }
  });
  window.addEventListener('beforeinstallprompt', event=>{event.preventDefault();installPrompt=event;render();});
  window.addEventListener('appinstalled',()=>{installPrompt=null;render();});
  if('serviceWorker' in navigator && location.protocol!=='file:') navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
  function cacheDragSlots() {
    if (!drag || typeof app.querySelectorAll !== 'function') return;
    const nodes = app.querySelectorAll('.slot');
    const cached = [];
    for (const el of nodes) {
      const ok = drag.board ? el.dataset.board === drag.board : !el.dataset.board;
      if (!ok || typeof el.getBoundingClientRect !== 'function') continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) cached.push({ el, left: r.left - 10, right: r.right + 10, top: r.top - 10, bottom: r.bottom + 10 });
    }
    drag.slots = cached;
  }

  app.addEventListener('pointerdown', event => {
    const block=event.target.closest('.code-block');
    if(!block || !profile || event.button!==0) return;
    if(suppressClick) suppressClick=false;
    drag={element:block,pointerId:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,board:block.dataset.board,value:block.dataset.value || LEVELS[currentLevel-1].options[Number(block.dataset.index)],moving:false,ghost:null,target:null,slots:null,frame:0};
    try { block.setPointerCapture(event.pointerId); } catch (_) {}
  });
  app.addEventListener('pointermove', event => {
    if(!drag || drag.pointerId!==event.pointerId) return;
    drag.lastX=event.clientX; drag.lastY=event.clientY;
    if(!drag.moving && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>6) {
      drag.moving=true;
      drag.element.classList?.add('is-dragging');
      drag.ghost=drag.element.cloneNode(true);
      drag.ghost.classList.add('drag-ghost');
      drag.ghost.removeAttribute('data-action');
      drag.ghost.style.transform='translate3d('+event.clientX+'px,'+event.clientY+'px,0) translate(-50%,-50%) scale(1.03)';
      document.body.appendChild(drag.ghost);
      cacheDragSlots();
    }
    if(!drag.moving) return;
    event.preventDefault();
    if(window.requestAnimationFrame){
      if(!drag.frame) drag.frame=window.requestAnimationFrame(dragTick);
    } else {
      applyDragFrame();
    }
  });
  function fadeNova() {
    if(!buddyOpen) return;
    buddyOpen=false;
    const widget=app.querySelector('.buddy-widget');
    const bubble=widget?.querySelector('.buddy-bubble');
    bubble?.classList.add('ghost-leave');
    widget?.querySelector('.buddy-button')?.setAttribute('aria-expanded','false');
    if(bubble) window.setTimeout(()=>bubble.remove(),260);
  }

  function updateDrop(x,y) {
    let target=null;
    if(drag.slots && drag.slots.length){
      for(let i=0;i<drag.slots.length;i++){
        const s=drag.slots[i];
        if(x>=s.left && x<=s.right && y>=s.top && y<=s.bottom){ target=s.el; break; }
      }
    } else {
      const candidate=document.elementFromPoint(x,y)?.closest('.slot');
      target=candidate&&(drag.board?candidate.dataset.board===drag.board:!candidate.dataset.board)?candidate:null;
    }
    if(drag.target===target) return;
    drag.target?.classList.remove('drag-over');
    drag.target=target;
    target?.classList.add('drag-over');
  }

  function applyDragFrame() {
    if(!drag?.moving) return;
    if(drag.ghost) drag.ghost.style.transform='translate3d('+drag.lastX+'px,'+drag.lastY+'px,0) translate(-50%,-50%) scale(1.03)';
    const panel=app.querySelector(overlay?'.modal':'.phone-screen');
    if(panel && typeof panel.getBoundingClientRect==='function'){
      const area=panel.getBoundingClientRect(), y=drag.lastY;
      const delta=y<area.top+46?-8:y>area.bottom-46?8:0;
      if(delta){
        const prevTop=panel.scrollTop;
        panel.scrollTop+=delta;
        if(panel.scrollTop!==prevTop) cacheDragSlots();
      }
    }
    updateDrop(drag.lastX,drag.lastY);
  }

  function dragTick() {
    if(!drag?.moving){ if(drag) drag.frame=0; return; }
    drag.frame=0;
    applyDragFrame();
    const panel=app.querySelector(overlay?'.modal':'.phone-screen');
    if(panel && typeof panel.getBoundingClientRect==='function'){
      const area=panel.getBoundingClientRect(), y=drag.lastY;
      if(y<area.top+46 || y>area.bottom-46) drag.frame=window.requestAnimationFrame(dragTick);
    }
  }

  function finishDrag(event) {
    if(!drag || drag.pointerId!==event.pointerId) return;
    const old=drag;
    if(old.moving && event.type!=='pointercancel') updateDrop(old.lastX,old.lastY);
    drag=null;
    if(old.frame) window.cancelAnimationFrame?.(old.frame);
    old.element.classList?.remove('is-dragging');
    if(old.ghost) old.ghost.remove();
    if(old.target) old.target.classList.remove('drag-over');
    if(old.moving){suppressClick=true;setTimeout(()=>{suppressClick=false;},50);if(old.target && event.type!=='pointercancel'){if(old.target.dataset.board && old.target.dataset.board===old.board) placeLabBlock(old.board,old.value);else if(old.target.hasAttribute('data-defense-slot')&&!old.board)placeDefenseBlock(Number(old.target.dataset.defenseSlot),old.value);else if(!old.board&&!old.target.dataset.board) placeBlock(Number(old.target.dataset.slot),old.value);}}
  }
  app.addEventListener('pointerup',finishDrag);
  app.addEventListener('pointercancel',finishDrag);
  document.addEventListener('visibilitychange',()=>{syncIncidentClock();scheduleWave();syncClips?.();});
  window.addEventListener('pagehide',()=>{
    syncIncidentClock();
    clearTimeout(incidentTimer);
    visibleSince=null;
  });
  window.addEventListener('pageshow',syncIncidentClock);
  render(); syncIncidentClock(); scheduleSms(); scheduleWave();
})();


/* Three.js WebGL 3B Dünya ve Canlı DDoS Simülasyonu */
(function () {
  if (!window.MutationObserver || !window.matchMedia || !window.THREE) return;

  const THREE = window.THREE;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const MOTION_KEY = 'nexus-globe-motion';
  const EARTH_SRC = window.NEXUS_EARTH_TEXTURE || './assets/earth.jpg';
  const MAX_PACKETS = 54;
  const TRAIL_SEGMENTS = 10;
  const MAX_RINGS = 16;

  // Geographically accurate global botnet / network nodes [lat, lon]
  const ORIGIN_COORDS = [
    [40.71, -74.01], [51.51, -0.13], [50.11, 8.68], [55.76, 37.62],
    [35.68, 139.65], [1.35, 103.82], [-23.55, -46.63], [-33.87, 151.21],
    [19.08, 72.88], [37.57, 126.98], [47.61, -122.33], [-26.20, 28.05],
    [30.04, 31.24], [43.65, -79.38], [39.90, 116.41], [52.37, 4.90]
  ];
  const TARGET_PRIMARY = [39.93, 32.86]; // A Şirketi (Türkiye)
  const TARGET_EDGES = [TARGET_PRIMARY, [50.11, 8.68], [38.91, -77.04]];

  // Colors: Red (attack), Amber (filtered), Cyan (normal)
  const COL_ATTACK = new THREE.Color(0xe5484d);
  const COL_FILTERED = new THREE.Color(0xe5a938);
  const COL_NORMAL = new THREE.Color(0x38bdd9);

  let canvas = null;
  let mapEl = null;
  let toggleEl = null;
  let rateEl = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let earthGroup = null;
  let earthMaterial = null;
  let earthTexture = null;
  let resizeObserver = null;
  let rafId = 0;
  let lastTime = 0;
  let simTime = 0;
  let lastRateTick = 0;
  let fpsFrames = 0;
  let fpsAccum = 0;
  let measuredFps = 0;

  let incoming = 0;
  let blockedRatio = 0;
  let active = false;
  let stage = -1;
  let nextSpawn = 0;
  let spawnSeq = 0;

  // Interactive 3D rotation state
  let dragging = false;
  let dragMoved = false;
  let suppressClick = false;
  let startX = 0, startY = 0, lastX = 0, lastY = 0;
  let velY = 0, velX = 0;
  let rotY = -2.14; // Faces Europe / Turkey initially
  let rotX = 0.34;
  let needsRender = true;

  // Motion preference + manual override
  let userMotion = null;
  try { userMotion = window.localStorage?.getItem(MOTION_KEY) || null; } catch (_) {}

  function isAnimating() {
    if (userMotion === 'play') return true;
    if (userMotion === 'pause') return false;
    return true;
  }

  function motionScale() {
    if (userMotion === 'play') return 1.0;
    return reducedQuery.matches ? 0.45 : 1.0;
  }

  function renderNow() {
    if (!renderer || !scene || !camera || !earthGroup) return;
    earthGroup.rotation.set(rotX, rotY, 0);
    renderer.render(scene, camera);
    needsRender = false;
  }

  function syncToggleUI() {
    if (!toggleEl) return;
    const playing = isAnimating();
    toggleEl.textContent = playing ? 'Duraklat' : 'Oynat';
    toggleEl.setAttribute('aria-pressed', String(playing));
    toggleEl.setAttribute('aria-label', playing ? '3B dünya animasyonunu duraklat' : '3B dünya animasyonunu başlat');
  }

  function latLonToVec3(latDeg, lonDeg, radius) {
    const phi = (90 - latDeg) * (Math.PI / 180);
    const theta = (lonDeg + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  function orientToSurface(obj, pos) {
    obj.position.copy(pos);
    obj.lookAt(pos.clone().multiplyScalar(2));
  }

  // Build crisp 1px latitude/longitude wireframe on radius 1.003
  function buildGraticule(radius) {
    const verts = [];
    const latSteps = [-60, -30, 0, 30, 60];
    const segs = 72;
    for (const lat of latSteps) {
      for (let i = 0; i < segs; i++) {
        const a = latLonToVec3(lat, -180 + (i / segs) * 360, radius);
        const b = latLonToVec3(lat, -180 + ((i + 1) / segs) * 360, radius);
        verts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    for (let lon = -180; lon < 180; lon += 30) {
      const mSegs = 48;
      for (let i = 0; i < mSegs; i++) {
        const latA = -84 + (i / mSegs) * 168;
        const latB = -84 + ((i + 1) / mSegs) * 168;
        const a = latLonToVec3(latA, lon, radius);
        const b = latLonToVec3(latB, lon, radius);
        verts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x4b6882,
      transparent: true,
      opacity: 0.22
    });
    return new THREE.LineSegments(geo, mat);
  }

  // Clean, matte corporate cartography shader (no bloom, no neon glow)
  function createEarthMaterial(tex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uHasMap: { value: 0.0 },
        uLightDir: { value: new THREE.Vector3(0.55, 0.45, 0.72).normalize() }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vNormalView;',
        'varying vec3 vViewPos;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
        '  vViewPos = -mvPos.xyz;',
        '  vNormalView = normalize(normalMatrix * normal);',
        '  gl_Position = projectionMatrix * mvPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uMap;',
        'uniform float uHasMap;',
        'uniform vec3 uLightDir;',
        'varying vec2 vUv;',
        'varying vec3 vNormalView;',
        'varying vec3 vViewPos;',
        'void main() {',
        '  vec3 N = normalize(vNormalView);',
        '  vec3 V = normalize(vViewPos);',
        '  float diff = clamp(dot(N, uLightDir) * 0.45 + 0.62, 0.28, 1.0);',
        '  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2) * 0.14;',
        '  vec3 ocean = vec3(0.047, 0.065, 0.090);',
        '  vec3 col = ocean;',
        '  if (uHasMap > 0.5) {',
        '    vec3 tex = texture2D(uMap, vUv).rgb;',
        '    float luma = dot(tex, vec3(0.299, 0.587, 0.114));',
        '    float land = smoothstep(0.11, 0.25, luma);',
        '    vec3 landBase = mix(vec3(0.17, 0.27, 0.36), vec3(0.32, 0.46, 0.58), clamp(luma * 1.4, 0.0, 1.0));',
        '    col = mix(ocean, landBase, land);',
        '  }',
        '  col = col * diff + vec3(0.36, 0.52, 0.66) * rim;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
  }

  // Scene objects pool for zero per-frame allocations
  let routeData = [];
  let packetPool = [];
  let ringPool = [];

  function buildScene() {
    scene = new THREE.Scene();
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 420));
    const h = Math.max(180, Math.round(rect.height || 240));

    camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 50);
    camera.position.set(0, 0, 3.55);

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0);

    earthGroup = new THREE.Group();
    earthGroup.rotation.set(rotX, rotY, 0);
    scene.add(earthGroup);

    // 1. Real 3D SphereGeometry with geographically accurate Earth texture
    const earthGeo = new THREE.SphereGeometry(1, 64, 48);
    earthTexture = new THREE.Texture();
    earthTexture.minFilter = THREE.LinearFilter;
    earthTexture.magFilter = THREE.LinearFilter;
    earthTexture.generateMipmaps = false;

    earthMaterial = createEarthMaterial(earthTexture);
    const earthMesh = new THREE.Mesh(earthGeo, earthMaterial);
    earthGroup.add(earthMesh);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!earthTexture || !earthMaterial) return;
      earthTexture.image = img;
      earthTexture.needsUpdate = true;
      earthMaterial.uniforms.uHasMap.value = 1.0;
      renderNow();
    };
    img.src = EARTH_SRC;

    // 2. Thin, clean latitude/longitude wireframe rotating with the Earth
    earthGroup.add(buildGraticule(1.003));

    // 3. Global origin markers & target reticle (locked to Earth surface)
    const pinGeo = new THREE.SphereGeometry(0.013, 8, 8);
    const originMat = new THREE.MeshBasicMaterial({
      color: active ? COL_ATTACK : COL_NORMAL
    });
    routeData = [];
    const primaryPos = latLonToVec3(TARGET_PRIMARY[0], TARGET_PRIMARY[1], 1.006);

    ORIGIN_COORDS.forEach(([lat, lon], idx) => {
      const originPos = latLonToVec3(lat, lon, 1.006);
      const pin = new THREE.Mesh(pinGeo, originMat);
      pin.position.copy(originPos);
      earthGroup.add(pin);

      const destCoord = idx < 12 ? TARGET_PRIMARY : TARGET_EDGES[idx % TARGET_EDGES.length];
      const destPos = latLonToVec3(destCoord[0], destCoord[1], 1.006);
      const dist = originPos.distanceTo(destPos);
      const mid = originPos.clone().add(destPos).normalize().multiplyScalar(1.0 + 0.14 + dist * 0.22);
      const curve = new THREE.QuadraticBezierCurve3(originPos, mid, destPos);

      // Subtle thin 3D route guide curve
      const curvePts = curve.getPoints(40);
      const routeGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const routeMat = new THREE.LineBasicMaterial({
        color: active ? (idx < 12 ? 0xb84045 : 0x8f6b32) : 0x2f7f94,
        transparent: true,
        opacity: active ? 0.2 : 0.16
      });
      earthGroup.add(new THREE.Line(routeGeo, routeMat));

      routeData.push({ curve, primary: idx < 12 });
    });

    // Primary target marker (clean crisp reticle, zero blur)
    const targetDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 10, 10),
      new THREE.MeshBasicMaterial({ color: active ? COL_ATTACK : COL_NORMAL })
    );
    targetDot.position.copy(primaryPos);
    earthGroup.add(targetDot);

    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.032, 0.04, 32),
      new THREE.MeshBasicMaterial({
        color: active ? COL_ATTACK : COL_NORMAL,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      })
    );
    orientToSurface(reticle, primaryPos.clone().multiplyScalar(1.002));
    earthGroup.add(reticle);

    // Subtle defense filter perimeter ring when filtering is active
    if (active && blockedRatio > 0.05) {
      const perimeter = new THREE.Mesh(
        new THREE.RingGeometry(0.088, 0.094, 40),
        new THREE.MeshBasicMaterial({
          color: COL_FILTERED,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55
        })
      );
      orientToSurface(perimeter, primaryPos.clone().multiplyScalar(1.004));
      earthGroup.add(perimeter);
    }

    // 4. Pre-allocated pool of 3D animated traffic pulse trails
    packetPool = [];
    for (let i = 0; i < MAX_PACKETS; i++) {
      const positions = new Float32Array(TRAIL_SEGMENTS * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: COL_NORMAL,
        transparent: true,
        opacity: 0.92
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.frustumCulled = false;
      earthGroup.add(line);
      packetPool.push({
        line, geo, mat, positions,
        active: false, routeIdx: 0, t: 0, speed: 0.5, stop: 1, type: 'normal'
      });
    }

    // 5. Pre-allocated pool of crisp 3D impact / filter rings
    ringPool = [];
    const ringGeo = new THREE.RingGeometry(0.014, 0.02, 24);
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: COL_ATTACK,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      earthGroup.add(mesh);
      ringPool.push({ mesh, mat, active: false, age: 0, duration: 0.55 });
    }

    // Seed initial visible packets so frame 1 already shows live traffic topology
    seedInitialPackets();
  }

  function configurePacket(p, routeIdx, initialT) {
    const id = spawnSeq++;
    const isWave2 = active && stage === 2;
    const isClean = !active || (id % 9 === 0);
    const isFiltered = active && !isClean && (((id * 37) % 100) / 100 < blockedRatio);

    p.active = true;
    p.routeIdx = routeIdx;
    p.t = initialT;
    p.stop = isFiltered ? 0.78 : 1.0;
    p.type = isClean ? 'normal' : isFiltered ? 'filtered' : 'attack';
    p.speed = isClean ? 0.32 : (isWave2 ? 0.72 : 0.56) + (id % 4) * 0.06;
    p.mat.color.copy(isClean ? COL_NORMAL : isFiltered ? COL_FILTERED : COL_ATTACK);
    p.line.visible = true;
    updatePacketGeometry(p);
  }

  function seedInitialPackets() {
    const count = active ? (stage === 2 ? 22 : 16) : 6;
    for (let i = 0; i < count && i < packetPool.length; i++) {
      configurePacket(packetPool[i], (i * 3) % routeData.length, (i / count) * 0.82);
    }
  }

  const tmpVec = new THREE.Vector3();
  function updatePacketGeometry(p) {
    const curve = routeData[p.routeIdx].curve;
    const trailLen = p.type === 'normal' ? 0.12 : 0.16;
    const pos = p.positions;
    for (let s = 0; s < TRAIL_SEGMENTS; s++) {
      const u = Math.max(0, Math.min(p.stop, p.t - (s / (TRAIL_SEGMENTS - 1)) * trailLen));
      curve.getPoint(u, tmpVec);
      const idx = s * 3;
      pos[idx] = tmpVec.x;
      pos[idx + 1] = tmpVec.y;
      pos[idx + 2] = tmpVec.z;
    }
    p.geo.attributes.position.needsUpdate = true;
  }

  function triggerRing(routeIdx, stopT, type) {
    for (let i = 0; i < ringPool.length; i++) {
      const r = ringPool[i];
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.duration = type === 'filtered' ? 0.42 : 0.55;
        r.mat.color.copy(type === 'normal' ? COL_NORMAL : type === 'filtered' ? COL_FILTERED : COL_ATTACK);
        r.mat.opacity = 0.75;
        const hitPos = routeData[routeIdx].curve.getPoint(stopT).clone();
        orientToSurface(r.mesh, hitPos);
        r.mesh.scale.setScalar(1);
        r.mesh.visible = true;
        return;
      }
    }
  }

  function updateTraffic(dt) {
    const isWave2 = active && stage === 2;
    const scale = Math.min(1, incoming / 1500000);
    const maxConcurrent = active ? (isWave2 ? 48 : 34) : 10;
    const spawnInterval = active ? (isWave2 ? 0.065 : 0.095) * (1.25 - scale * 0.3) : 0.34;

    nextSpawn -= dt;
    if (nextSpawn <= 0) {
      let activeCount = 0;
      for (let i = 0; i < packetPool.length; i++) if (packetPool[i].active) activeCount++;
      const batch = active ? (isWave2 ? 3 : 2) : 1;
      for (let b = 0; b < batch && activeCount < maxConcurrent; b++) {
        const slot = packetPool.find(p => !p.active);
        if (!slot) break;
        configurePacket(slot, (spawnSeq * 5 + b * 3) % routeData.length, 0);
        activeCount++;
      }
      nextSpawn = spawnInterval;
    }

    for (let i = 0; i < packetPool.length; i++) {
      const p = packetPool[i];
      if (!p.active) continue;
      p.t += p.speed * dt;
      if (p.t >= p.stop) {
        triggerRing(p.routeIdx, p.stop, p.type);
        p.active = false;
        p.line.visible = false;
        continue;
      }
      updatePacketGeometry(p);
    }

    for (let i = 0; i < ringPool.length; i++) {
      const r = ringPool[i];
      if (!r.active) continue;
      r.age += dt;
      const progress = r.age / r.duration;
      if (progress >= 1) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      r.mesh.scale.setScalar(1 + progress * 2.4);
      r.mat.opacity = (1 - progress) * 0.72;
    }
  }

  function updateHudRate() {
    if (!rateEl || simTime - lastRateTick < 0.4) return;
    lastRateTick = simTime;
    const base = Math.max(120, Math.round(incoming / 60));
    const jitter = active
      ? Math.round((Math.sin(simTime * 5.2) * 0.04 + (Math.random() - 0.5) * 0.03) * base)
      : Math.round((Math.random() - 0.5) * 18);
    rateEl.textContent = Math.max(60, base + jitter).toLocaleString('tr-TR') + ' pkt/sn';
  }

  function syncSize() {
    if (!canvas || !renderer || !camera) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 420));
    const h = Math.max(180, Math.round(rect.height || 240));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderNow();
  }

  function animate(now) {
    rafId = 0;
    if (!canvas?.isConnected || !renderer || document.hidden) {
      lastTime = 0;
      return;
    }

    const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    fpsFrames++;
    fpsAccum += rawDt;
    if (fpsAccum >= 0.5) {
      measuredFps = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0;
      fpsAccum = 0;
    }

    const playing = isAnimating();
    const mScale = motionScale();
    if (playing) {
      const scaledDt = dt * mScale;
      simTime += scaledDt;
      if (!dragging) {
        const autoSpeed = 0.28; // Smooth continuous 3D revolution around Earth's axis
        rotY += autoSpeed * scaledDt + velY;
        rotX = Math.max(-1.05, Math.min(1.05, rotX + velX));
        velY *= Math.pow(0.08, dt);
        velX *= Math.pow(0.08, dt);
      }
      updateTraffic(scaledDt);
      updateHudRate();
      needsRender = true;
    } else if (!dragging && (Math.abs(velY) > 0.0001 || Math.abs(velX) > 0.0001)) {
      rotY += velY;
      rotX = Math.max(-1.05, Math.min(1.05, rotX + velX));
      velY *= Math.pow(0.05, dt);
      velX *= Math.pow(0.05, dt);
      needsRender = true;
    }

    if (needsRender) {
      earthGroup.rotation.set(rotX, rotY, 0);
      renderer.render(scene, camera);
      needsRender = false;
    }

    if (playing || dragging || Math.abs(velY) > 0.0001 || Math.abs(velX) > 0.0001) {
      rafId = requestAnimationFrame(animate);
    } else {
      lastTime = 0;
    }
  }

  function ensureLoop() {
    if (!rafId && renderer && canvas?.isConnected && !document.hidden) {
      lastTime = 0;
      rafId = requestAnimationFrame(animate);
    }
  }

  function bindControls(map, toggle) {
    if (!map.dataset.webglBound) {
      map.dataset.webglBound = '1';
      map.addEventListener('pointerdown', (e) => {
        if (e.button && e.button !== 0) return;
        dragging = true;
        dragMoved = false;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        velY = 0;
        velX = 0;
        map.setPointerCapture?.(e.pointerId);
        ensureLoop();
      });
      map.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 7) dragMoved = true;
        if (dragMoved) {
          velY = dx * 0.008;
          velX = dy * 0.006;
          rotY += velY;
          rotX = Math.max(-1.05, Math.min(1.05, rotX + velX));
          needsRender = true;
          ensureLoop();
        }
      });
      const finishPointer = () => {
        if (!dragging) return;
        dragging = false;
        if (dragMoved) {
          suppressClick = true;
          window.setTimeout(() => { suppressClick = false; }, 140);
        }
        ensureLoop();
      };
      map.addEventListener('pointerup', finishPointer);
      map.addEventListener('pointercancel', finishPointer);
      map.addEventListener('click', (e) => {
        if (suppressClick) {
          e.preventDefault();
          e.stopImmediatePropagation();
          suppressClick = false;
        }
      }, true);
    }

    if (toggle && !toggle.dataset.webglBound) {
      toggle.dataset.webglBound = '1';
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        userMotion = isAnimating() ? 'pause' : 'play';
        try { window.localStorage?.setItem(MOTION_KEY, userMotion); } catch (_) {}
        syncToggleUI();
        needsRender = true;
        if (isAnimating()) ensureLoop();
      });
    }
  }

  function disposeScene() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    lastTime = 0;
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (scene) {
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    if (earthTexture) {
      earthTexture.dispose();
      earthTexture = null;
    }
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    scene = null;
    camera = null;
    earthGroup = null;
    earthMaterial = null;
    routeData = [];
    packetPool = [];
    ringPool = [];
    canvas = null;
    mapEl = null;
    toggleEl = null;
    rateEl = null;
  }

  function mount() {
    const nextCanvas = document.querySelector('.nx-map .nx-earth-canvas');
    if (!nextCanvas) {
      if (renderer) disposeScene();
      return;
    }
    if (nextCanvas !== canvas) {
      disposeScene();
      canvas = nextCanvas;
      mapEl = canvas.parentElement;
      const shell = mapEl.parentElement;
      toggleEl = shell?.querySelector('[data-holo-toggle]') || null;
      rateEl = mapEl.querySelector('[data-holo-rate]') || null;
      incoming = Number(mapEl.dataset.incoming) || 0;
      blockedRatio = incoming ? Math.min(1, Number(mapEl.dataset.blocked) / incoming) : 0;
      stage = Number(mapEl.dataset.stage);
      active = mapEl.classList.contains('nx-map-attack');
      simTime = 0;
      lastRateTick = 0;
      nextSpawn = 0;
      spawnSeq = 0;

      try {
        mapEl.classList.add('nx-map-rendered');
        buildScene();
        bindControls(mapEl, toggleEl);
        syncToggleUI();
        if (window.ResizeObserver) {
          resizeObserver = new ResizeObserver(syncSize);
          resizeObserver.observe(canvas);
        }
        renderNow();
        if (isAnimating()) ensureLoop();
      } catch (err) {
        console.error('Nexus WebGL 3B sahne başlatılamadı:', err);
        disposeScene();
      }
    } else if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      lastTime = 0;
    } else if (isAnimating()) {
      ensureLoop();
    }
  }

  // Read-only telemetry accessor for diagnostics
  Object.defineProperty(window, '__NEXUS_3D__', {
    configurable: true,
    get() {
      return {
        engine: 'three-webgl',
        mounted: Boolean(renderer && canvas?.isConnected),
        animating: Boolean(rafId),
        rotationY: rotY,
        rotationX: rotX,
        fps: measuredFps,
        activePackets: packetPool.filter(p => p.active).length
      };
    }
  });

  new MutationObserver(mount).observe(document.getElementById('app'), { childList: true, subtree: true });
  document.addEventListener('visibilitychange', mount);
  window.addEventListener('resize', syncSize);
  reducedQuery.addEventListener?.('change', () => {
    syncToggleUI();
    if (isAnimating()) ensureLoop();
  });
  mount();
})();

/* Canlı WAF Telemetri ve Olay Akışı (Nexus Konsol) */
(function () {
  if (!window.MutationObserver || !window.setInterval) return;

  let timer = 0;
  let seq = 0;

  function tick() {
    if (document.hidden) return;
    const monitor = document.querySelector('[data-live-monitor]');
    const ticker = document.querySelector('[data-waf-ticker]');
    if (!monitor && !ticker) {
      stop();
      return;
    }
    seq++;

    if (monitor) {
      const urgent = monitor.dataset.urgent === '1';
      const baseRps = Number(monitor.dataset.rps) || 705;
      const rpsEl = monitor.querySelector('[data-live-rps]');
      if (rpsEl) {
        const jitter = urgent
          ? Math.round((Math.sin(seq * 0.9) * 0.045 + (Math.random() - 0.5) * 0.03) * baseRps)
          : Math.round((Math.random() - 0.5) * 26);
        rpsEl.textContent = Math.max(80, baseRps + jitter).toLocaleString('tr-TR') + ' pkt/sn';
      }
      const chart = monitor.querySelector('[data-live-chart]');
      if (chart) {
        const bars = chart.querySelectorAll('i');
        if (bars.length > 2) {
          const vals = Array.from(bars, b => parseFloat(b.style.getPropertyValue('--signal')) || 30);
          const last = vals[vals.length - 1];
          const load = Number(monitor.dataset.load) || 30;
          const target = urgent ? Math.min(99, Math.max(38, load + (Math.random() - 0.45) * 16)) : Math.min(44, Math.max(16, load + (Math.random() - 0.5) * 10));
          const nextVal = Math.round(last * 0.45 + target * 0.55);
          for (let i = 0; i < vals.length - 1; i++) {
            bars[i].style.setProperty('--signal', vals[i + 1] + '%');
          }
          bars[vals.length - 1].style.setProperty('--signal', nextVal + '%');
        }
      }
    }

    if (ticker) {
      const textEl = ticker.querySelector('[data-waf-ticker-text]');
      if (textEl) {
        const stage = Number(ticker.dataset.stage);
        const blockedBots = Number(ticker.dataset.blockedBots) || 0;
        const gate = ticker.dataset.gate === '1';
        const sec = String((16 + seq) % 60).padStart(2, '0');
        const paths = ['/api/login', '/api/order', '/api/session', '/'];
        const p = paths[seq % paths.length];
        let line;
        if (stage === 2) {
          const idx = (seq % 4);
          if (idx === 0) line = `[02:18:${sec}] 200 OK · deniz (192.0.2.14) → ${p}`;
          else {
            const botNum = idx;
            const ip = `192.0.2.${14 + botNum * 17}`;
            line = botNum <= blockedBots
              ? `[02:18:${sec}] 403 DROP · bot${botNum} (${ip}) → WAF kural #${botNum}`
              : `[02:18:${sec}] 429 FLOOD · bot${botNum} (${ip}) → ${p}`;
          }
        } else if (gate) {
          line = seq % 2 === 0
            ? `[02:18:${sec}] 403 DROP · bot (192.0.2.31) → geçici kapı kapalı`
            : `[02:18:${sec}] 503 BEKLE · deniz (192.0.2.14) → kuyrukta bekliyor`;
        } else {
          line = seq % 3 === 0
            ? `[02:18:${sec}] 200 OK · ece (192.0.2.65) → ${p}`
            : `[02:18:${sec}] 429 FLOOD · bot (192.0.2.31) → ${p} · yoğun istek`;
        }
        textEl.textContent = line;
      }
    }
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = 0;
    }
  }

  function sync() {
    if (document.hidden || (!document.querySelector('[data-live-monitor]') && !document.querySelector('[data-waf-ticker]'))) {
      stop();
      return;
    }
    if (!timer) {
      timer = setInterval(tick, 900);
    }
  }

  new MutationObserver(sync).observe(document.getElementById('app'), { childList: true, subtree: true });
  document.addEventListener('visibilitychange', sync);
  sync();
})();
