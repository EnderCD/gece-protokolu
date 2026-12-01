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
  let introLineIndex = 0;
  let miniIfSolved = false;
  let miniIfWrong = '';
  let miniIfReaction = null;
  let novaFocus = null;
  let novaLastLine = '';
  let novaLastMood = 'warm';
  let novaIdleTimer = null;
  let novaIdleIdx = 0;
  let novaEntered = false;
  let wrongShakeTimer = null;
  let tutorialWrongBlock = '';

  // İleriki fazlarda harf/cümle sesi bağlamak için boş ses kancası (hook)
  const novaSpeechHooks = {
    onLineStart(_line, _meta) {},
    onChar(_char, _meta) {},
    onLineComplete(_line, _meta) {}
  };
  const novaTyping = { selector:'', tokens:[], index:0, active:false, timer:null, mood:'warm', text:'' };
  const novaMoodFaces = { happy:'^.^', excited:'>_<', curious:'o_o', alert:'>-<', neutral:'•_•', sad:'T_T', bored:'-_-', warm:'^ᴗ^' };
  const novaIdleFaces = ['•_•', '•ᴗ•', '^ᴗ^', 'o_o', '•_•', '-ᴗ-', '•_•', '^.^'];

  function parseNovaTokens(raw) {
    const text = String(raw || '');
    const tokens = [];
    const regex = /\[(titret|dalga)\]([\s\S]*?)\[\/\1\]/g;
    let last = 0, match;
    const pushChars = (str, fx) => {
      for (const char of str) tokens.push({ char, fx });
    };
    while ((match = regex.exec(text))) {
      if (match.index > last) pushChars(text.slice(last, match.index), '');
      pushChars(match[2], match[1] === 'titret' ? 'shake' : 'wave');
      last = regex.lastIndex;
    }
    if (last < text.length) pushChars(text.slice(last), '');
    return tokens;
  }

  function renderNovaTokens(tokens, count) {
    const limit = Math.min(count, tokens.length);
    let out = '';
    for (let i = 0; i < limit; i++) {
      const { char, fx } = tokens[i];
      if (!fx) out += esc(char);
      else out += `<span class="nova-fx-${fx}" style="--i:${i}">${esc(char === ' ' ? '\u00a0' : char)}</span>`;
    }
    return out;
  }

  function renderNovaOrb({ mood='warm', face='', talking=false, entering=false }={}) {
    const shownFace = face || novaMoodFaces[mood] || '•_•';
    return `<span class="nova-orb ${talking?'is-talking':''} ${entering?'is-entering':''}" data-mood="${esc(mood)}" aria-hidden="true"><em>${esc(shownFace)}</em></span>`;
  }

  function stopNovaTyping() {
    clearTimeout(novaTyping.timer);
    novaTyping.timer = null;
    novaTyping.active = false;
  }

  function setActiveOrbTalking(talking) {
    const orb = app.querySelector('.nova-center-stage .nova-orb, .nova-focus-avatar .nova-orb, .buddy-button .nova-orb');
    if (orb) orb.classList.toggle('is-talking', talking);
  }

  function completeNovaTyping() {
    if (!novaTyping.active) return false;
    stopNovaTyping();
    novaTyping.index = novaTyping.tokens.length;
    const el = app.querySelector(novaTyping.selector);
    if (el) el.innerHTML = renderNovaTokens(novaTyping.tokens, novaTyping.tokens.length);
    setActiveOrbTalking(false);
    const cue = app.querySelector('[data-nova-cue]');
    if (cue) cue.innerHTML = 'Devam için tıkla <span class="nova-caret">▾</span>';
    novaSpeechHooks.onLineComplete(novaTyping.text, { mood: novaTyping.mood });
    return true;
  }

  function startNovaTyping(selector, rawText, mood='warm') {
    stopNovaTyping();
    const el = app.querySelector(selector);
    if (!el) return;
    const tokens = parseNovaTokens(rawText);
    novaTyping.selector = selector;
    novaTyping.tokens = tokens;
    novaTyping.index = 0;
    novaTyping.active = true;
    novaTyping.mood = mood;
    novaTyping.text = rawText;
    el.innerHTML = '';
    setActiveOrbTalking(true);
    novaSpeechHooks.onLineStart(rawText, { mood });
    const step = () => {
      if (!novaTyping.active) return;
      const node = app.querySelector(novaTyping.selector);
      if (!node) { stopNovaTyping(); return; }
      novaTyping.index++;
      const current = novaTyping.tokens[novaTyping.index - 1];
      node.innerHTML = renderNovaTokens(novaTyping.tokens, novaTyping.index);
      if (current) novaSpeechHooks.onChar(current.char, { mood: novaTyping.mood, index: novaTyping.index - 1 });
      if (novaTyping.index >= novaTyping.tokens.length) {
        stopNovaTyping();
        setActiveOrbTalking(false);
        const cue = app.querySelector('[data-nova-cue]');
        if (cue) cue.innerHTML = 'Devam için tıkla <span class="nova-caret">▾</span>';
        novaSpeechHooks.onLineComplete(rawText, { mood });
        return;
      }
      const pause = current && '.!?…'.includes(current.char) ? 135 : current && ',;:'.includes(current.char) ? 75 : 22;
      novaTyping.timer = window.setTimeout(step, pause);
    };
    novaTyping.timer = window.setTimeout(step, 20);
  }

  function startNovaIdleCycle() {
    clearTimeout(novaIdleTimer);
    if (!profile || document.hidden || overlay || novaFocus) return;
    const faceEl = app.querySelector('.buddy-button .nova-orb em');
    if (!faceEl) return;
    novaIdleTimer = window.setTimeout(() => {
      if (!profile || document.hidden || overlay || novaFocus) return;
      const el = app.querySelector('.buddy-button .nova-orb em');
      if (!el) return;
      const alarm = profile.incidentActive && getTraffic().stage < 3;
      const startled = profile.ransomware || ['glitch','phish-challenge'].includes(overlay);
      if (!alarm && !startled && !novaTyping.active && !buddyOpen) {
        novaIdleIdx = (novaIdleIdx + 1) % novaIdleFaces.length;
        el.textContent = novaIdleFaces[novaIdleIdx];
      }
      startNovaIdleCycle();
    }, 3400);
  }

  function setNovaFocus(lines, { critical=false }={}) {
    const list = (Array.isArray(lines) ? lines : [lines]).map(item => typeof item === 'string' ? { text:item, mood:critical?'alert':'warm' } : item);
    if (!list.length) return;
    novaFocus = { lines: list, index: 0, critical };
    novaLastLine = list[list.length - 1].text;
    novaLastMood = list[list.length - 1].mood || (critical ? 'alert' : 'warm');
    novaLine = novaLastLine;
    buddyOpen = false;
  }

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
      learning:p.learning&&typeof p.learning==='object'&&!Array.isArray(p.learning)?p.learning:{},
      caseLog:Array.isArray(p.caseLog)?p.caseLog:[],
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
  const titles={home:'',nexus:'Nexus Security',shorts:'Zinstagram',incident:'Nexus Konsol',messages:'Mesajlar',settings:'Ayarlar',bruteforce:'Brute Force',mission:'Kodlama Atölyesi',arsenal:'Araçlar',file:'Operasyon Dosyası',trace:'İz Takibi',internal:'Nexus İç Ağ',ip:'IP Bulucu',terminal:'Terminal'};
  const time=profile.incidentStage===3?'02:29':profile.incidentActive?'02:18':'02:17';
  const parent={incident:'nexus',mission:'nexus',arsenal:'nexus',file:'nexus',trace:'nexus',internal:'nexus'};
  const back=profile.ransomware?'home':parent[currentView]||'home';
  return `<div class="app-stage"><div class="phone-device ${profile.ransomware?'is-encrypted':''}" data-screen="${currentView}">
    <header class="phone-status"><time>${time}</time><span class="camera-pill" aria-hidden="true"></span><button class="status-settings" data-action="view" data-value="settings" ${profile.ransomware?'disabled':''} aria-label="Ayarları aç"><span aria-hidden="true">◔ ▰</span> <small>89%</small> ⚙</button></header>
    ${titles[currentView]?`<header class="phone-header"><button class="phone-back" data-action="view" data-value="${back}" aria-label="Geri">‹</button><div class="phone-title"><strong>${titles[currentView]}</strong></div>${coins()}</header>`:''}
    ${notificationView()}<main class="phone-screen">${storageAvailable?'':'<div class="storage-warning">Yerel kayıt kullanılamıyor.</div>'}${content}</main>
    ${novaFocusView()}${buddyView()}<nav class="phone-nav" aria-label="Telefon kontrolleri"><button data-action="view" data-value="${back}" aria-label="Geri git">‹<span>Geri</span></button><button data-action="view" data-value="home">⌂<span>Ana ekran</span></button><button data-action="notifications">◉<span>Bildirimler</span></button></nav><div class="phone-indicator"></div>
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
    return source.replace(/\b[A-Za-z]+\b/g,token=>Object.hasOwn(lessonNames,token)?lessonNames[token]:token);
  }
  function englishExamples(html) {
    return html.replace(/<code>(.*?)<\/code>/g,(_,code)=>'<code>'+englishCode(code)+'</code>');
  }

  function makeCodeBoard(level) {
    const selected = profile.blocks[level.id] || [];
    let result = '', last = 0;
    const regex = /\{\{(\d+)\}\}/g;
    let match;
    while ((match = regex.exec(level.code))) {
      result += esc(englishCode(level.code.slice(last,match.index)));
      const index = Number(match[1]), value = selected[index];
      result += '<button type="button" class="slot '+(value?'filled ':'')+(selectedSlot===index?'selected':'')+'" data-action="slot" data-slot="'+index+'" aria-label="'+(index+1)+'. alan: '+esc(value ? englishCode(value) : 'Boş kod alanı')+'">'+(value?esc(englishCode(value)):'<span class="slot-empty">▧ DROP BLOCK</span>')+'</button>';
      last = regex.lastIndex;
    }
    return result + esc(englishCode(level.code.slice(last)));
  }

  function missionView() {
    const level = LEVELS[currentLevel-1];
    const completed = profile.completed.includes(currentLevel);
    const selection = LEVELS.map(l => '<option value="'+l.id+'" '+(l.id===currentLevel?'selected':'')+' '+(l.id>unlockedLevel()?'disabled':'')+'>'+String(l.id).padStart(2,'0')+' / '+esc(l.short)+(profile.completed.includes(l.id)?' ✓':l.id>unlockedLevel()?' · kilitli':'')+'</option>').join('');
    const blockEditor = '<p class="editor-instruction">Blokları sürükle veya dokun. Dolu bir alanı temizlemek için üzerine dokun.</p><div class="code-board"><pre class="code-lines">'+makeCodeBoard(level)+'</pre></div><div class="palette terminal-palette">'+level.options.map((value,i)=>'<button type="button" class="code-block" data-action="block" data-index="'+i+'">'+esc(englishCode(value))+'</button>').join('')+'</div>';
    const canWrite=level.mode==='code';
    const modeButtons=canWrite?'<div class="editor-mode"><button class="button ghost" data-action="editor-mode" data-value="blocks" aria-pressed="'+!writingCode+'">Bloklar</button><button class="button ghost" data-action="editor-mode" data-value="code" aria-pressed="'+writingCode+'">Kod yaz</button></div>':'';
    const editor=modeButtons+(canWrite&&writingCode?'<label for="advanced-code">Boş koşulları tamamla</label><textarea id="advanced-code" class="code-textarea" spellcheck="false" autocapitalize="off">'+esc(profile.drafts[level.id]??englishCode(level.initial))+'</textarea>':blockEditor);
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
      '<aside class="work-side"><section class="panel"><div class="panel-head"><div class="panel-title">KISA NOT</div><span class="panel-number">ÖĞREN / </span></div><div class="panel-content"><div class="lesson-heading"><span class="lesson-icon">{ }</span><div><h3>'+esc(level.lessonTitle)+'</h3><span>KODLAMA TEMELİ</span></div></div><p class="lesson-text">'+englishExamples(level.lesson)+'</p><pre class="example-code">'+esc(englishCode(level.example))+'</pre></div></section>'+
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
    ['ip','trace','IP Bulucu','gray'],['bruteforce','lock','Brute Force','yellow'],
    ['terminal','terminal','Terminal','green'],['empty','','Boş slot','gray']
  ];
  const time=profile.incidentStage===3?'02:29':profile.incidentActive?'02:18':'02:17';
  const tiles=apps.map(([view,glyph,label,tone])=>view==='empty'
    ? '<div class="app-icon empty-app" aria-label="Boş uygulama alanı"><span class="app-glyph gray">+</span><strong>Boş slot</strong></div>'
    : `<button class="app-icon ${locked?'is-locked':''}" data-action="view" data-value="${view}" ${locked&&view!=='bruteforce'?'disabled':''}><span class="app-glyph ${tone}">${icon(glyph,25)}${view==='messages'&&profile.incidentStage===3&&!profile.phishingSolved?'<i>1</i>':''}</span><strong>${label}</strong></button>`).join('');
  return `<section class="home-screen"><div class="home-welcome"><p class="home-date">Salı, 1 Aralık</p><time class="home-clock">${time}</time><h1>İyi geceler, ${esc(profile.username.split(/\s+/)[0])}.</h1></div><div class="home-apps">${locked?'<div class="home-notice">Dosyalar kilitlendi. Kurtarma uygulaması açık.</div>':''}<div class="app-grid">${tiles}</div>${installPrompt?'<button class="install-pwa" data-action="install-pwa">Ana ekrana yükle</button>':''}</div></section>`;
}

  function nexusView(){
    const live=getTraffic();
    const fault=live.stage>=0&&live.stage<3;
    const cards=[
      ['Sunucular',fault?(live.stage===0?'Yanıt yok':'Sınırlı erişim'):'3 / 3 çevrimiçi','web-01 · api-01 · dns-01'],
      ['Backend',fault?(live.stage===0?'API zaman aşımı':'Koruma etkin'):'24 ms','api-01 · sipariş ve hesap servisleri'],
      ['Domain ve DNS','DNS yanıtı 18 ms','a-sirketi.example · 203.0.113.53'],
      ['Dosya bütünlüğü','%100 doğrulandı','SHA-256 · 248 / 248 dosya'],
      ['Saklanan veriler','128,4 GB','Veri deposu · kullanım %64'],
      ['Şifreli veriler','AES-256 etkin','Durağan veriler · şifreli yedekler'],
      ['Yedekleme','3 / 3 doğrulandı','Son anlık görüntü · 02:10']
    ];
    return `<section class="app-content nexus-dashboard">
      <p class="app-kicker">NEXUS SECURITY / A ŞİRKETİ</p><h1>Varlık durumu</h1>
      <p class="app-lead">Kurgusal şirket envanteri ve hizmet durumu.</p>
      <div class="asset-grid">${cards.map(([title,value,detail],i)=>`<article class="asset-card"><small>${title}</small><strong class="${fault&&i<2?'asset-down':'asset-online'}">${value}</strong><span>${detail}</span></article>`).join('')}</div>
      <button class="network-entry ${fault?'network-hot':''}" data-action="view" data-value="incident"><span>${icon('radar',23)}</span><span><strong>DDoS trafik izleme</strong><small>${fault?'Aktif olay · '+live.incoming.toLocaleString('tr-TR')+' istek/dk':'Trafik grafiği ve olay kayıtları'}</small></span><b aria-hidden="true">›</b></button>
      <div class="dashboard-links">
        <button class="button ghost" data-action="view" data-value="terminal">Terminal</button>
        <button class="button ghost" data-action="view" data-value="arsenal">Savunma araçları</button>
        <button class="button ghost" data-action="view" data-value="file">Dosyalar</button>
      ${profile.incidentStage===3&&!profile.internalSolved?'<button class="button danger-button" data-action="view" data-value="internal">Nexus iç ağ uyarısı</button>':''}
        ${profile.incidentStage===3?'<button class="button ghost" data-action="start-missions">Kodlama atölyesi</button>':''}
      </div></section>`;
  }

  function shortsView() {
    const clips=[
      ['cat-clip','⌁','Kedi nöbette','Pati devriyesi klavyeyi ele geçirdi.'],
      ['loop-clip','↻','Üç görev, tek döngü','Aynı komutu tekrar yazmak yerine döngü kur.'],
      ['shield-clip','⬡','Mesaj dedektifi','Acele etmeden önce göndereni kontrol et.']
    ];
    return '<section class="shorts-app" aria-label="Zinstagram"><div class="shorts-feed">'+clips.map(([style,mark,title,body])=>
      '<article class="short-video local-clip '+style+'"><div class="clip-art"><span class="clip-orbit">'+mark+'</span></div><div class="clip-caption"><strong>'+title+'</strong><p>'+body+'</p></div></article>'
    ).join('')+'</div><div class="shorts-hint">Sonraki kart için yukarı kaydır</div></section>';
  }

  function novaIntroLines() {
    const first = esc((profile?.username || 'Dostum').split(/\s+/)[0]);
    return [
      { mood:'happy', text:`Selam ${first}! Ben N.O.V.A. — bu gece vardiyasında [dalga]senin yanındayım![/dalga]` },
      { mood:'curious', text:`A Şirketi’nin sistemleri şu an sakin ama gece her an [titret]hareketlenebilir[/titret]. Hiç merak etme, birlikte çözeriz.` },
      { mood:'excited', text:`Kodlamanın en sevdiğim süper gücü [dalga]if (eğer)[/dalga]! Yani "eğer bir şey olursa, şunu yap" demek.` },
      { mood:'warm', text:`Mesela: eğer (yağmur yağıyorsa) { şemsiyeyi aç }. Hadi alarm gelmeden minik bir [dalga]eğer[/dalga] ısınması yapalım!` }
    ];
  }

  const tutorialLessons = [
    {title:'Ben N.O.V.A.', mood:'happy', description:'Selam! Ben N.O.V.A. Bu gece vardiyasında senin yanındayım.', next:'Alıştırmalara geç'},
    {title:'if — İlk Karar', mood:'curious', description:'Süper! Şimdi gerçek konsol diline geçelim. Eğer trafik sınırı geçerse [titret]uyarı ver[/titret] diyeceğiz. Doğru bloğu boşluğa bırak!', before:'if (', after:') {\n  alert();\n}', choices:['requests > limit','requests < limit'], expected:'requests > limit', hint:'Hoppala! Trafik sınırdan büyükse > işaretini seçmeliyiz. Bir daha dene!', next:'Koşulu kontrol et'},
    {title:'if / else — İki Yol', mood:'warm', description:'Harika gidiyorsun! Koşul tutmazsa [dalga]else[/dalga] yolu devreye girer. Bot değilse normal kullanıcıya izin veren bloğu yerleştir.', before:'if (isBot) {\n  blockRequest();\n} else {\n  ', after:'\n}', choices:['allowRequest();','blockRequest();'], expected:'allowRequest();', hint:'Normal kullanıcıyı engellersek küserler ^.^ İzin veren bloğu dene!', next:'İki yolu kontrol et'},
    {title:'else if — İkinci Şans', mood:'curious', description:'Bazen tek bir soru yetmez. İlk koşul uymazsa [dalga]else if[/dalga] ile ikinci duruma bakarız. Sırada bekleyen isteği tekrar dene!', before:'if (state === "blocked") {\n  stop();\n} else if (', after:') {\n  retry();\n}', choices:['state === "queued"','state === "blocked"'], expected:'state === "queued"', hint:'Sırada bekleme durumu "queued" olarak geçiyor. Onu seçelim!', next:'Devam et'},
    {title:'for — Tekrarlama Gücü', mood:'excited', description:'Son ısınma! Onlarca isteği tek tek yazmak yerine [dalga]for[/dalga] döngüsü kurarız, hepsine sırayla bakar.', before:'', after:' {\n  inspect(request);\n}', choices:['for (const request of requests)','if (requests.length === 1)'], expected:'for (const request of requests)', hint:'Tüm listeyi gezen for bloğunu yerleştir, hemen bitecek!', next:'Vardiyaya başla'}
  ];

  const companyInventory = [
    {host:'web-01',address:'192.0.2.24',role:'Web sunucusu'},
    {host:'api-01',address:'198.51.100.24',role:'Uygulama sunucusu'},
    {host:'dns-01',address:'203.0.113.53',role:'DNS'}
  ];

  function labCode(board, before, after, choices, {runLabel='Run',showRun=true,wrongChoice='',slotLabel='▧ DROP BLOCK'}={}) {
    const chosen=labPicks[board];
    const result=labResults[board];
    return `<div class="lab-code">
      <pre class="terminal-code"><code>${esc(before)}</code><button class="slot lab-slot ${chosen?'filled':''} ${wrongChoice&&!chosen?'is-wrong-shake':''}" data-action="lab-slot" data-board="${board}" aria-label="${chosen?'Bloğu kaldır: '+esc(chosen):'Kod bloğu yerleştir'}">${esc(chosen||slotLabel)}</button><code>${esc(after)}</code></pre>
      <div class="palette terminal-palette">${choices.map(choice=>`<button class="code-block ${wrongChoice===choice?'is-wrong-shake':''}" data-action="lab-block" data-board="${board}" data-value="${esc(choice)}" aria-pressed="${chosen===choice}">${esc(choice)}</button>`).join('')}</div>
      ${showRun?`<button class="button primary terminal-run" data-action="lab-run" data-board="${board}">${runLabel}</button>`:''}
      ${result?`<pre class="terminal-output ${result.ok?'':'terminal-error'}" role="status">${esc(result.text)}</pre>`:''}
    </div>`;
  }

  function currentTutorialSpeech() {
    if (tutorialStep === 0) {
      if (miniIfReaction) return miniIfReaction;
      const lines = novaIntroLines();
      return lines[Math.min(introLineIndex, lines.length - 1)];
    }
    const lesson = tutorialLessons[tutorialStep];
    if (labResults.tutorial && !labResults.tutorial.ok) {
      return { mood:'alert', text: labResults.tutorial.text };
    }
    return { mood: lesson.mood || 'warm', text: lesson.description };
  }

  function tutorialView() {
    const lesson=tutorialLessons[tutorialStep];
    learning('intro-'+tutorialStep,'start');
    const speech=currentTutorialSpeech();
    const tokens=parseNovaTokens(speech.text);
    const initialHtml=renderNovaTokens(tokens, tokens.length);
    const entering=!novaEntered;
    if (tutorialStep === 0) {
      const lines=novaIntroLines();
      const atMini=introLineIndex >= lines.length - 1;
      const dots=lines.map((_,i)=>`<i class="${i===introLineIndex?'is-active':i<introLineIndex?'is-done':''}"></i>`).join('');
      const miniBoard=atMini ? `<div class="nova-mini-if">
        <p class="nova-mini-if-label">Doğru koşulu boşluğa sürükle veya dokun:</p>
        ${labCode('mini-if','eğer (',') {\n  şemsiyeyiAç();\n}',['yağmur yağıyorsa','güneş açmışsa'],{showRun:false,wrongChoice:miniIfWrong,slotLabel:'▧ KOŞULU BIRAK'})}
        ${miniIfSolved?'<div class="nova-mini-solved" role="status">✓ Süper! Koşul doğruysa süslü parantezin içi çalışır.</div>':''}
      </div>` : '';
      return `<div class="nova-training">
        <div class="nova-center-stage">
          ${renderNovaOrb({ mood:speech.mood, entering })}
          <p class="eyebrow">Ben N.O.V.A. · GECE VARDİYASI</p>
        </div>
        <div class="nova-dialogue-box" role="button" tabindex="0" data-action="nova-dialogue-next" aria-label="N.O.V.A. diyalog kutusu, devam etmek için tıkla">
          <div class="nova-dialogue-meta"><strong>N.O.V.A.</strong><span class="nova-dialogue-dots" aria-hidden="true">${dots}</span></div>
          <p class="nova-dialogue-text" data-nova-text="tutorial">${initialHtml}</p>
          ${!atMini?'<div class="nova-dialogue-cue" data-nova-cue>Devam için tıkla <span class="nova-caret">▾</span></div>':''}
        </div>
        ${miniBoard}
        <div class="modal-actions">
          ${miniIfSolved
            ? `<button class="button primary" data-action="tutorial-next">${lesson.next}</button>`
            : `<button class="nova-skip-link" data-action="tutorial-next">Alıştırmaya geç ›</button>`}
        </div>
      </div>`;
    }
    const practice=labCode('tutorial',lesson.before,lesson.after,lesson.choices,{showRun:false,wrongChoice:tutorialWrongBlock});
    return `<div class="nova-training">
      <div class="nova-center-stage">
        ${renderNovaOrb({ mood:speech.mood })}
        <p class="eyebrow">N.O.V.A. · ${tutorialStep} / ${tutorialLessons.length-1}</p>
      </div>
      <div class="nova-dialogue-box" role="button" tabindex="0" data-action="nova-dialogue-next" aria-label="N.O.V.A. açıklaması">
        <div class="nova-dialogue-meta"><strong>${esc(lesson.title)}</strong></div>
        <p class="nova-dialogue-text" data-nova-text="tutorial">${initialHtml}</p>
      </div>
      ${practice}
      <div class="modal-actions"><button class="button primary" data-action="tutorial-next">${lesson.next}</button></div>
    </div>`;
  }

  function advanceTutorial() {
    const lesson=tutorialLessons[tutorialStep];
    const lessonId='intro-'+tutorialStep;
    if(lesson.expected && labPicks.tutorial!==lesson.expected){
      learning(lessonId,'wrong',labPicks.tutorial);
      tutorialWrongBlock=labPicks.tutorial||'';
      delete labPicks.tutorial;
      labResults.tutorial={ok:false,text:lesson.hint};
      sound('fail');
      clearTimeout(wrongShakeTimer);
      wrongShakeTimer=window.setTimeout(()=>{ tutorialWrongBlock=''; },520);
      render();
      return;
    }
    learning(lessonId,'finish');
    delete labPicks.tutorial;
    delete labResults.tutorial;
    tutorialWrongBlock='';
    if(tutorialStep<tutorialLessons.length-1){
      tutorialStep++;
      render();
      return;
    }
    profile.tutorialDone=true;
    if(!profile.incidentNotified) profile.activeMs=0;
    overlay=null;
    buddyOpen=false;
    setNovaFocus([
      { mood:'excited', text:'[dalga]Harika iş çıkardın![/dalga] İlk if kurallarını kaptın.' },
      { mood:'warm', text:'Ben sağ alt köşede bekliyorum. Ne düşündüğümü merak edersen bana [dalga]dokunabilirsin![/dalga]' }
    ]);
    save();
    render();
    syncIncidentClock();
    if(!profile.incidentActive) showNotice('welcome');
    announce('N.O.V.A. eğitimi tamamlandı.');
  }

  function placeLabBlock(board,value) {
    if(!board||!value) return;
    if (board === 'mini-if') {
      if (value === 'yağmur yağıyorsa') {
        labPicks['mini-if'] = value;
        miniIfSolved = true;
        miniIfWrong = '';
        miniIfReaction = { mood:'excited', text:'[dalga]Süpersin![/dalga] Koşul doğru olunca parantezin içi hemen çalışır. Şimdi asıl ısınmaya geçelim!' };
        sound('pass');
      } else {
        delete labPicks['mini-if'];
        miniIfSolved = false;
        miniIfWrong = value;
        miniIfReaction = { mood:'alert', text:'Hoppala! Güneş açmışken şemsiye açarsak komik olur. [dalga]Yağmur yağıyorsa[/dalga] bloğunu dene!' };
        sound('fail');
        clearTimeout(wrongShakeTimer);
        wrongShakeTimer = window.setTimeout(()=>{ miniIfWrong=''; }, 520);
      }
      render();
      return;
    }
    if(['gate','wave','numbered','recovery'].includes(board)) learning(board==='numbered'?'manual-bot-'+(profile.numberedRules+1):board,'start');
    labPicks[board]=value;
    tutorialWrongBlock='';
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

  function terminalView() {
    return `<section class="app-content utility-app"><h1>Terminal</h1><p class="app-lead">Bir komut bloğunu satıra sürükle ve çalıştır.</p>${terminalWindow('Nexus Command Console','<pre class="terminal-output">Nexus Console [v2.1]\\nSession: A Company / training</pre>'.replace('\\n','\n')+labCode('terminal','NEXUS:\\> ','',Object.keys(terminalCommands()),{runLabel:'Run command'}))}</section>`;
  }

  function ipView() {
    const hosts=companyInventory.map(server=>`server.host === "${server.host}"`);
    return `<section class="app-content utility-app"><h1>IP Bulucu</h1><p class="app-lead">Envanterdeki bir sunucuyu seç. Döngü, eşleşen örnek IP kaydını bulur.</p>${terminalWindow('Nexus Inventory Lookup',labCode('ip','for (const server of inventory) {\n  if (',') {\n    print(server.ip);\n  }\n}',hosts,{runLabel:'Find IP'}))}<p class="local-note">A Şirketi’nin yerel simülasyon kayıtları kullanılır.</p></section>`;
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
    const slot=i=>`<button type="button" class="slot defense-slot ${chosen[i]?'filled':''} ${defenseSelectedSlot===i?'selected':''}" data-action="defense-slot" data-defense-slot="${i}" aria-label="Kod alanı ${i+1}">${esc(rule.labels[chosen[i]]||'▧ DROP BLOCK')}</button>`;
    const code=`<pre class="terminal-code"><code>if (</code>${slot(0)}<code>) {\n    </code>${slot(1)}<code>\n  } else {\n    </code>${slot(2)}<code>\n}</code></pre>`;
    const palette=`<div class="palette terminal-palette">${Object.entries(rule.labels).map(([value,label])=>`<button type="button" class="code-block" data-action="defense-block" data-value="${esc(value)}">${esc(label)}</button>`).join('')}</div>`;
    const result=feedback?`<pre class="terminal-output ${feedback.ok?'':'terminal-error'}" role="status">${esc(feedback.message)}</pre>`:'';
    return terminalWindow(stage===1?'Bot Filter':'Header Verification',`<p class="term-hint">${stage===1?'Adı tam olarak bot olan isteği engelle. Diğer kullanıcılara izin ver.':'Doğrulanmayan başlığı ayır. Diğer istekleri hız sınırından geçir.'}</p>${code}${palette}<button class="button primary terminal-run" data-action="run-defense">Run filter</button>${result}`);
  }
  function getTraffic(){
    const stage=profile.incidentActive?profile.incidentStage:-1;
    const waiting=stage===2&&!profile.waveReady;
    if(stage<0||waiting) return {stage:waiting?3:-1,incoming:42300,origin:42300,clean:42300,blocked:0,load:26,latency:'32 ms',status:'Olağan',series:[22,24,20,31,22,29,34,26,29,33,31,35]};
    const levels=[
      {incoming:1240000,origin:1240000,clean:42300,blocked:0,load:100,latency:'Zaman aşımı',status:'Kesinti',series:[5,8,10,17,27,47,61,78,87,94,96,99]},
      {incoming:1240000,origin:690000,clean:42300,blocked:550000,load:89,latency:'780 ms',status:'Koruma devrede',series:[94,88,92,80,75,67,59,54,49,47,44,43]},
      {incoming:1510000,origin:802000,clean:42300,blocked:708000,load:96,latency:'1.420 ms',status:'İkinci dalga',series:[34,42,46,56,63,58,69,76,81,80,90,99]},
      {incoming:1510000,origin:42300,clean:42300,blocked:1467700,load:27,latency:'34 ms',status:'Toparlandı',series:[92,86,77,66,48,33,25,20,17,15,13,11]}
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
    return `<div class="traffic-monitor ${urgent?'traffic-urgent':''}">
      <div class="traffic-heading"><span class="status-dot ${urgent?'red':''}"></span><strong>${live.status}</strong><small>Son 60 saniye · simülasyon</small></div>
      <div class="traffic-volume"><strong>${format(live.incoming)}</strong><span>istek / dakika</span></div>
      <div class="traffic-chart" role="img" aria-label="Sunucuya ulaşan örnek trafik">${live.series.map(value=>`<i style="--signal:${value}%"></i>`).join('')}</div>
      <div class="traffic-breakdown">
        <div><span>Sunucuya ulaşan</span><strong>${format(live.origin)}</strong></div>
        <div><span>Engellenen</span><strong>${format(live.blocked)}</strong></div>
        <div><span>Normal trafik</span><strong>${format(live.clean)}</strong></div>
        <div><span>Sunucu yükü</span><strong>%${live.load}</strong></div>
      </div><p class="traffic-latency">API yanıtı <strong>${live.latency}</strong></p></div>`;
  }

  function incidentView(){
    const {incidentActive,incidentStage:stage,gateClosed,botFound,numberedRules}=profile;
    if(!incidentActive) return contentPage('A Şirketi','Trafik olağan','Vardiya boyunca giriş trafiği burada izlenir.',trafficMonitor());
    if(stage===3){
      const next=profile.internalSolved?'messages':'internal';
      return contentPage('A Şirketi','Ağ yeniden çalışıyor','İki trafik dalgası durdu. Nexus kendi oturum kayıtlarını da incelemeli.',
        trafficMonitor()+`<button class="button primary" data-action="view" data-value="${next}">${next==='messages'?'Mesajları aç':'Nexus iç ağına bak'}</button>`);
    }
    if(stage===2 && !profile.waveReady) return contentPage('A Şirketi','Sunucu yeniden açıldı','İlk dalga durdu. N.O.V.A. konsolu izlerken kısa bir mola verebilirsin.',
      trafficMonitor()+'<button class="button primary" data-action="view" data-value="shorts">Zinstagram’a geç</button>');
    const rows=stage===2?['deniz','bot1','bot2','ece','bot3']:['deniz','bot','bot','ece','bot'];
    const consoleLines=rows.map((name,i)=>`<button class="log-record ${name.startsWith('bot')?'bot-log':''}" data-action="traffic-record" data-value="${name}" ${stage===1&&gateClosed&&!botFound?'':'disabled'}><time>02:18:${String(11+i).padStart(2,'0')}</time><strong>${name}</strong><code>192.0.2.${14+i*17}</code></button>`).join('');
    let task;
    if(stage===0) task='<button class="button primary" data-action="enable-cloudflare">Koruma modunu aç</button><p class="term-hint">Önce trafik yükünü düşür. Sonra konsoldaki tekrar eden adlara bak.</p>';
    else if(stage===1&&!gateClosed) task=terminalWindow('Geçici güvenlik kuralı','<p class="term-hint">Açık kapıyı kapatmak için if koşulunu tamamla.</p>'+labCode('gate','if (',') {\n  closeGate();\n}',['gate.isOpen === true','gate.isOpen === false'],{runLabel:'Kuralı dene'}));
    else if(stage===1&&!botFound) task='<p class="term-hint">Kapı kapanınca herkes bekliyor. Konsolda tekrar eden isme dokun ve filtreyi hazırla.</p>';
    else if(stage===1) task=defenseBoard();
    else if(numberedRules<3){
      const key='bot'+(numberedRules+1);
      task=terminalWindow('Tek tek filtrele',`<p class="term-hint"><strong>${numberedRules} / 3</strong> kural tamam. Yalnızca ${key} kaydını engelle.</p>`+
        labCode('numbered','if (',') {\n  block(request);\n}',[`request.label === "${key}"`,'request.label === "deniz"'],{runLabel:'Kuralı ekle'}));
    } else task=terminalWindow('Döngüyle filtrele','<p class="term-hint">Üç kural aynı işi yaptı. i değerini 1’den 3’e kadar artır.</p>'+
      labCode('wave','for (let i = 1; ','; i++) {\n  block("bot" + i);\n}',['i <= 3','i < 3'],{runLabel:'Döngüyü çalıştır'}));
    return contentPage('A Şirketi / Trafik',stage===2?'İkinci dalga: numaralı botlar':'A Şirketi yanıt vermiyor',
      stage===2?'Her botun adı farklı. Hangilerini engelleyeceğini seç.':'Aynı adla tekrarlanan istekler gerçek kullanıcıları bekletiyor.',
      trafficMonitor()+terminalWindow('Gelen istek kayıtları','<div class="traffic-records">'+consoleLines+'</div>')+task+(feedback&&!feedback.ok&&!botFound?'<p class="term-hint" role="status">'+esc(feedback.message)+'</p>':''));
  }

  function messagesView(){
    if(!profile.smsReady) return contentPage('Mesajlar','Gelen kutusu','Henüz yeni mesaj yok.', '<p class="case-note">N.O.V.A. · Vardiya kaydı açık.</p>');
    const fake=`<article class="message-thread ${profile.phishingSolved?'is-read':''}"><header><strong>A Şirketı Destek</strong><time>02:26</time></header><small>Doğrulanmamış gönderen</small><p>Nexus bağlantısı askıya alınacak. Hemen bağlantıyı açarak hesabı doğrula.</p>${profile.phishingSolved?'<span class="message-state">Şüpheli olarak ayrıldı</span>':'<button class="sms-link" data-action="phish-link">a-sirketi-destek.invalid</button><button class="button ghost" data-action="report-sms">Şüpheli olarak bildir</button>'}</article>`;
    if(!profile.phishingSolved) return contentPage('Mesajlar','Gelen kutusu','Gönderenin adını ve adresini kontrol et.',fake);
    const verified=`<article class="message-thread"><header><strong>A Şirketi</strong><time>02:27</time></header><small>a-sirketi.example</small><p>Servis toparlandı. Vardiya doğrulama kodumuz <code>${officialCode}</code>.</p>
      ${profile.officialVerified?'<span class="message-state">Kodu doğrulandı</span>':'<button class="button ghost" data-action="view" data-value="file">Dosyalardaki kodu kontrol et</button>'+(!profile.officialRejected?'<button class="button primary" data-action="official-accept">Kod eşleşiyor</button><button class="button ghost" data-action="official-reject">Bu mesaj da şüpheli</button>':'')}</article>`;
    const correction=profile.officialRejected&&!profile.officialVerified?terminalWindow('Mesaj doğrulama',labCode('story',caseTask().before,caseTask().after,caseTask().choices,{runLabel:'Kuralı dene'})):'';
    const next=profile.officialVerified?'<button class="button primary" data-action="view" data-value="trace">İz takibine geç</button>':'';
    return contentPage('Mesajlar','Gelen kutusu','Kodu vardiya dosyasıyla karşılaştır.',verified+correction+fake+next);
  }

  function settingsView() {
    return '<section class="app-content settings-app"><div class="app-kicker">CİHAZ / YEREL AYARLAR</div><h1>Ayarlar</h1><div class="settings-card"><div class="settings-avatar">'+esc(initials(profile.username))+'</div><div><strong>'+esc(profile.username)+'</strong><small>Operatör profili · bu cihazda</small></div></div><div class="settings-group"><div class="settings-row"><span><strong>Çevrimdışı kayıt</strong><small>İlerleme localStorage içinde saklanır.</small></span><b class="setting-on">AÇIK</b></div><div class="settings-row"><span><strong>PWA önbelleği</strong><small>Uygulama dosyaları bu cihazda tutulur.</small></span><b class="setting-on">ETKİN</b></div><div class="settings-row"><span><strong>Öğrenme ilerlemesi</strong><small>'+profile.completed.length+' / 10 görev · '+profile.coins+' coin</small></span><b>YEREL</b></div><button class="settings-row prefs-btn" data-action="toggle-sound">Ses efektleri <b>'+(profile.soundOn?'Açık':'Kapalı')+'</b></button><button class="settings-row prefs-btn" data-action="export-learning">Eğitim kaydını indir <b>JSON</b></button></div><button class="button danger-button" data-action="clear-data">LOCAL CİHAZ VERİLERİNİ SIFIRLA</button><button class="button ghost settings-logout" data-action="logout">OTURUMU KAPAT</button><p class="local-note">Bu işlem bu tarayıcıdaki tüm profilleri, görevleri ve coinleri siler.</p></section>';
  }

  function bruteView(){
    const codes=candidatePasswords.map((code,i)=>`[${String(i+1).padStart(2,'0')}] ${code}`).join('\n');
    const board=labCode('recovery','for (let i = 0; ','; i++) {\n  if (codes[i] === unlockCode) {\n    unlockFiles();\n  }\n}',['i < codes.length','i < 1'],{runLabel:'Run recovery'});
    const result=bruteFeedback?`<pre class="terminal-output ${bruteFeedback.ok?'':'terminal-error'}" role="status">${esc(bruteFeedback.message)}</pre>`:'';
    return `<section class="app-content utility-app"><h1>Brute Force</h1><p class="app-lead">Oyun kilidini açan kodu bulmak için örnekleri sırayla kontrol et.</p>${terminalWindow('Nexus Recovery Console',`<pre class="terminal-output recovery-codes">${codes}</pre>${board}${result}`)}${profile.phishingSolved?'<button class="button ghost" data-action="view" data-value="trace">İz takibine geç</button>':''}</section>`;
  }

  function buddyMessage() {
    const alarm=profile.incidentActive&&getTraffic().stage<3;
    const tips={
      home:profile.ransomware?'[titret]Eyvah![/titret] Kurtarma uygulamasına gir, dosyaları birlikte açalım.':alarm?'[titret]A Şirketi yanıt vermiyor![/titret] Hemen Nexus’a bakalım.':'Selam! Ben buradayım. İstersen Nexus’a göz at ya da biraz Zinstagram’da takıl.',
      nexus:alarm?'Konsolu açalım, bu [titret]istek yağmuru[/titret] nereden geliyor görelim!':'Şu an her şey sakin görünüyor. Sunucu ve DNS kartlarını buradan izleyebilirsin.',
      incident:['Önce kayıtlara bakalım, sonra açık kapıyı hemen kapatalım.','Bot kayıtlarındaki ortak kelimeyi yakala. Sonra [dalga]if / else[/dalga] ile ayıracağız!','İsimler değişse de kurallarla hepsini yakalarız.','Ağ toparlandı! Mesaj kutuna bir bak istersen.'][profile.incidentStage],
      terminal:'Komut bloğunu yeşil satıra sürükle ya da dokun, gerisi bende.',
      ip:'Aradığın sunucuyu seç, döngü hemen eşleşen IP’yi bulsun.',
      shorts:'Kedi devriyesi çok tatlı değil mi? Yukarı kaydırıp diğer kartlara bakabilirsin.',
      messages:profile.incidentStage===3?'Bir saniye! Gönderenin adını [titret]dikkatlice[/titret] kontrol et.':'Yeni bir mesaj düşerse hemen haber veririm.',
      bruteforce:'Döngü kartları sırayla dener, eşleşen çıkınca kilit açılır!',
      trace:'Kayıtları adım adım daraltıyoruz. İpuçlarına dikkat et!',
      mission:'Blokları sürükleyebilir ya da dokunarak yerleştirebilirsin. Takılırsan ipucu aç!',
      settings:'Verileri sıfırlamadan önce iki kez soracağım, yanlışlıkla silinmez.',
      arsenal:'Kazandığın coinlerle yeni araçlar açabilirsin!',
      internal:'Yetkisiz hesap adına dikkat et, izin listesinde yok.',
      file:'Vardiya boyunca topladığın önemli kayıtlar burada duruyor.'
    };
    return novaLine || tips[currentView] || novaLastLine || tips.home;
  }

  function buddyMood() {
    const alarm=profile.incidentActive&&getTraffic().stage<3;
    const startled=profile.ransomware||['glitch','phish-challenge'].includes(overlay);
    if (startled) return { mood:'alert', face:'o_o', startled:true, alarm };
    if (profile.incidentStage===2&&profile.numberedRules>0&&profile.numberedRules<=3) return { mood:'bored', face:'-_-', startled:false, alarm };
    if (alarm) return { mood:'alert', face:'>-<', startled:false, alarm:true };
    if (buddyOpen) return { mood:'happy', face:'^.^', startled:false, alarm:false };
    return { mood:'warm', face:novaIdleFaces[novaIdleIdx] || '•_•', startled:false, alarm:false };
  }

  function novaFocusView() {
    if (!novaFocus || overlay) return '';
    const item = novaFocus.lines[novaFocus.index] || novaFocus.lines[0];
    const tokens = parseNovaTokens(item.text);
    const html = renderNovaTokens(tokens, tokens.length);
    const more = novaFocus.index < novaFocus.lines.length - 1;
    return `<div class="nova-focus-wrap">
      <div class="nova-focus-card ${novaFocus.critical?'is-critical':''}" role="button" tabindex="0" data-action="nova-focus-next" aria-label="N.O.V.A. mesajı, devam etmek için tıkla">
        <div class="nova-focus-avatar">${renderNovaOrb({ mood:item.mood || (novaFocus.critical?'alert':'warm'), entering:novaFocus.index===0 })}</div>
        <div class="nova-focus-body">
          <div class="nova-focus-top"><strong>N.O.V.A.</strong><span class="buddy-bubble-hint">${novaFocus.index+1}/${novaFocus.lines.length}</span></div>
          <p class="nova-focus-text" data-nova-text="focus">${html}</p>
          <div class="nova-focus-foot"><span>${more?'Devam etmek için dokun':'Köşeye çekilmek için dokun'}</span><span data-nova-cue><span class="nova-caret">▾</span></span></div>
        </div>
      </div>
    </div>`;
  }

  function buddyView(){
    if (novaFocus && !overlay) return '';
    const state = buddyMood();
    const rawMsg = buddyMessage();
    const msgHtml = renderNovaTokens(parseNovaTokens(rawMsg), 999);
    return `<aside class="buddy-widget ${state.startled?'is-surprised':''}">${buddyOpen?`<div class="buddy-bubble ${state.alarm||state.startled?'nova-critical':''}" role="button" tabindex="0" data-action="buddy-bubble" aria-label="N.O.V.A. mesajı"><div class="buddy-bubble-head"><strong>N.O.V.A.</strong><span class="buddy-bubble-hint">kapatmak için dışarı dokun</span></div><p data-nova-text="buddy">${msgHtml}</p></div>`:''}<button class="buddy-button" data-action="buddy" aria-expanded="${buddyOpen}" aria-label="N.O.V.A. ile konuş">${renderNovaOrb({ mood:state.mood, face:state.face })}</button></aside>`;
  }

  function fileView(){
    const routes=profile.casePhase==='routes3'||profile.casePhase==='final';
    return contentPage('Dosyalar','Vardiya dosyası','Nexus · A Şirketi operasyonu',
      `<div class="file-record"><h2>Şirket doğrulama fişi</h2><dl><dt>Resmi ad</dt><dd>A Şirketi</dd><dt>Alan adı</dt><dd>a-sirketi.example</dd><dt>Doğrulama kodu</dt><dd><code>${officialCode}</code></dd></dl></div>
      ${routes?'<div class="file-record"><h2>İnceleme fişi</h2><p>Nemo düğümü için eğitim anahtarı <code>NX-4</code>.</p><button class="button ghost" data-action="view" data-value="trace">İz takibine dön</button></div>':''}
      ${profile.caseReported?'<div class="file-record"><h2>Olay özeti</h2><p>İki DDoS dalgası durduruldu. Şüpheli oturum ayrıldı, resmi mesaj doğrulandı ve kurgusal ihbar kaydedildi.</p></div>':''}
      <button class="button ghost" data-action="view" data-value="messages">Mesajları aç</button>`);
  }

  function modalView() {
    if (!overlay) return '';
    let body = '';

    if (overlay === 'tutorial') body=tutorialView();
    if (overlay === 'finale') body = '<div class="eyebrow">OPERASYON TAMAMLANDI / 10.10</div><h2>Geceyi sen kazandın.</h2><p>DDoS saldırısının arkasındaki dikkat dağıtma planını çözdün. Nexus’un arka kapısını kapattın ve suç ağına ait kurgusal kimlik izlerini doğruladın.</p><div class="modal-highlight">&gt; A ŞİRKETİ: KORUNDU<br>&gt; NEXUS İÇ AĞI: GÜVENLİ<br>&gt; DELİL DOSYASI: KURGUSAL FBI BİRİMİNE BİLDİRİLDİ</div><p><strong>'+esc(profile.username)+'</strong>, koşullarla karar verdin ve döngülerle tekrar eden işleri yönettin. Operasyon başarıyla tamamlandı.</p><div class="modal-actions"><button class="button primary" data-action="close-modal">OPERASYON MERKEZİNE DÖN</button><button class="button ghost" data-action="view-file">GÖREV DOSYASI</button></div>';
    if (overlay === 'glitch') body = '<div class="skull-glitch" aria-hidden="true">☠</div><div class="eyebrow">SİNYAL ELE GEÇİRİLDİ</div><h2>Ha. Ha. Ha.</h2><p>“Sahte linke tıkladın. Şimdi küçük bir güvenlik testi oynayalım.”</p><div class="glitch-meter"><span></span></div><p class="tiny">BAĞLANTI KESİLDİ / EĞİTİM SİMÜLASYONU</p>';
    if (overlay === 'route-interrupt') body='<h2>Araya bir kayıt karıştı</h2><p>N.O.V.A. · Kayıt doğrulanmadı. Listede tutalım mı?</p><div class="modal-actions"><button class="button primary" data-action="route-choice" data-value="isolate">Doğrulanmayan kaydı ayır</button><button class="button ghost" data-action="route-choice" data-value="accept">Kaydı tut</button></div>';
    if (overlay === 'phish-timeout') body='<div class="skull-glitch">✕</div><h2>Sinyal koptu</h2>';
    if (overlay === 'phish-retry') body='<h2>Tekrar deneyelim</h2><p>N.O.V.A. · Bağlantıyı kestim. Kayıtların burada.</p><button class="button primary" data-action="phish-retry">Yeniden dene</button>';
    if (overlay === 'phish-challenge') body = '<div class="eyebrow">N.O.V.A. / İLK ADIM</div><div class="challenge-clock" aria-label="20 saniye">20 sn</div><h2>Göndereni doğrula.</h2><p>A Şirketi’nin hattını yönetiyorsun. Bu SMS’te hangi ayrıntı şüpheli?</p><div class="modal-actions challenge-actions"><button class="button primary" data-action="phish-answer" data-value="sender">Gönderenin son harfi farklı</button><button class="button ghost" data-action="phish-answer" data-value="trust">Acil yazdığı için güvenli</button></div>';
    if (overlay === 'phish-isolate') body = '<div class="eyebrow">N.O.V.A. / SON ADIM</div><h2>Sinyali kes.</h2><p>Gönderen uyuşmuyorsa hangi kararı verirsin?</p><div class="modal-actions challenge-actions"><button class="button primary" data-action="phish-answer" data-value="block">Bağlantıyı izole et</button><button class="button ghost" data-action="phish-answer" data-value="trust">Bağlantıyı açık bırak</button></div>';
    if (overlay === 'phish-success') body = '<div class="success-mark">✓</div><div class="eyebrow">N.O.V.A. / SAVUNMA BAŞARILI</div><h2>İyi yakaladın!</h2><p>Gönderen A Şirketi değil; koşul doğru olduğunda bağlantıyı engelledin. Sahte SMS bildirildi. <strong>+60 coin</strong></p><div class="modal-actions"><button class="button primary" data-action="back-messages">MESAJLARA DÖN</button></div>';
    if (overlay === 'ransomware') body = '<div class="skull-glitch ransom-skull">☠</div><div class="eyebrow">UYARI / RANSOMWARE SİMÜLASYONU</div><h2>Uygulamalar şifrelendi.</h2><p>Saldırgan, Nexus ve Mesajlar uygulamalarını kilitledi. N.O.V.A. şaşkın ama yanında.</p><div class="modal-highlight">HACKER // “Hadi sana bir şans tanıyacağım. 10 sahte parola bıraktım. for döngüsüyle sırayla dene.”</div><div class="modal-actions"><button class="button primary" data-action="open-brute">BRUTE FORCE’U AÇ</button></div>';
    if (overlay === 'reset-first') body='<h2>Kullanıcı verileri sıfırlansın mı?</h2><p>Bu cihazdaki profiller, görevler ve coinler silinecek.</p><div class="modal-actions"><button class="button danger-button" data-action="reset-next">Devam et</button><button class="button ghost" data-action="close-modal">Vazgeç</button></div>';
    if (overlay === 'reset-final') body='<h2>Son onay</h2><p>Telefon giriş ekranına dönecek ve hikâye baştan başlayacak.</p><div class="modal-actions"><button class="button danger-button" data-action="reset-confirm">Verileri sil ve başa dön</button><button class="button ghost" data-action="close-modal">Vazgeç</button></div>';
    const dialogTitle=overlay==='tutorial'?'N.O.V.A. ile ilk ders':overlay==='glitch'?'Sinyal ele geçirildi':overlay==='phish-challenge'?'SMS güvenlik testi':overlay==='ransomware'?'Uygulamalar kilitlendi':'Nexus operasyonu';
    return '<div class="modal-backdrop '+(overlay==='glitch'?'glitch-backdrop':'')+'"><section tabindex="-1" class="modal '+(overlay==='glitch'?'glitch-modal':'')+'" role="dialog" aria-modal="true" aria-label="'+dialogTitle+'"><div class="modal-head"><span class="eyebrow">NEXUS / OPERASYON MERKEZİ</span><span class="tiny">'+(overlay==='ransomware'?'ALARM':'GÜVENLİ BAĞLANTI')+'</span></div><div class="modal-body">'+body+'</div></section></div>';
  }

  function render() {
    stopNovaTyping();
    clearTimeout(novaIdleTimer);
    if(profile && !profile.tutorialDone && !overlay) overlay='tutorial';
    if (!profile) { app.innerHTML = '<div class="app-stage login-stage"><div class="phone-device login-device"><div class="phone-status"><span>02:17</span><span class="status-icons">● ▰ ▴</span></div><main class="phone-screen login-screen">'+loginView()+'</main><div class="phone-indicator"></div></div></div>'; return; }
    const content = currentView==='home'?homeView():currentView==='nexus'?nexusView():currentView==='shorts'?shortsView():currentView==='incident'?incidentView():currentView==='messages'?messagesView():currentView==='settings'?settingsView():currentView==='bruteforce'?bruteView():currentView==='trace'?routeView():currentView==='internal'?(profile.internalSolved?messagesView():internalView()):currentView==='ip'?ipView():currentView==='terminal'?terminalView():currentView === 'arsenal' ? arsenalView() : currentView === 'file' ? fileView() : missionView();
    const oldScreen = app.querySelector('.phone-device')?.dataset.screen;
    const previousScroll = app.querySelector('.phone-screen')?.scrollTop || 0;
    const oldModal=app.querySelector('.modal');
    const previousModalScroll=oldModal?.scrollTop||0;
    const previousClip = app.querySelector('.shorts-feed')?.scrollTop || 0;
    app.innerHTML = shell(content) + modalView();
    if(oldScreen===currentView){
      app.querySelector('.phone-screen').scrollTop=previousScroll;
      if(currentView==='shorts') app.querySelector('.shorts-feed').scrollTop=previousClip;
    }
    const device=app.querySelector('.phone-device');
    if(overlay && device) device.inert=true;
    if(overlay==='tutorial'){
      novaEntered=true;
      const speech=currentTutorialSpeech();
      startNovaTyping('[data-nova-text="tutorial"]', speech.text, speech.mood);
    } else if(novaFocus){
      const item=novaFocus.lines[novaFocus.index] || novaFocus.lines[0];
      startNovaTyping('[data-nova-text="focus"]', item.text, item.mood || (novaFocus.critical?'alert':'warm'));
    } else if(buddyOpen){
      const state=buddyMood();
      startNovaTyping('[data-nova-text="buddy"]', buddyMessage(), state.mood);
    }
    if(novaLine && buddyOpen && !novaFocus){
      clearTimeout(novaTimer);
      const bubble=app.querySelector('.buddy-bubble');
      novaTimer=window.setTimeout(()=>{
        if(!bubble?.isConnected) return;
        bubble.classList.add('ghost-leave');
        window.setTimeout(()=>{if(bubble.isConnected){ bubble.remove(); buddyOpen=false; app.querySelector('.buddy-button')?.setAttribute('aria-expanded','false'); startNovaIdleCycle(); }},260);
      },9000);
    }
    if(overlay){
      const dialog=app.querySelector('.modal');
      dialog?.focus({preventScroll:true});
      if(dialog && oldModal?.ariaLabel===dialog.ariaLabel) dialog.scrollTop=previousModalScroll;
    }
    startNovaIdleCycle();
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
      setNovaFocus([{ mood:'alert', text:'[titret]Eyvah![/titret] A Şirketi yanıt vermiyor! Hemen Nexus’taki trafik kayıtlarına bakalım.' }], { critical:true });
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
    delete labPicks.numbered; delete labResults.numbered;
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
    if(notice) window.setTimeout(()=>notice.remove(),260);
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
  function startChallenge() {
    clearTimeout(challengeTimer);
    profile.smsRead=true;
    rememberDecision('şüpheli bağlantı açıldı');
    showOverlay('glitch');
    sound('static');
    const owner=profile;
    challengeTimer=window.setTimeout(()=>{
      if(profile!==owner||overlay!=='glitch') return;
      showOverlay('phish-challenge');
      challengeTimer=window.setTimeout(()=>{
        if(profile!==owner||overlay!=='phish-challenge') return;
        rememberDecision('geri sayım doldu');
        showOverlay('phish-timeout');
        sound('static');
        challengeTimer=window.setTimeout(()=>{
          if(profile===owner&&overlay==='phish-timeout') showOverlay('phish-retry');
        },2000);
      },20000);
    },1000);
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
      case 'once': profile.casePhase='patrol'; novaLine='Bak, aynı oturum bir sonraki kayıtta geri gelmiş. Tek kontrol yetmedi.'; break;
      case 'patrol': profile.internalSolved=true; profile.casePhase='verify'; novaLine='İç ağdaki şüpheli oturum ayrıldı. Mesajları takip et.'; scheduleSms(); break;
      case 'verify': profile.officialVerified=true; profile.casePhase='routes1'; currentView='trace'; break;
      case 'routes1': profile.casePhase='routes2'; overlay='route-interrupt'; sound('static'); break;
      case 'routes2': profile.casePhase='routes3'; break;
      case 'routes3': profile.casePhase='final'; break;
    }
    save(); render();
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
    if(writingCode&&level.mode==='code') result=CodeLab.check(lessonCode(profile.drafts[level.id]??englishCode(level.initial)),level);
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
    feedback = null; hintVisible = false; selectedSlot = null; buddyOpen = false; overlay = null;
    visibleSince=null;
    notificationVisible=''; tutorialStep=0; labPicks={}; labResults={};
    introLineIndex=0; miniIfSolved=false; miniIfWrong=''; miniIfReaction=null; novaFocus=null; novaEntered=false; tutorialWrongBlock='';
    novaLine=''; novaLastLine=''; save(); render(); syncIncidentClock(); scheduleSms(); scheduleWave();
    announce('Hoş geldin, '+username+'.');
  });

  function closeBuddyBubble() {
    buddyOpen = false;
    stopNovaTyping();
    clearTimeout(novaTimer);
    const widget = app.querySelector('.buddy-widget');
    const bubble = widget?.querySelector('.buddy-bubble');
    if (bubble) {
      bubble.classList.add('ghost-leave');
      window.setTimeout(() => { if (!buddyOpen && bubble.isConnected) bubble.remove(); }, 240);
    }
    widget?.querySelector('.buddy-button')?.setAttribute('aria-expanded', 'false');
    startNovaIdleCycle();
  }

  app.addEventListener('click', event => {
    if (profile && buddyOpen && !overlay) {
      const widgetEl = app.querySelector('.buddy-widget');
      if (widgetEl && (!widgetEl.contains || !widgetEl.contains(event.target))) {
        closeBuddyBubble();
      }
    }
    const button = event.target.closest('[data-action]');
    if (!profile || !button || button.disabled || (overlay && !button.closest('.modal'))) return;
    const action = button.dataset.action;
    if (action==='nova-dialogue-next') {
      if (completeNovaTyping()) return;
      if (tutorialStep === 0) {
        const lines = novaIntroLines();
        if (introLineIndex < lines.length - 1) {
          introLineIndex++;
          miniIfReaction = null;
          render();
        }
      }
      return;
    }
    if (action==='nova-focus-next') {
      if (completeNovaTyping()) return;
      if (!novaFocus) return;
      if (novaFocus.index < novaFocus.lines.length - 1) {
        novaFocus.index++;
        render();
      } else {
        novaFocus = null;
        render();
      }
      return;
    }
    if (action==='buddy-bubble') {
      if (completeNovaTyping()) return;
      closeBuddyBubble();
      return;
    }
    if (action==='lab-slot') {
      delete labPicks[button.dataset.board];
      if(button.dataset.board==='mini-if'){ miniIfSolved=false; miniIfWrong=''; miniIfReaction=null; }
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
      if(profile.ransomware && target!=='home' && target!=='bruteforce') return;
      novaLine=''; novaFocus=null;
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
      if (buddyOpen) {
        closeBuddyBubble();
      } else {
        buddyOpen = true;
        clearTimeout(novaIdleTimer);
        const widget = app.querySelector('.buddy-widget');
        if (widget) {
          widget.outerHTML = buddyView();
          const state = buddyMood();
          startNovaTyping('[data-nova-text="buddy"]', buddyMessage(), state.mood);
          app.querySelector('.buddy-button')?.focus();
        }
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
    else if (action === 'phish-answer') {
      clearTimeout(challengeTimer);
      if(button.dataset.value==='sender') { showOverlay('phish-isolate'); return; }
      if(button.dataset.value==='block') { profile.phishingSolved=true; earn('phishing'); rememberDecision('bağlantı kesildi'); overlay='phish-success'; }
      else { profile.ransomware=true; profile.recoveryAt=Date.now(); rememberDecision('kurtarma başladı'); buddyOpen=true; overlay='ransomware'; sound('static'); }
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
      profile.caseReported=true; rememberDecision('kurgusal ihbar kaydedildi'); novaLine='Dosyayı kurgusal ihbar birimine kaydettim. Vardiyayı kapatabiliriz.'; buddyOpen=true; render();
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
      stopNovaTyping();
      clearTimeout(incidentTimer); clearTimeout(smsTimer); clearTimeout(waveTimer); clearTimeout(challengeTimer); clearTimeout(noticeTimer); clearTimeout(novaTimer); clearTimeout(novaIdleTimer); clearTimeout(wrongShakeTimer); visibleSince=null;
      try { localStorage.removeItem(activeKey); } catch (_) {}
      activeId=null; profile=null; overlay=null; novaFocus=null; notificationVisible=''; render();
    }
    else if (action === 'close-modal') { overlay=null; render(); }
    else if (action === 'finale') showOverlay('finale');
    else if (action === 'clear-data') showOverlay('reset-first');
    else if (action === 'reset-next') showOverlay('reset-final');
    else if (action === 'reset-confirm') {
      stopNovaTyping();
      clearTimeout(incidentTimer); clearTimeout(smsTimer); clearTimeout(waveTimer); clearTimeout(challengeTimer); clearTimeout(noticeTimer); clearTimeout(novaTimer); clearTimeout(novaIdleTimer); clearTimeout(wrongShakeTimer); visibleSince=null; notificationVisible='';
      feedback=null; bruteFeedback=null; recoveryChoice=''; buddyOpen=false; tutorialStep=0; labResults={}; labPicks={};
      introLineIndex=0; miniIfSolved=false; miniIfWrong=''; miniIfReaction=null; novaFocus=null; novaLastLine=''; novaEntered=false; tutorialWrongBlock='';
      try { localStorage.removeItem(storageKey); localStorage.removeItem(activeKey); } catch (_) {}
      profiles={};activeId=null;profile=null;overlay=null;render();
    }
  });

  app.addEventListener('change', event => {
    if(event.target.id==='level-select') chooseLevel(Number(event.target.value));
  });
  app.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target.closest?.('[data-action="nova-dialogue-next"],[data-action="nova-focus-next"],[data-action="buddy-bubble"]');
    if (!target) return;
    event.preventDefault();
    target.click();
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
  app.addEventListener('pointerdown', event => {
    const block=event.target.closest('.code-block');
    if(!block || !profile || event.button!==0) return;
    if(suppressClick) suppressClick=false;
    drag={element:block,pointerId:event.pointerId,x:event.clientX,y:event.clientY,board:block.dataset.board,value:block.dataset.value || LEVELS[currentLevel-1].options[Number(block.dataset.index)],moving:false,ghost:null,target:null};
    try { block.setPointerCapture(event.pointerId); } catch (_) {}
  });
  app.addEventListener('pointermove', event => {
    if(!drag || drag.pointerId!==event.pointerId) return;
    if(!drag.moving && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>8) {
      drag.moving=true; drag.ghost=drag.element.cloneNode(true); drag.ghost.classList.add('drag-ghost'); drag.ghost.removeAttribute('data-action'); document.body.appendChild(drag.ghost);
    }
    if(!drag.moving) return;
    event.preventDefault(); drag.ghost.style.left=event.clientX+'px'; drag.ghost.style.top=event.clientY+'px';
    const under=document.elementFromPoint(event.clientX,event.clientY), target=under && under.closest('.slot');
    if(drag.target!==target){if(drag.target)drag.target.classList.remove('drag-over');drag.target=target;if(target)target.classList.add('drag-over');}
  });
  function finishDrag(event) {
    if(!drag || drag.pointerId!==event.pointerId) return;
    const old=drag; drag=null;
    if(old.ghost) old.ghost.remove();
    if(old.target) old.target.classList.remove('drag-over');
    if(old.moving){suppressClick=true;setTimeout(()=>{suppressClick=false;},50);if(old.target && event.type!=='pointercancel'){if(old.target.dataset.board && old.target.dataset.board===old.board) placeLabBlock(old.board,old.value);else if(old.target.hasAttribute('data-defense-slot')&&!old.board)placeDefenseBlock(Number(old.target.dataset.defenseSlot),old.value);else if(!old.board&&!old.target.dataset.board) placeBlock(Number(old.target.dataset.slot),old.value);}}
  }
  app.addEventListener('pointerup',finishDrag);
  app.addEventListener('pointercancel',finishDrag);
  document.addEventListener('visibilitychange',()=>{syncIncidentClock();scheduleWave();if(document.hidden){clearTimeout(novaIdleTimer);}else{startNovaIdleCycle();}});
  window.addEventListener('pagehide',()=>{
    syncIncidentClock();
    stopNovaTyping();
    clearTimeout(incidentTimer);
    clearTimeout(novaIdleTimer);
    clearTimeout(wrongShakeTimer);
    visibleSince=null;
  });
  window.addEventListener('pageshow',syncIncidentClock);
  render(); syncIncidentClock(); scheduleSms(); scheduleWave();
})();
