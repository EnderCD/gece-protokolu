"use strict";
let world = fresh(0), stats, active = false, iterator = null, auto = false, busy = false, token = 0, speed = 1, anim = null, speechId = 0, shown = "home", ending = false, promptInstall, clock = 0, highest = 0;
const SAVE = "robox.field.v1", SET = "robox.sound.v1";
const defaults = () => ({
  runs: 0,
  blocks: 0,
  ifs: 0,
  loops: 0,
  seconds: 0,
  errors: 0
});
stats = defaults();
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
let vol = Object.assign({
    master: 0.55,
    music: 0.22,
    sfx: 0.5,
    voice: 0.3
  }, read(SET)), audio, master, musicGain, musicBuffer, musicSource;
function audioOn() {
  try {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.connect(audio.destination);
      musicGain = audio.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(master);
    }
    master.gain.setTargetAtTime(vol.master, audio.currentTime, 0.03);
    updateMusicVolume();
    audio.resume().catch(() => {
    });
  } catch {
  }
}
function updateMusicVolume() {
  if (musicGain)
    musicGain.gain.setTargetAtTime(document.hidden ? 0 : vol.music, audio.currentTime, 0.03);
}
function startMusic() {
  if (!musicGain || musicSource)
    return;
  musicBuffer ??= renderSoundtrack(audio);
  const source = audio.createBufferSource();
  source.buffer = musicBuffer;
  source.loop = true;
  source.connect(musicGain);
  source.onended = () => source.disconnect();
  source.start();
  musicSource = source;
}
function stopMusic() {
  if (!musicSource)
    return;
  musicSource.stop();
  musicSource = null;
}
function note(hz, len, amp, type = "sine", out = master, delay = 0) {
  if (!audio || !amp)
    return;
  let t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t + Math.min(0.05, len / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
  };
}
function tone(k) {
  const sounds = {
    drag: [220],
    snap: [
      520,
      760
    ],
    fail: [
      155,
      101
    ],
    start: [
      270,
      405,
      540
    ],
    repair: [
      330,
      415,
      494,
      660
    ],
    finish: [
      330,
      392,
      494,
      590,
      784
    ],
    step: [126],
    check: [460],
    scan: [
      540,
      710
    ],
    open: [
      154,
      231
    ],
    power: [
      220,
      440
    ],
    wait: [190],
    turn: [170]
  };
  (sounds[k] || sounds.step).forEach((f, i) => note(f, k === "finish" ? 0.6 : 0.14, vol.sfx * 0.18, "triangle", master, i * 0.09));
}
function say(msg, mood = "calm") {
  let id = ++speechId, el = $("speech"), face = $("face");
  face.dataset.mood = mood;
  face.setAttribute("aria-label", "Robox: " + ({
    calm: "sakin",
    happy: "mutlu",
    alert: "endişeli",
    curious: "meraklı",
    thinking: "düşünüyor",
    scared: "korkmuş",
    excited: "heyecanlı",
    sad: "üzgün",
    surprised: "şaşırmış",
    proud: "gururlu",
    disappointed: "hayal kırıklığına uğramış"
  }[mood] || mood));
  face.classList.add("talking");
  el.textContent = "";
  let i = 0;
  function tick() {
    if (id !== speechId)
      return;
    i += 3;
    el.textContent = msg.slice(0, i);
    if (i % 12 === 3 && shown === "game")
      note(370 + (msg.charCodeAt(i - 1) || 1) % 8 * 32, 0.04, vol.voice * 0.09, "triangle");
    if (i < msg.length)
      setTimeout(tick, 28);
    else
      face.classList.remove("talking");
  }
  tick();
}
function save() {
  if (lesson !== null || shown !== "game" && !ending)
    return;
  let now = Date.now();
  if (clock) {
    stats.seconds += (now - clock) / 1000;
    clock = ending ? 0 : now;
  }
  try {
    localStorage.setItem(SAVE, JSON.stringify({
      world,
      program,
      stats,
      ending,
      highest
    }));
  } catch {
    feedback("Bu cihazda kayıt saklanamadı.");
  }
}
function info() {
  let L = levels[world.i];
  $("chapter").textContent = "CHAPTER " + String(world.i + 1).padStart(2, "0") + " / 05";
  $("levelTitle").textContent = L.name;
  $("site").textContent = L.site;
  $("parts").textContent = Math.min(4, world.i + (world.done ? 1 : 0)) + " / 4 parça";
  $("pos").textContent = [
    "Doğu \u2192",
    "Güney \u2193",
    "Batı \u2190",
    "Kuzey \u2191"
  ][world.d] + " \xB7 " + world.x + "," + world.y;
  $("mission").textContent = (world.i < 4 ? "Bul \u2022 " : "Bağla \u2022 ") + L.part;
}
function tutorial() {
  if (lesson !== null || world.i !== 0)
    return;
  if (!stats.runs && program.length === 1)
    feedback("İlk bağlantı hazır. Aynı yuvaya iki İleri git daha ekleyebilirsin.");
  if (!stats.runs && program.length === 3)
    feedback("Çalıştır. Parçaya varınca İşlem sekmesinden Parçayı topla bloğunu kullan.");
}
function help() {
  if (lesson !== null) {
    say(lessons[lesson].text);
    return;
  }
  let notes = [
    levels[world.i].hint,
    "Boş yuvaya komut eklemek için bloğa, sonra yuvaya dokun. \xD7 ile bir komutu kaldırabilirsin.",
    "Akış sekmesinden if seç. Sensör sekmesindeki Önü açık mı? bloğunu koşul yuvasına, İleri git bloğunu içine koy.",
    "else if ve else bloklarını if ile aynı hizaya yerleştir. İlk doğru dal çalışır.",
    "for bloğuna Sayı sekmesinden bir sayı, içine bir komut yerleştir."
  ];
  say(notes[help.i++ % notes.length], "thinking");
}
help.i = 0;
function enter(i = 0, restore = null) {
  stop();
  world = restore?.world || fresh(i);
  program = restore?.program || [];
  stats = restore?.stats || stats;
  ending = restore?.ending || false;
  highest = Math.max(highest, restore?.highest || 0, world.i);
  undoStack = [];
  redoStack = [];
  pick = null;
  category = "Hareket";
  shown = "game";
  startMusic();
  clock = Date.now();
  $("game").hidden = false;
  $("home").hidden = true;
  window.scrollTo(0, 0);
  info();
  editor();
  feedback(world.i === 0 ? "İleri git bloğunu alıp boş yuvaya bırak." : "Programını kur, ardından çalıştır.");
  say(levels[world.i].intro, [
    "curious",
    "thinking",
    "scared",
    "surprised",
    "excited"
  ][world.i]);
  help.i = 0;
  save();
  if (ending)
    finish();
  else if (world.done)
    reward();
}
function home() {
  if (lesson !== null)
    endLesson();
  save();
  stop();
  shown = "home";
  stopMusic();
  clock = 0;
  speechId++;
  $("game").hidden = true;
  $("home").hidden = false;
  $("resume").hidden = !read(SAVE);
  $("start").textContent = read(SAVE) ? "Yeni oyun \u2197" : "Oyuna başla \u2197";
  $("linkState").textContent = "Sinyal bekleniyor";
  window.scrollTo(0, 0);
}
const delay = ms => new Promise(r => setTimeout(r, ms));
async function connect(resume) {
  if (shown !== "home")
    return;
  audioOn();
  shown = "link";
  tone("start");
  document.querySelector(".glass").classList.add("is-linking");
  for (const m of [
      "Frekans taranıyor\u2026",
      "Bilinmeyen sinyal bulundu",
      "Robox ile bağlantı kuruldu"
    ]) {
    $("linkState").textContent = m;
    await delay(360);
  }
  document.querySelector(".glass").classList.remove("is-linking");
  let data = resume && read(SAVE);
  if (!data) {
    stats = defaults();
    highest = 0;
  }
  enter(0, data);
  $("game").animate([
    {
      opacity: 0,
      transform: "translateY(10px)"
    },
    {
      opacity: 1,
      transform: "translateY(0)"
    }
  ], { duration: 400 });
}
function panel(title, message, buttons = [], close = true) {
  let body = $("dialogBody");
  body.replaceChildren();
  let h = document.createElement("h2");
  h.textContent = title;
  body.append(h);
  if (message) {
    let p = document.createElement("p");
    p.textContent = message;
    body.append(p);
  }
  for (const [name, fn] of buttons)
    body.append(btn(name, "", () => {
      $("modal").close();
      fn();
    }));
  $("closeDialog").hidden = !close;
  if (!$("modal").open)
    $("modal").showModal();
  return body;
}
$("modal").oncancel = e => {
  if ($("closeDialog").hidden)
    e.preventDefault();
};
$("closeDialog").onclick = () => $("modal").close();
$("start").onclick = () => {
  if (read(SAVE))
    panel("New Signal", "Yeni oyun mevcut ilerlemenin üzerine kaydedilir.", [[
        "Yeni oyun başlat",
        () => connect(false)
      ]]);
  else
    connect(false);
};
$("resume").onclick = () => connect(true);
$("menu").onclick = home;
$("hint").onclick = help;
$("lesson").onclick = () => lesson === null ? beginLesson() : endLesson();
document.querySelectorAll(".settings").forEach(b => b.onclick = () => {
  audioOn();
  let d = panel("Audio Settings", "Ses düzeyleri bu cihazda saklanır.");
  for (const [key, title] of Object.entries({
      master: "Genel",
      music: "Müzik",
      sfx: "Efekt",
      voice: "Robox sesi"
    })) {
    let l = document.createElement("label"), s = document.createElement("input");
    s.type = "range";
    s.min = 0;
    s.max = 100;
    s.value = vol[key] * 100;
    l.textContent = title;
    l.append(s);
    d.append(l);
    s.oninput = () => {
      vol[key] = +s.value / 100;
      audioOn();
      try {
        localStorage.setItem(SET, JSON.stringify(vol));
      } catch {
      }
    };
    s.onchange = () => tone("snap");
  }
});
function stop() {
  token++;
  active = false;
  busy = false;
  auto = false;
  iterator = null;
  anim = null;
  $("run").disabled = false;
  $("step").disabled = false;
  $("stop").disabled = true;
  document.querySelector(".running")?.classList.remove("running");
  if (shown === "game")
    editor();
}
$("stop").onclick = () => {
  stop();
  if (world.done) {
    reward();
    return;
  }
  feedback("Program durduruldu. Robox son konumunda.");
  save();
};
$("speed").onclick = () => {
  speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1;
  $("speed").textContent = speed + "\xD7 hız";
};
let budget = 0;
async function play(continuous) {
  if (world.done || busy || active && auto)
    return;
  if (!active) {
    try {
      if (!program.length)
        throw Error("Önce bir komut bağla.");
      validate(program);
    } catch (e) {
      feedback(e.message);
      tone("fail");
      return;
    }
    audioOn();
    tone("start");
    active = true;
    iterator = execute(program, world);
    budget = 0;
    stats.runs++;
    pick = null;
    editor();
    $("stop").disabled = false;
  }
  auto = continuous;
  let key = token;
  busy = true;
  $("run").disabled = true;
  $("step").disabled = true;
  do {
    let res = iterator.next();
    if (res.done) {
      stop();
      if (lesson !== null) {
        gradeLesson();
        return;
      }
      feedback("Program tamamlandı. Yeni komutları buradan çalıştırabilirsin.");
      save();
      return;
    }
    if (++budget > 700) {
      stop();
      feedback("700 adım sınırına ulaşıldı. Döngüyü kısalt.");
      save();
      return;
    }
    let {
      n,
      label: state,
      action
    } = res.value;
    document.querySelector(".running")?.classList.remove("running");
    let node = $("n-" + n.id);
    node?.classList.add("running");
    feedback(label(n.k) + (state ? " \xB7 " + state : ""));
    let ms = (action ? Math.max(230, 490 - world.i * 50) : 240) / speed;
    let prev = { ...world };
    try {
      if (action) {
        act(world, action);
        stats.blocks++;
        anim = {
          prev,
          at: performance.now(),
          ms,
          action
        };
        tone(world.done ? "repair" : action === "right" || action === "left" ? "turn" : action);
        if (action === "scan")
          say("Tarama bitti. " + levels[world.i].hint, "alert");
      } else {
        if (n.k === "for" && state.startsWith("1 /"))
          stats.loops++;
        if (n.k === "if" || n.k === "else if")
          stats.ifs++;
        tone("check");
      }
      info();
      save();
    } catch (e) {
      stats.errors++;
      stop();
      feedback(e.message);
      say(e.message, stats.errors % 3 === 0 ? "sad" : "disappointed");
      tone("fail");
      if (lesson !== null) {
        world = fresh(0);
        if (lesson === 3)
          world.d = 3;
        info();
      }
      save();
      return;
    }
    await delay(ms);
    if (token !== key)
      return;
    anim = null;
    if (world.done) {
      stop();
      reward();
      return;
    }
  } while (auto);
  busy = false;
  $("step").disabled = false;
  $("run").disabled = false;
}
$("run").onclick = () => play(true);
$("step").onclick = () => play(false);
function reward() {
  let L = levels[world.i];
  say(L.memory, [
    "happy",
    "surprised",
    "excited",
    "proud",
    "happy"
  ][world.i]);
  tone("repair");
  save();
  if (world.i === 4) {
    ending = true;
    save();
    cinema();
    return;
  }
  let b = panel("Module Restored", L.memory, [[
      levels[world.i + 1].name + " \u2192",
      () => enter(world.i + 1)
    ]], false);
  let strip = document.createElement("p");
  strip.className = "parts";
  strip.textContent = L.part + " bağlandı \u2022 " + (world.i + 1) + " / 4";
  b.prepend(strip);
  portrait(b);
}
function portrait(b) {
  let p = document.createElement("canvas");
  p.id = "portrait";
  p.setAttribute("aria-label", "Robox onarım görüntüsü");
  b.insertBefore(p, b.children[1] || null);
}
async function cinema() {
  let b = panel("Signal Return", "Yüzey anteni etkin. Sistemler yeniden bağlanıyor\u2026", [], false);
  portrait(b);
  tone("finish");
  for (const text of [
      "Kollar çevrimiçi.",
      "Denge sistemi çevrimiçi.",
      "Bellek ve yüzey bağlantısı çevrimiçi."
    ]) {
    feedback(text);
    b.querySelector("p").textContent = text;
    await delay(620);
  }
  finish();
}
function finish() {
  ending = true;
  save();
  let b = panel("ROBOX \u2014 System Restored", levels[4].memory, [
    [
      "Yeniden oyna",
      () => {
        stats = defaults();
        highest = 0;
        enter();
      }
    ],
    [
      "Ana menü",
      home
    ],
    [
      "Bölüm seç",
      chapters
    ]
  ], false);
  portrait(b);
  let parts = document.createElement("p");
  parts.className = "parts";
  parts.textContent = "\u2713 Sol kol \xB7 Sol bacak \xB7 Sağ bacak \xB7 Kafa";
  let dl = document.createElement("dl");
  dl.className = "stats";
  for (let [k, v] of Object.entries({
      "Onarım": "%100",
      "Oynanış süresi": Math.floor(stats.seconds / 60) + " dk " + Math.floor(stats.seconds % 60) + " sn",
      "Çalıştırılan program": stats.runs,
      "Yürütülen komut": stats.blocks,
      "Tamamlanan görev": "5 / 5",
      "Çözülen bölge": "5 / 5",
      "Koşul değerlendirmesi": stats.ifs,
      "Başlatılan döngü": stats.loops,
      "Başarılı komut oranı": "%" + Math.round(100 * stats.blocks / Math.max(1, stats.blocks + stats.errors))
    })) {
    let dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k;
    dd.textContent = v;
    dl.append(dt, dd);
  }
  b.insertBefore(parts, b.querySelector("button"));
  b.insertBefore(dl, b.querySelector("button"));
}
function chapters() {
  panel("Chapter Select", "Seçtiğin bölümün başından devam edeceksin.", levels.slice(0, highest + 1).map((l, i) => [
    l.name,
    () => enter(i)
  ]).concat([[
      "Geri",
      finish
    ]]), false);
}
function frame(now) {
  let t = now / 1000;
  if (shown === "home" || shown === "link") {
    signalArt($("radar"), t);
    if (shown === "link" && $("linkState").textContent.includes("kuruldu")) {
      let [c, w, h] = surface($("radar"));
      rect(c, w * 0.28, h * 0.24, w * 0.44, h * 0.5, "#2c4034");
      for (let x of [
          0.36,
          0.56
        ])
        rect(c, w * x, h * 0.39, w * 0.07, 8, "#cbd1b7");
      rect(c, w * 0.48, h * 0.57, w * 0.055, 3, "#cbd1b7");
    }
  } else {
    let v = null;
    if (anim) {
      let q = Math.min(1, (now - anim.at) / anim.ms), p = q * q * (3 - 2 * q), a = anim.prev, d = (world.d - a.d + 6) % 4 - 2;
      v = {
        x: a.x + (world.x - a.x) * p,
        y: a.y + (world.y - a.y) * p,
        angle: (a.d + d * p) * Math.PI / 2,
        move: Math.sin(q * Math.PI),
        action: anim.action,
        phase: q,
        pulse: [
          "scan",
          "collect",
          "repair",
          "power"
        ].includes(anim.action) ? q : 0
      };
    }
    worldArt($("world"), world, t, v);
    let port = $("portrait");
    if (port && $("modal").open) {
      let [c, w, h] = surface(port);
      c.clearRect(0, 0, w, h);
      robot(c, w / 2, h * 0.53 + Math.sin(t * 2) * 2, 1.8, Math.min(4, world.i + 1), t, 0.3);
    }
  }
  requestAnimationFrame(frame);
}
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => {
  updateMusicVolume();
  if (shown !== "game")
    return;
  if (document.hidden) {
    save();
    clock = 0;
  } else
    clock = Date.now();
});
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  promptInstall = e;
  $("install").hidden = false;
});
$("install").onclick = async () => {
  if (promptInstall) {
    await promptInstall.prompt();
    promptInstall = null;
    $("install").hidden = true;
  }
};
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {
  });
home();
requestAnimationFrame(frame);
