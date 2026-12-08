"use strict";
const levels = [
  {
    name: "Reboot",
    site: "Bakım iskelesi",
    part: "Sol kol",
    color: "#b7d4a5",
    map: [
      "#########",
      "#########",
      "#S..P...#",
      "###.###.#",
      "#.......#",
      "#########"
    ],
    intro: "Sesimi duyuyor musun? Sağ elimle zemini tutabiliyorum. Beni ışığa götür.",
    hint: "Parça aynı satırda, doğuda. x += 1 işlemini üç kez çalıştır. Parçanın üzerindeyken collect() çağır.",
    memory: "Bu elimle birinin elini tutmuşum. Şimdi hatırladım."
  },
  {
    name: "Energy Corridors",
    site: "Dağıtım odası",
    part: "Sol bacak",
    color: "#79d4e2",
    map: [
      "#########",
      "#S.E.D.P#",
      "###.###.#",
      "#.......#",
      "#########"
    ],
    intro: "Bu uğultuyu tanıyorum. Kollarım birlikte çalışırsa o eski röleyi çevirebilirim.",
    hint: "x ekseninde röleye ulaş ve powerOn() çağır. Kapıya bitişikken ve kapıya bakarken openDoor() kullan.",
    memory: "Bir adım. Ne kadar büyük bir şeymiş."
  },
  {
    name: "Mechanical Labyrinth",
    site: "Pres atölyesi",
    part: "Sağ bacak",
    color: "#e5b57c",
    map: [
      "#########",
      "#S.B..###",
      "####..###",
      "####T.P##",
      "#########"
    ],
    intro: "Sandığın arkasında bir iz var. Benimki gibi. Bu yolu daha önce yürümüş olabilir miyim?",
    hint: "Sandığa yaklaş ve push() ile iki kez it. Aşağıdaki koridor için y += 1 kullan. Pres her ikinci komutta etkinleşir.",
    memory: "İki ayağımın sesi farklı. Dinle\u2026 Birlikte güzel geliyorlar."
  },
  {
    name: "Central Core",
    site: "Bellek çekirdeği",
    part: "Kafa modülü",
    color: "#bda4ea",
    map: [
      "#########",
      "#S..#..P#",
      "###T#.#.#",
      "#.....#.#",
      "#########"
    ],
    intro: "Odanın sonunda beni bekleyen şey\u2026 kendi sesimi nereden tanıdığımı biliyor olabilir.",
    hint: "x += 1 ile iki karo ilerle. Presin güvenli anında y += 1 ile alt geçide gir. Kuzeye çıkarken y += -1 kullan.",
    memory: "Burası bir kaçış yolu değildi. Birinin geri dönmesi için ışığı açık bırakmışım."
  },
  {
    name: "Rebirth",
    site: "Yüzey anteni",
    part: "Yüzey bağlantısı",
    color: "#f4d58a",
    map: [
      "#########",
      "#S..E..X#",
      "#.#####.#",
      "#.......#",
      "#########"
    ],
    intro: "Şimdi hatırlıyorum. Ben sinyalleri karşılayan robottum. Bu kez biri benimkini duydu.",
    hint: "Rölede powerOn() çağır. Sarı çıkışa ulaşınca repairAntenna() ile anteni bağla.",
    memory: "Başta yalnızca bir sinyaldim. Şimdi buradayım. Sen de oradasın. Teşekkür ederim, dostum."
  }
];
const actions = {
  x: "x +=",
  y: "y +=",
  go: "moveForward()",
  back: "moveBackward()",
  right: "turn(90)",
  left: "turn(-90)",
  wait: "wait()",
  scan: "scan()",
  collect: "collect()",
  power: "powerOn()",
  open: "openDoor()",
  push: "push()",
  pull: "pull()",
  interact: "interact()",
  repair: "repairAntenna()"
};
const sensors = {
  ahead: "isFree(front)",
  rightFree: "isFree(right)",
  leftFree: "isFree(left)",
  eastFree: "isFree(x + 1, y)",
  westFree: "isFree(x - 1, y)",
  southFree: "isFree(x, y + 1)",
  northFree: "isFree(x, y - 1)",
  wall: "!isFree(front)",
  part: "onPart()",
  door: "isDoorOpen()",
  energy: "hasPower()",
  danger: "isPressActive(front)",
  object: "hasBox(front)",
  goal: "atGoal()"
};
const isAxis = k => k === "x" || k === "y";
const isStep = value => value === -1 || value === 1;
const dirs = [
  [
    1,
    0
  ],
  [
    0,
    1
  ],
  [
    -1,
    0
  ],
  [
    0,
    -1
  ]
];
function fresh(i) {
  let map = levels[i].map, y = map.findIndex(r => r.includes("S")), by = map.findIndex(r => r.includes("B"));
  return {
    i,
    x: map[y].indexOf("S"),
    y,
    d: 0,
    power: false,
    open: false,
    t: 0,
    box: by < 0 ? null : [
      map[by].indexOf("B"),
      by
    ],
    done: false
  };
}
function tile(w, x = w.x, y = w.y) {
  return levels[w.i].map[y]?.[x] || "#";
}
function adjacent(w, offset = 0) {
  let [dx, dy] = dirs[(w.d + offset + 4) % 4];
  return [
    w.x + dx,
    w.y + dy
  ];
}
function blocked(w, x, y) {
  let k = tile(w, x, y);
  return k === "#" || k === "D" && !w.open || k === "T" && w.t % 2 === 0 || w.box?.join() === [
    x,
    y
  ].join();
}
function sense(w, s) {
  let a = adjacent(w), k = tile(w);
  switch (s) {
  case "ahead":
    return !blocked(w, ...a);
  case "rightFree":
    return !blocked(w, ...adjacent(w, 1));
  case "leftFree":
    return !blocked(w, ...adjacent(w, -1));
  case "eastFree":
    return !blocked(w, w.x + 1, w.y);
  case "westFree":
    return !blocked(w, w.x - 1, w.y);
  case "southFree":
    return !blocked(w, w.x, w.y + 1);
  case "northFree":
    return !blocked(w, w.x, w.y - 1);
  case "wall":
    return blocked(w, ...a);
  case "part":
    return k === "P";
  case "goal":
    return k === "P" || k === "X";
  case "energy":
    return w.power;
  case "danger":
    return tile(w, ...a) === "T" && w.t % 2 === 0;
  case "object":
    return w.box?.join() === a.join();
  case "door":
    return w.open;
  }
}
function act(w, cmd, arg) {
  let a = adjacent(w), b = adjacent(w, 2), k = tile(w);
  if (cmd === "interact")
    cmd = k === "P" ? "collect" : k === "E" ? "power" : k === "X" ? "repair" : "open";
  if (isAxis(cmd) || cmd === "go" || cmd === "back") {
    if (isAxis(cmd) && !isStep(arg))
      throw Error("Koordinat işlemi için -1 veya 1 kullan.");
    const [x, y] = isAxis(cmd)
      ? [w.x + (cmd === "x" ? arg : 0), w.y + (cmd === "y" ? arg : 0)]
      : cmd === "go" ? a : b;
    if (blocked(w, x, y))
      throw Error("Yol kapalı. Burada durdum. Yönümü veya zamanlamayı değiştirelim.");
    if (isAxis(cmd))
      w.d = cmd === "x" ? (arg === 1 ? 0 : 2) : (arg === 1 ? 1 : 3);
    [w.x, w.y] = [x, y];
  }
  if (cmd === "left" || cmd === "right")
    w.d = (w.d + (cmd === "right" ? 1 : 3)) % 4;
  if (cmd === "power") {
    if (w.i < 1 || k !== "E")
      throw Error("Enerji rölesinin üzerinde olmalıyım.");
    w.power = true;
  }
  if (cmd === "open") {
    if (!w.power || tile(w, ...a) !== "D")
      throw Error("Önümde bir kapı ve rölede enerji olmalı.");
    w.open = true;
  }
  if (cmd === "push" || cmd === "pull") {
    if (w.i < 1 || !sense(w, "object"))
      throw Error("İki kolum ve önümde bir sandık gerekli.");
    if (cmd === "push") {
      let p = a.map((v, i) => 2 * v - [
        w.x,
        w.y
      ][i]);
      if (blocked(w, ...p))
        throw Error("Sandığın arkasında yer yok.");
      w.box = p;
      [w.x, w.y] = a;
    } else {
      if (blocked(w, ...b))
        throw Error("Arkam dolu.");
      w.box = [
        w.x,
        w.y
      ];
      [w.x, w.y] = b;
    }
  }
  if (cmd === "collect") {
    if (k !== "P")
      throw Error("Sinyal burada zayıf. Parçanın üzerine gelmeliyim.");
    w.done = true;
  }
  if (cmd === "repair") {
    if (k !== "X" || !w.power)
      throw Error("Anten için röleden enerji ve çıkışa bağlantı gerekiyor.");
    w.done = true;
  }
  w.t++;
}
const controls = [
  "if",
  "else if",
  "else",
  "for"
];
function validate(seq, depth = 0) {
  if (depth > 8)
    throw Error("En fazla sekiz kat iç içe blok kullanabilirsin.");
  let prev = "";
  for (const n of seq) {
    if (!Object.hasOwn(actions, n.k) && !controls.includes(n.k))
      throw Error("Bilinmeyen blok.");
    if ([
        "else",
        "else if"
      ].includes(n.k) && ![
        "if",
        "else if"
      ].includes(prev))
      throw Error("Bu dalı bir if bloğuna bağla.");
    if ([
        "if",
        "else if"
      ].includes(n.k) && !Object.hasOwn(sensors, n.arg))
      throw Error("Koşul yuvasına bir sensör yerleştir.");
    if (n.k === "for" && (!Number.isInteger(n.arg) || n.arg < 1 || n.arg > 9))
      throw Error("Döngüye bir tekrar sayısı yerleştir.");
    if (isAxis(n.k) && !isStep(n.arg))
      throw Error(actions[n.k] + " yuvasına -1 veya 1 bloğunu yerleştir.");
    if (controls.includes(n.k)) {
      if (!n.body?.length)
        throw Error("Kontrol bloğunun içine bir komut yerleştir.");
      validate(n.body, depth + 1);
    }
    prev = n.k;
  }
}
function* execute(seq, w) {
  let matched = false;
  for (const n of seq) {
    if (n.k === "for") {
      for (let i = 1; i <= n.arg; i++) {
        yield {
          n,
          label: i + " / " + n.arg
        };
        yield* execute(n.body, w);
      }
    } else if (controls.includes(n.k)) {
      if (n.k === "if")
        matched = false;
      let skipped = matched;
      let yes = !matched && (n.k === "else" || sense(w, n.arg));
      yield {
        n,
        label: skipped ? "Atlandı" : yes ? "Doğru" : "Yanlış"
      };
      if (yes) {
        matched = true;
        yield* execute(n.body, w);
      }
    } else
      yield {
        n,
        action: n.k
      };
  }
}
if (typeof module !== "undefined")
  module.exports = {
    levels,
    actions,
    sensors,
    fresh,
    act,
    sense,
    validate,
    execute
  };
