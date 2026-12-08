"use strict";
const lessons = [
  {
    text: "Hareket’ten x += bloğunu ekle. Sayı’dan 1 bloğunu alıp x yuvasına bağla. x sağa, y aşağı doğru artar.",
    keys: ["x", 1],
    ok: w => w.x === 2
  },
  {
    text: "İki x += bloğu ekle. İkisinin de sayı yuvasına 1 bağla. Program sonunda x = 3 olmalı.",
    keys: ["x", 1],
    ok: (w, p) => w.x === 3 && p.length >= 2
  },
  {
    text: "if bloğuna isFree(x + 1, y) sensörünü bağla. Gövdeye x +=, onun sayı yuvasına 1 ekle.",
    keys: [
      "if",
      "eastFree",
      "x",
      1
    ],
    ok: (w, p) => w.x === 2 && p.some(n => n.k === "if" && n.arg === "eastFree" && n.body.some(b => b.k === "x" && b.arg === 1))
  },
  {
    text: "if (isFree(x, y - 1)) gövdesine y += -1 koy. Altına else if (isFree(x, y + 1)) ekle ve gövdesinde y += 1 kur. Son else dalına turn(-90) bağla.",
    keys: [
      "if",
      "else if",
      "else",
      "northFree",
      "southFree",
      "y",
      -1,
      1,
      "left"
    ],
    ok: (w, p) => w.y === 3 && p.some((n, index) =>
      n.k === "if" && n.arg === "northFree" && n.body.some(b => b.k === "y" && b.arg === -1) &&
      p[index + 1]?.k === "else if" && p[index + 1].arg === "southFree" &&
      p[index + 1].body.some(b => b.k === "y" && b.arg === 1) && p[index + 2]?.k === "else")
  },
  {
    text: "for bloğunun sınırına 3 bağla. Gövdeye x += 1 kur. Döngü sonunda x = 4 olmalı.",
    keys: [
      "for",
      3,
      "x",
      1
    ],
    ok: (w, p) => w.x === 4 && p.some(n => n.k === "for" && n.arg === 3 && n.body.some(b => b.k === "x" && b.arg === 1))
  }
];
let lesson = null, held = null;
function lessonWorld(i) {
  const start = fresh(0);
  if (i === 3) {
    start.x = 3;
    start.d = 3;
  }
  return start;
}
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
  world = lessonWorld(i);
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
      "Kuzey kapalıydı. Güney açık olduğu için yalnızca y += 1 çalıştı.",
      "Üç adımı tek döngüye sığdırdın. Şimdi birlikte yolumuzu bulabiliriz."
    ][i], [[
        i === 4 ? "Göreve dön" : "Sonraki alıştırma",
        () => i === 4 ? endLesson() : startLesson(i + 1)
      ]], false);
  } else {
    world = lessonWorld(i);
    info();
    feedback("Aynı konumdan yeniden deneyebilirsin.");
    say(lessons[i].text, "alert");
  }
}
