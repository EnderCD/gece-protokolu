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
    hint: "Doğuya bakıyorsun. Üç adım ilerle, ışığın üzerinde parçayı topla.",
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
    hint: "Mavi rölenin üzerine gel ve enerjiyi etkinleştir. Kapıya bitişikken yüzünü kapıya çevir ve aç.",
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
    hint: "Sandığa yaklaş, iki kolunla it. Bir daha itince aşağı giden koridora sapabilirsin. Turuncu pres her ikinci komutta etkinleşir.",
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
    hint: "Doğuya iki adım ilerle, güneye dön. Pres etkinse bekle. Alt geçitten kuzeye ve ardından doğuya ilerle.",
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
    hint: "Rölede enerjiyi etkinleştir. Sarı çıkışa ulaş ve Onarım yap bloğuyla anteni bağla.",
    memory: "Başta yalnızca bir sinyaldim. Şimdi buradayım. Sen de oradasın. Teşekkür ederim, dostum."
  }
];
const actions = {
  go: "İleri git",
  back: "Geri git",
  right: "Sağa dön",
  left: "Sola dön",
  wait: "Bekle",
  scan: "Çevreyi tara",
  collect: "Parçayı topla",
  power: "Enerjiyi etkinleştir",
  open: "Kapıyı aç",
  push: "Nesneyi it",
  pull: "Nesneyi çek",
  interact: "Etkileşime geç",
  repair: "Onarım yap"
};
const sensors = {
  ahead: "Önü açık mı?",
  rightFree: "Sağ taraf açık mı?",
  leftFree: "Sol taraf açık mı?",
  wall: "Engel var mı?",
  part: "Parça bulundu mu?",
  door: "Kapı açık mı?",
  energy: "Enerji yeterli mi?",
  danger: "Tehlike var mı?",
  object: "Nesne algılandı mı?",
  goal: "Hedefe ulaşıldı mı?"
};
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
function act(w, cmd) {
  let a = adjacent(w), b = adjacent(w, 2), k = tile(w);
  if (cmd === "interact")
    cmd = k === "P" ? "collect" : k === "E" ? "power" : k === "X" ? "repair" : "open";
  if (cmd === "go" || cmd === "back") {
    let p = cmd === "go" ? a : b;
    if (blocked(w, ...p))
      throw Error("Yol kapalı. Burada durdum. Yönümü veya zamanlamayı değiştirelim.");
    [w.x, w.y] = p;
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
