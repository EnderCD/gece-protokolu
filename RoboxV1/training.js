"use strict";
const lessons = [
  {
    text: "İleri git bloğunu alttaki yuvaya bırak ve Çalıştır. Sağ elimle bir adım çekileyim.",
    keys: ["go"],
    ok: (w, p) => w.x === 2
  },
  {
    text: "Bu kez iki İleri git bloğunu uç uca bağla. Tek çalıştırmada iki karo ilerleyelim.",
    keys: ["go"],
    ok: (w, p) => w.x === 3 && p.length >= 2
  },
  {
    text: "Akış sekmesinden if ekle. Koşuluna Önü açık mı? sensörünü, içine İleri git bloğunu bırak.",
    keys: [
      "if",
      "ahead",
      "go"
    ],
    ok: (w, p) => w.x === 2 && p.some(n => n.k === "if" && n.arg === "ahead" && n.body.some(b => b.k === "go"))
  },
  {
    text: "Önüm duvar. if [Önü açık mı?] içine İleri git koy. Altına else if [Sağ taraf açık mı?] ve içine Sağa dön yerleştir. Son dal else içine Sola dön koy.",
    keys: [
      "if",
      "else if",
      "else",
      "ahead",
      "rightFree",
      "go",
      "right",
      "left"
    ],
    ok: (w, p) => w.d === 0 && p.some(n => n.k === "if") && p.some(n => n.k === "else if") && p.some(n => n.k === "else")
  },
  {
    text: "Üç adım için tek komut yazalım. for bloğunun sayı yuvasına 3, gövdesine İleri git bırak.",
    keys: [
      "for",
      3,
      "go"
    ],
    ok: (w, p) => w.x === 4 && p.some(n => n.k === "for" && n.arg === 3 && n.body.some(b => b.k === "go"))
  }
];
let lesson = null, held = null;
function beginLesson() {
  if (active || lesson !== null)
    return;
  held = {
    world,
    program,
    category,
    undoStack,
    redoStack,
    stats
  };
  stats = defaults();
  startLesson(0);
}
function startLesson(i) {
  lesson = i;
  world = fresh(0);
  if (i === 3)
    world.d = 3;
  program = [];
  category = i < 2 ? "Hareket" : "Akış";
  undoStack = [];
  redoStack = [];
  pick = null;
  $("lesson").textContent = "Dersten çık";
  info();
  $("chapter").textContent = "SIGNAL SCHOOL \xB7 " + (i + 1) + " / 5";
  editor();
  say(lessons[i].text);
  feedback("Blokları yerleştir ve çalıştır.");
}
function endLesson() {
  stop();
  ({world, program, category, undoStack, redoStack, stats} = held);
  held = null;
  lesson = null;
  $("lesson").textContent = "Blok dersi";
  info();
  editor();
  say(levels[world.i].intro);
  feedback("Ana görevine döndün.");
  save();
}
function gradeLesson() {
  let i = lesson;
  if (lessons[i].ok(world, program)) {
    tone("repair");
    panel("Signal School", [
      "Hareket bağlantısı kuruldu.",
      "Artık komutları sıraya koyabiliyoruz.",
      "Sensörüm karar verdi. Yol açıkken ilerledim.",
      "Önümü kontrol ettim, sonra sağa baktım. Yalnızca uygun dalı çalıştırdım.",
      "Üç adımı tek döngüye sığdırdın. Şimdi birlikte yolumuzu bulabiliriz."
    ][i], [[
        i === 4 ? "Göreve dön" : "Sonraki alıştırma",
        () => i === 4 ? endLesson() : startLesson(i + 1)
      ]], false);
  } else {
    world = fresh(0);
    if (i === 3)
      world.d = 3;
    info();
    feedback("Aynı konumdan yeniden deneyebilirsin.");
    say(lessons[i].text, "alert");
  }
}
