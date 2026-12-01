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
  let currentView = 'mission';
  let selectedSlot = null;
  let hintVisible = false;
  let feedback = null;
  let overlay = null;
  let toolOutput = null;
  let storageAvailable = true;
  let drag = null;
  let suppressClick = false;

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icon = (name, size = 20) => {
    const paths = {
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
      drafts:p.drafts && typeof p.drafts === 'object' ? p.drafts : {},
      blocks:p.blocks && typeof p.blocks === 'object' ? p.blocks : {},
      currentLevel:Number.isInteger(p.currentLevel) ? Math.min(10, Math.max(1,p.currentLevel)) : 1
    };
  }
  if (activeId && profiles[activeId]) {
    profile = normalizeProfile(profiles[activeId]);
    profiles[activeId] = profile;
    currentLevel = Math.min(profile.currentLevel, Math.min(10,profile.completed.length + 1));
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

  function loginView() {
    return '<div class="login-page">'+
      '<header class="login-header">'+brand()+'<div class="login-header-right"><span>GÜVENLİK OPERASYON MERKEZİ</span><span class="status-dot"></span><span>SİMÜLASYON HAZIR</span></div></header>'+
      '<main class="login-main"><section class="intro-copy"><div class="eyebrow intro-kicker">İNTERAKTİF KODLAMA OPERASYONU</div><h1>GECE<span>PROTOKOLÜ.</span></h1><p class="intro-lead">Bir gece vardiyası. Beklenmedik bir saldırı. <strong>Kararlarını kodla ver, ağı savun ve gerçeğin izini sür.</strong></p><div class="intro-facts"><div class="fact"><strong>10</strong><span>OPERASYON</span></div><div class="fact"><strong>IF + FOR</strong><span>KODLAMA TEMELİ</span></div><div class="fact"><strong>01:00</strong><span>GECE VARDİYASI</span></div></div><div class="radar-card"><div class="radar-meta"><div class="radar-title"><span class="status-dot warn"></span> AĞ İZLEME / AKTİF</div><strong>Olağan dışı<br>hareket algılandı.</strong><p>KAYNAK: A ŞİRKETİ<br>DURUM: İNCELEME BEKLİYOR</p></div><div class="radar-visual" aria-hidden="true"></div></div></section>'+
      '<section class="login-box" aria-labelledby="login-title"><div class="login-box-head"><span class="eyebrow">PERSONEL ERİŞİMİ</span><span class="tiny">OTURUM / 01</span></div><h2 id="login-title">Vardiyaya giriş</h2><p class="subtext">Operasyon merkezine katılmak için bilgilerini gir.</p><form id="login-form" autocomplete="off" novalidate><label class="field"><span class="field-label">Kullanıcı adı</span><input name="username" autocomplete="off" maxlength="24" placeholder="Kullanıcı adın" required></label><label class="field"><span class="field-label">Öğrenci numarası</span><input name="studentNumber" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="Öğrenci numaran" required></label><button class="button primary login-submit" type="submit"><span class="button-icon">⌁</span> Sisteme giriş yap</button><p id="login-error" class="form-error" role="alert"></p></form><div class="login-note">'+icon('lock',16)+'<span>Bilgilerin ve oyun ilerlemen yalnızca bu cihazın tarayıcısında saklanır. İnternete gönderilmez.</span></div>'+(storageAvailable?'':'<p class="form-error">Tarayıcının yerel depolaması kullanılamıyor; ilerleme bu oturumla sınırlı olabilir.</p>')+'</section></main>'+
      '<footer class="login-footer"><span>© NEXUS SECURITY OPERATIONS / EĞİTİM SİMÜLASYONU</span><span>ÇEVRİMDIŞI ÇALIŞIR · VERİLER YERELDE</span></footer></div>';
  }

  function shell(content) {
    const done = profile.completed.length;
    const list = LEVELS.map(level => {
      const allowed = level.id <= unlockedLevel();
      return '<button class="level-link '+(currentView==='mission' && currentLevel===level.id?'current':'')+'" data-action="level" data-value="'+level.id+'" '+(!allowed?'disabled':'')+' aria-label="'+level.id+'. görev: '+esc(level.short)+(allowed?'':' (kilitli)')+'"><span class="level-number">'+String(level.id).padStart(2,'0')+'</span><span>'+esc(level.short)+'</span><span class="level-check">'+(profile.completed.includes(level.id)?'✓':allowed?'':'⌑')+'</span></button>';
    }).join('');
    return '<div class="game-shell"><header class="topbar"><div class="topbar-left">'+brand()+'<span class="topbar-rule"></span><div class="topbar-context">GÜVENLİK OPERASYON MERKEZİ<br><strong>GECE VARDİYASI / AKTİF</strong></div></div><div class="topbar-right">'+coins()+'<div class="operator"><span class="operator-avatar">'+esc(initials(profile.username))+'</span><div><strong>'+esc(profile.username)+'</strong><small>UZMAN / '+esc(profile.studentNumber)+'</small></div></div><button class="signout" data-action="logout">ÇIKIŞ</button></div></header>'+
      '<div class="game-layout"><aside class="sidebar"><div><p class="side-label">KONTROL MERKEZİ</p><nav class="side-nav" aria-label="Ana menü">'+navButton('mission','Operasyon','mission')+navButton('arsenal','Araçlarım','tools')+navButton('file','Görev dosyası','file')+'</nav></div><div class="side-progress"><div class="side-progress-head"><span>GÖREV İLERLEMESİ</span><span>'+done+'/10</span></div><div class="progress-track"><div class="progress-fill" style="width:'+(done*10)+'%"></div></div><div class="level-list">'+list+'</div></div><div class="sidebar-bottom"><strong>● SİSTEM HAZIR</strong><br>YEREL SİMÜLASYON<br>GERÇEK AĞ BAĞLANTISI YOK</div></aside><main class="main-area"><div class="main-inner">'+(!storageAvailable?'<div class="storage-warning" role="alert">Yerel kayıt kullanılamıyor. Tarayıcı depolama iznini kontrol et; ilerlemen yalnızca bu oturumda kalabilir.</div>':'')+content+'</div></main></div></div>';
  }

  function heroGraphic() {
    return '<div class="hero-graphic" aria-hidden="true"><svg viewBox="0 0 260 190" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#88b99d" stroke-opacity=".22"><circle cx="135" cy="94" r="72"/><circle cx="135" cy="94" r="53"/><circle cx="135" cy="94" r="33"/><path d="M25 94h220M135 0v190M55 30l160 130M55 160 215 30"/></g><path d="M6 122 31 122 43 110 56 117 72 86 84 99 96 70 109 83 120 60 131 78 144 48 156 80 170 65 184 90 199 80 215 102 232 95 260 95" fill="none" stroke="#a4cdb2" stroke-opacity=".85" stroke-width="1.5"/><circle cx="144" cy="48" r="4" fill="#c3ddca"/></svg><span class="hero-graphic-label">SİNYAL İZLEME // CANLI SİMÜLASYON</span></div>';
  }

  function makeCodeBoard(level) {
    const selected = profile.blocks[level.id] || [];
    let result = '', last = 0;
    const regex = /\{\{(\d+)\}\}/g;
    let match;
    while ((match = regex.exec(level.code))) {
      result += esc(level.code.slice(last,match.index));
      const index = Number(match[1]), value = selected[index];
      result += '<button type="button" class="slot '+(value?'filled ':'')+(selectedSlot===index?'selected':'')+'" data-action="slot" data-slot="'+index+'" aria-label="'+(index+1)+'. alan: '+esc(value || 'boş; blok seç')+'">'+(value?esc(value):'<span class="slot-empty">+ BLOK YERLEŞTİR</span>')+'</button>';
      last = regex.lastIndex;
    }
    return result + esc(level.code.slice(last));
  }

  function missionView() {
    const level = LEVELS[currentLevel-1];
    const completed = profile.completed.includes(currentLevel);
    const selection = LEVELS.map(l => '<option value="'+l.id+'" '+(l.id===currentLevel?'selected':'')+' '+(l.id>unlockedLevel()?'disabled':'')+'>'+String(l.id).padStart(2,'0')+' / '+esc(l.short)+(profile.completed.includes(l.id)?' ✓':l.id>unlockedLevel()?' · kilitli':'')+'</option>').join('');
    const editor = level.mode === 'blocks' ?
      '<p class="editor-instruction">Blokları boş alanlara <strong>sürükle</strong> veya bloğa dokunarak yerleştir. Dolu alana dokunarak kaldırabilirsin.</p><div class="code-board"><pre class="code-lines">'+makeCodeBoard(level)+'</pre></div><span class="palette-label">KULLANILABİLİR BLOKLAR</span><div class="palette">'+level.options.map((value,i)=>'<button type="button" class="code-block" data-action="block" data-index="'+i+'" aria-label="'+esc(value)+' bloğunu yerleştir">'+esc(value)+'</button>').join('')+'</div>' :
      '<p class="editor-instruction">Kodunu yaz, sonra <strong>simülasyonu çalıştır</strong>. Farklı örneklerle kontrol edilecek.</p><label class="sr-only" for="code-input">Görev kodunu yaz</label><textarea id="code-input" class="code-textarea" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">'+esc(profile.drafts[level.id] ?? level.initial)+'</textarea>';
    let notes = ['<span class="status-dot"></span> Simülasyon ortamı hazır.', '<span class="status-dot"></span> Görev verileri yüklendi.'];
    if (profile.unlockedTools.includes('packet')) notes.push('<span class="status-dot"></span> Paket Analizörü: trafik izleniyor.');
    if (profile.unlockedTools.includes('firewall')) notes.push('<span class="status-dot"></span> Güvenlik Duvarı: kurallar izleniyor.');
    if (profile.unlockedTools.includes('trace')) notes.push('<span class="status-dot"></span> İz Takipçisi: olay kayıtları hazır.');
    return '<div class="page-topline"><div class="breadcrumbs">OPERASYON MERKEZİ <span> / </span> <strong>GÖREV '+String(level.id).padStart(2,'0')+'</strong></div><div class="session-status"><span class="status-dot"></span> SİSTEM AKTİF</div></div>'+
      '<div class="level-picker"><label for="level-select">GÖREV SEÇ</label><select id="level-select" aria-label="Görev seç">'+selection+'</select></div>'+
      '<section class="mission-hero"><div class="hero-copy"><div class="eyebrow">GÖREV '+String(level.id).padStart(2,'0')+' / 10 &nbsp; · &nbsp; '+esc(level.phase)+'</div><h1>'+esc(level.title)+'</h1><p>'+esc(level.story)+'</p></div>'+heroGraphic()+'</section>'+
      '<div class="mission-strip"><div class="mission-stat">DURUM <strong>'+(completed?'TAMAMLANDI':'DEVAM EDİYOR')+'</strong></div><div class="mission-stat">MOD <strong>'+(level.mode==='blocks'?'BLOK KODLAMA':'KOD YAZMA')+'</strong></div><div class="mission-stat">ÖDÜL <strong>+60 COIN</strong></div><div class="mission-stat">İLERLEME <strong>'+profile.completed.length+' / 10</strong></div></div>'+
      '<div class="work-grid"><div class="work-primary"><section class="panel"><div class="panel-head"><div class="panel-title"><span class="status-dot"></span> GÖREV BRİFİNGİ</div><span class="panel-number">DOSYA / '+String(level.id).padStart(2,'0')+'</span></div><div class="panel-content"><h2 class="task-title">Sıradaki adım</h2><p class="task-text">'+level.task+'</p><div class="objective-row"><span class="objective-icon">⌁</span><p><strong>HEDEF</strong>'+level.objective+'</p></div></div></section>'+
      '<section class="panel"><div class="panel-head"><div class="panel-title"><span style="color:#9bcaad">&gt;_</span> KOD ATÖLYESİ</div><span class="panel-number">'+(level.mode==='blocks'?'BLOK MODU':'JAVASCRIPT / EĞİTİM MODU')+'</span></div><div class="editor-bar"><span>savunma_kurali.js</span><span>YEREL ORTAM</span></div><div class="editor-content">'+editor+'</div><div class="editor-actions"><div class="action-group"><button class="button primary" data-action="run"><span class="button-icon">▶</span> SİMÜLASYONU ÇALIŞTIR</button><button class="button ghost" data-action="reset">SIFIRLA</button></div><button class="button secondary" data-action="hint">'+(hintVisible?'İPUCUNU GİZLE':'İPUCU GÖSTER')+'</button></div>'+
      (hintVisible?'<div class="hint-box"><strong>İPUCU / '+String(level.id).padStart(2,'0')+'</strong>'+level.hint+'</div>':'')+
      (feedback?'<div class="feedback '+(feedback.ok?'success':'')+'" role="status"><strong>'+(feedback.ok?'✓ SAVUNMA BAŞARILI':'! BİR DAHA DENE')+'</strong>'+esc(feedback.message)+'</div>':'')+
      ((completed && currentLevel<10)?'<div class="next-row"><button class="button secondary" data-action="next">SONRAKİ GÖREVE GEÇ</button></div>':'')+
      ((completed && currentLevel===10)?'<div class="next-row"><button class="button secondary" data-action="finale">OPERASYON SONUCUNU GÖR</button></div>':'')+'</section></div>'+
      '<aside class="work-side"><section class="panel"><div class="panel-head"><div class="panel-title">KISA NOT</div><span class="panel-number">ÖĞREN / '+(level.mode==='blocks'?'01':'02')+'</span></div><div class="panel-content"><div class="lesson-heading"><span class="lesson-icon">{ }</span><div><h3>'+esc(level.lessonTitle)+'</h3><span>KODLAMA TEMELİ</span></div></div><p class="lesson-text">'+level.lesson+'</p><pre class="example-code">'+esc(level.example)+'</pre></div></section>'+
      '<section class="panel"><div class="panel-head"><div class="panel-title">İSTİHBARAT NOTLARI</div><span class="panel-number">0'+level.intel.length+' KAYIT</span></div><div class="panel-content"><ul class="intel-list">'+level.intel.map(x=>'<li>'+x+'</li>').join('')+'</ul></div></section>'+
      (profile.unlockedTools.length?'<section class="panel"><div class="panel-head"><div class="panel-title">ARAÇ KONSOLU</div><span class="panel-number">AKTİF</span></div><div class="panel-content"><p class="tool-console-intro">Bir aracı çalıştırarak sanal analiz notunu görüntüle.</p><div class="tool-console-actions">'+tools.filter(t=>profile.unlockedTools.includes(t.id)).map(t=>'<button class="button secondary" data-action="use-tool" data-value="'+t.id+'">'+esc(t.name)+'</button>').join('')+'</div>'+(toolOutput?'<div class="tool-result" role="status"><strong>'+esc(toolOutput.title)+'</strong>'+esc(toolOutput.message)+'</div>':'')+'</div></section>':'')+
      '<section class="panel"><div class="panel-head"><div class="panel-title">SİSTEM GÜNLÜĞÜ</div><span class="panel-number">YEREL</span></div><div class="panel-content">'+notes.map((n,i)=>'<div class="log-line"><span>['+String(i+1).padStart(2,'0')+']</span><span>'+n+'</span></div>').join('')+'</div></section></aside></div><p class="safety-line">BU BİR EĞİTİM SİMÜLASYONUDUR. GERÇEK SİSTEMLERE VE AĞLARA BAĞLANMAZ.</p>';
  }

  function arsenalView() {
    return '<div class="page-topline"><div class="breadcrumbs">OPERASYON MERKEZİ / <strong>ARAÇLARIM</strong></div><div class="session-status"><span class="status-dot"></span> ENVANTER</div></div><div class="section-heading"><div><div class="eyebrow">OPERASYON EKİPMANLARI</div><h1>Araçlarını geliştir.</h1><p>Görevlerden kazandığın coinlerle sanal araçların kilidini aç.</p></div>'+coins()+'</div><div class="tool-grid">'+tools.map(tool=>{
      const owned=profile.unlockedTools.includes(tool.id), canBuy=profile.coins>=tool.price;
      return '<article class="tool-card '+(owned?'owned':'')+'"><div class="tool-top"><span class="tool-icon">'+icon(tool.icon,24)+'</span><span class="tag '+(owned?'owned':'')+'">'+(owned?'KİLİDİ AÇIK':'KİLİTLİ')+'</span></div><h2>'+esc(tool.name)+'</h2><div class="tiny">'+esc(tool.type)+'</div><p>'+esc(tool.description)+'</p>'+(owned?'<button class="button secondary" disabled>✓ ENVANTERDE</button>':'<button class="button '+(canBuy?'primary':'ghost')+'" data-action="buy" data-value="'+tool.id+'" '+(!canBuy?'disabled':'')+'>'+(canBuy?'KİLİDİ AÇ':'YETERSİZ COIN')+' / '+tool.price+' COIN</button>')+'</article>';
    }).join('')+'</div><p class="tool-footnote">Açılan araçları görev ekranındaki araç konsolunda kullanabilirsin. Görevleri tamamlamak için araç satın almak zorunlu değildir.</p>';
  }

  function fileView() {
    const twist = profile.completed.includes(5), finale = profile.completed.includes(10);
    return '<div class="page-topline"><div class="breadcrumbs">OPERASYON MERKEZİ / <strong>GÖREV DOSYASI</strong></div><div class="session-status"><span class="status-dot"></span> YEREL KAYIT</div></div><div class="section-heading"><div><div class="eyebrow">GİZLİ / EĞİTİM SENARYOSU</div><h1>Operasyon dosyası.</h1><p>Gece vardiyasındaki gelişmeler ve görev kaydın.</p></div></div><div class="file-grid"><section class="panel"><div class="panel-head"><div class="panel-title">OLAY ÖZETİ</div><span class="panel-number">NEXUS / SOC</span></div><div class="panel-content file-copy"><h2>Ağda bir şeyler oluyor.</h2><p>Nexus Güvenlik’te gece vardiyasındasın. Görevin, korumakla sorumlu olduğun A Şirketi’nin ağındaki saldırıları tespit edip durdurmak.</p><p>Saat 02.17’de anormal yoğunluk alarmı geliyor. Dağıtık bir hizmet engelleme saldırısı, çok sayıda kaynaktan gelen isteklerle sistemi meşgul ediyor. Sen, if koşulları ve for döngüleriyle durumu kontrol altına alacaksın.</p>'+(twist?'<p><strong>GÜNCELLEME:</strong> DDoS bir dikkat dağıtma hamlesiydi. Gizli arka kapının hedefi, Nexus’un kendi ağıydı. İzler organize bir suç ağına uzanıyor.</p>':'<p>İlerledikçe yeni istihbarat kayıtları bu dosyada açılacak.</p>')+(finale?'<p><strong>OPERASYON TAMAMLANDI:</strong> Kanıtlar doğrulandı, suç ağının kimlikleri kurgusal FBI birimine bildirildi ve Nexus ağı güvence altına alındı.</p>':'')+'</div></section><section class="panel"><div class="panel-head"><div class="panel-title">VARDİYA KAYDI</div><span class="panel-number">'+profile.completed.length+' / 10</span></div><div class="panel-content"><div class="timeline"><div class="timeline-item"><div class="timeline-index">01</div><div><strong>Göreve katıldın</strong><span>'+esc(profile.username)+' / '+esc(profile.studentNumber)+'</span></div></div><div class="timeline-item"><div class="timeline-index">02</div><div><strong>'+profile.completed.length+' görev tamamlandı</strong><span>Her yeni savunma becerisi bir sonraki görevi açar.</span></div></div><div class="timeline-item"><div class="timeline-index">03</div><div><strong>'+profile.unlockedTools.length+' araç envanterde</strong><span>Coinler ve ilerleme bu cihazda saklanır.</span></div></div></div><button class="button ghost" data-action="clear-data">BU CİHAZDAKİ OYUN VERİLERİNİ SİL</button></div></section></div><p class="safety-line">TÜM KARAKTERLER, ŞİRKETLER VE OLAYLAR KURGUSALDIR. HİÇBİR GERÇEK RAPOR GÖNDERİLMEZ.</p>';
  }

  function modalView() {
    if (!overlay) return '';
    let body = '';
    if (overlay === 'intro') body = '<div class="eyebrow">GELEN GÖREV / 02.17</div><h2>Vardiyan yeni başladı, uzman.</h2><p>Nexus Güvenlik’in operasyon merkezindesin. Müşterimiz A Şirketi’nin ağında olağan dışı bir trafik yükselişi tespit edildi.</p><div class="modal-highlight">&gt; GÖREV: Ağı savun.<br>&gt; YÖNTEM: Koşulları ve döngüleri kullan.<br>&gt; DURUM: İlk analiz bekleniyor.</div><p>İlk 5 görevde blokları sürükleyip bırakarak öğren; sonraki 5 görevde savunma kodunu kendin yaz. Başarılı görevler coin kazandırır.</p><div class="modal-actions"><button class="button primary" data-action="close-modal">VARDİYAYA BAŞLA</button></div>';
    if (overlay === 'finale') body = '<div class="eyebrow">OPERASYON TAMAMLANDI / 10.10</div><h2>Geceyi sen kazandın.</h2><p>DDoS saldırısının arkasındaki dikkat dağıtma planını çözdün. Nexus’un arka kapısını kapattın ve suç ağına ait kurgusal kimlik izlerini doğruladın.</p><div class="modal-highlight">&gt; A ŞİRKETİ: KORUNDU<br>&gt; NEXUS İÇ AĞI: GÜVENLİ<br>&gt; DELİL DOSYASI: KURGUSAL FBI BİRİMİNE BİLDİRİLDİ</div><p><strong>'+esc(profile.username)+'</strong>, koşullarla karar verdin ve döngülerle tekrar eden işleri yönettin. Operasyon başarıyla tamamlandı.</p><div class="modal-actions"><button class="button primary" data-action="close-modal">OPERASYON MERKEZİNE DÖN</button><button class="button ghost" data-action="view-file">GÖREV DOSYASI</button></div>';
    return '<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="'+(overlay==='intro'?'Görev brifingi':'Operasyon sonucu')+'"><div class="modal-head"><span class="eyebrow">NEXUS / OPERASYON MERKEZİ</span><span class="tiny">GÜVENLİ BAĞLANTI</span></div><div class="modal-body">'+body+'</div></section></div>';
  }

  function render() {
    if (!profile) { app.innerHTML = loginView(); return; }
    const content = currentView === 'arsenal' ? arsenalView() : currentView === 'file' ? fileView() : missionView();
    app.innerHTML = shell(content) + modalView();
  }

  function chooseLevel(id) {
    if (!Number.isInteger(id) || id < 1 || id > unlockedLevel()) return;
    currentLevel = id; currentView = 'mission'; hintVisible = false; feedback = null; selectedSlot = null; toolOutput = null; save(); render();
    window.scrollTo({top:0,behavior:'smooth'});
  }

  function placeBlock(index, value) {
    const level = LEVELS[currentLevel-1];
    if (!level || level.mode !== 'blocks' || !level.options.includes(value) || index < 0 || index >= level.answers.length) return;
    if (!Array.isArray(profile.blocks[level.id])) profile.blocks[level.id] = [];
    profile.blocks[level.id][index] = value; selectedSlot = null; feedback = null; save(); render();
    announce((index+1)+'. alana '+value+' yerleştirildi.');
  }

  function runLevel() {
    const level = LEVELS[currentLevel-1];
    let result;
    if (level.mode === 'blocks') {
      const chosen = profile.blocks[level.id] || [];
      if (level.answers.some((_,i)=>!chosen[i])) result = {ok:false,message:'Önce tüm boş alanlara birer blok yerleştir.'};
      else if (level.answers.some((answer,i)=>chosen[i] !== answer)) result = {ok:false,message:'Bazı bloklar görevin istediği sonucu vermiyor. Koşulu ve eylemi tekrar incele; istersen ipucunu aç.'};
      else result = {ok:true,message:'Blokların doğru sırada.'};
    } else result = CodeLab.check(profile.drafts[level.id] ?? level.initial, level);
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
    if (username.length < 2 || username.length > 24) { error.textContent = 'Kullanıcı adı 2 ile 24 karakter arasında olmalı.'; return; }
    if (!/^\d{1,12}$/.test(studentNumber)) { error.textContent = 'Öğrenci numaranı yalnızca rakam kullanarak gir.'; return; }
    activeId = studentNumber;
    const returning = Boolean(profiles[activeId]);
    profile = returning ? normalizeProfile(profiles[activeId]) : normalizeProfile({username,studentNumber});
    profile.username = username;
    currentLevel = Math.min(profile.currentLevel,unlockedLevel()); currentView = 'mission';
    feedback = null; hintVisible = false; selectedSlot = null; overlay = returning ? null : 'intro';
    save(); render();
    announce('Hoş geldin, '+username+'.');
  });

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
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
    if (action === 'view') { currentView=button.dataset.value; feedback=null; hintVisible=false; overlay=null; render(); window.scrollTo({top:0,behavior:'smooth'}); }
    else if (action === 'view-file') { overlay=null; currentView='file'; render(); }
    else if (action === 'level') chooseLevel(Number(button.dataset.value));
    else if (action === 'next') chooseLevel(currentLevel+1);
    else if (action === 'run') runLevel();
    else if (action === 'hint') { hintVisible=!hintVisible; render(); }
    else if (action === 'reset') {
      const level=LEVELS[currentLevel-1];
      if(level.mode==='blocks') profile.blocks[level.id]=[]; else profile.drafts[level.id]=level.initial;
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
    else if (action === 'logout') { try { localStorage.removeItem(activeKey); } catch (_) {} activeId=null; profile=null; overlay=null; render(); }
    else if (action === 'close-modal') { overlay=null; render(); }
    else if (action === 'finale') showOverlay('finale');
    else if (action === 'clear-data' && window.confirm('Bu cihazdaki tüm kullanıcıların oyun kayıtları, coinleri ve ilerlemesi silinsin mi?')) {
      try { localStorage.removeItem(storageKey); localStorage.removeItem(activeKey); } catch (_) {}
      profiles={};activeId=null;profile=null;overlay=null;render();
    }
  });

  app.addEventListener('change', event => {
    if(event.target.id==='level-select') chooseLevel(Number(event.target.value));
  });
  app.addEventListener('input', event => {
    if(event.target.id==='code-input' && profile) { profile.drafts[currentLevel]=event.target.value; feedback=null; save(); }
  });
  app.addEventListener('keydown', event => {
    if(event.target.id==='code-input' && event.key==='Tab') {
      event.preventDefault(); const field=event.target, start=field.selectionStart, end=field.selectionEnd;
      field.setRangeText('  ',start,end,'end'); profile.drafts[currentLevel]=field.value; save();
    }
  });
  app.addEventListener('pointerdown', event => {
    const block=event.target.closest('.code-block');
    if(!block || !profile || event.button!==0) return;
    drag={element:block,pointerId:event.pointerId,x:event.clientX,y:event.clientY,value:LEVELS[currentLevel-1].options[Number(block.dataset.index)],moving:false,ghost:null,target:null};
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
    if(old.moving){suppressClick=true;setTimeout(()=>{suppressClick=false;},50);if(old.target && event.type!=='pointercancel')placeBlock(Number(old.target.dataset.slot),old.value);}
  }
  app.addEventListener('pointerup',finishDrag);
  app.addEventListener('pointercancel',finishDrag);
  render();
})();
