"use strict";
const TAU = Math.PI * 2;
function rect(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function line(c, points, col, width = 1) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = col;
  c.lineWidth = width;
  c.stroke();
}
function circle(c, x, y, r, col) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = col;
  c.fill();
}
function plate(c, x, y, w, h, base, edge) {
  rect(c, x + 2, y + 3, w, h, "#060e12");
  rect(c, x, y, w, h, edge);
  rect(c, x + 1, y + 2, w - 2, h - 3, base);
  rect(c, x + 2, y + 2, w - 4, 1, "#ffffff34");
}
function robot(c, x, y, size, stage, t = 0, motion = 0, angle = 0, live = false) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.rotate(angle);
  let sway = Math.sin(t * 8) * motion;
  c.scale(1 + 0.025 * sway, 1 - 0.025 * sway);
  const metal = live ? "#e2eee8" : "#abb5a5";
  const dark = live ? "#122426" : "#394849";
  const hot = live ? "#ffac61" : "#de9462";
  function arm(side) {
    c.save();
    c.scale(side, 1);
    c.rotate((sway * 0.16 + Math.sin(t * 1.8) * 0.035) * side);
    circle(c, 12, 0, 5, dark);
    plate(c, 13, -1, 5, 12, metal, dark);
    circle(c, 16, 10, 3, hot);
    plate(c, 14, 10, 7, 9, metal, dark);
    rect(c, 13, 18, 3, 4, dark);
    rect(c, 19, 18, 3, 4, dark);
    c.restore();
  }
  for (let i = 0; i < Math.min(2, Math.max(0, stage - 1)); i++) {
    let xx = i === 0 ? -8 : 3;
    plate(c, xx, 11 + sway * (i ? 2 : -2), 6, 10, metal, dark);
    plate(c, xx - 1, 19 + sway * (i ? 2 : -2), 9, 4, dark, metal);
  }
  arm(1);
  if (stage >= 1)
    arm(-1);
  plate(c, -11, -10, 22, 24, live ? metal : "#b4b8a5", dark);
  plate(c, -8, -8, 16, 11, "#293e41", "#687875");
  rect(c, -6, -6, 3, 6, hot);
  for (let i = 0; i < 3; i++)
    rect(c, -1, -6 + i * 2, 7 - i, live ? 1.4 : 1, live ? "#8fffe0" : "#b6cead");
  rect(c, -8, 6, 7, 3, "#d58f59");
  circle(c, 6, 8, 2, dark);
  if (stage >= 4) {
    plate(c, -11, -21, 22, 14, metal, dark);
    rect(c, -8, -18, 16, 7, "#17292c");
    rect(c, -6, -16, 4, 2, "#99efc6");
    rect(c, 2, -16, 4, 2, "#99efc6");
    line(c, [
      [
        7,
        -22
      ],
      [
        9,
        -26
      ]
    ], metal, 2);
  }
  c.restore();
}
function surface(canvas) {
  let r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  let w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  let c = canvas.getContext("2d");
  c.setTransform(d, 0, 0, d, 0, 0);
  return [
    c,
    r.width,
    r.height
  ];
}
function signalArt(canvas, t) {
  let [c, w, h] = surface(canvas);
  rect(c, 0, 0, w, h, "#cbd1b7");
  let cx = w * 0.52, cy = h * 0.52;
  for (let x = 6; x < w; x += 8)
    for (let y = 4; y < h; y += 8)
      rect(c, x, y, 1, 1, "#5e705547");
  c.save();
  c.translate(cx, cy);
  for (let r = 24; r < h * 0.72; r += 23) {
    c.strokeStyle = "#4e635c45";
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.stroke();
  }
  for (let i = 0; i < 60; i++) {
    let a = i * TAU / 60, r = h * 0.4;
    line(c, [
      [
        Math.cos(a) * r,
        Math.sin(a) * r
      ],
      [
        Math.cos(a) * (r + (i % 5 ? 2 : 6)),
        Math.sin(a) * (r + (i % 5 ? 2 : 6))
      ]
    ], "#475c53", 1);
  }
  c.restore();
  line(c, [
    [
      10,
      cy
    ],
    [
      w - 10,
      cy
    ]
  ], "#50635255");
  line(c, [
    [
      cx,
      8
    ],
    [
      cx,
      h - 8
    ]
  ], "#50635255");
  let s = h / 80;
  robot(c, cx, cy - 2 + Math.sin(t * 1.6) * 2, s, 0, t, 0.15, -0.22);
  let bx = cx - h * 0.25, by = cy - h * 0.29, bw = h * 0.53, bh = h * 0.58;
  for (let [x, y, dx, dy] of [
      [
        bx,
        by,
        1,
        1
      ],
      [
        bx + bw,
        by,
        -1,
        1
      ],
      [
        bx,
        by + bh,
        1,
        -1
      ],
      [
        bx + bw,
        by + bh,
        -1,
        -1
      ]
    ])
    line(c, [
      [
        x + dx * 8,
        y
      ],
      [
        x,
        y
      ],
      [
        x,
        y + dy * 8
      ]
    ], "#a4472a", 2);
  c.font = 'bold 9px "Kode Mono", monospace';
  c.fillStyle = "#3d5148";
  c.fillText("RX / 01", 12, 17);
  c.fillText("86.40 MHz", 12, h - 10);
  for (let i = 0; i < 21; i++) {
    let amp = 2 + 12 * Math.pow(Math.sin(i * 0.53 + t * 1.9), 8);
    rect(c, w - 63 + i * 2, h - 12 - amp, 1, amp, "#596c59");
  }
}
const floorColors = [
  ["#374b58", "#30434f", "#657e8c"],
  ["#2e514f", "#294644", "#64928a"],
  ["#524339", "#483b34", "#8a7062"],
  ["#433d5b", "#38354e", "#776e96"],
  ["#424c45", "#38433e", "#707e68"]
];

function worldArt(canvas, w, t, v) {
  let [c, W, H] = surface(canvas);
  const backlight = c.createLinearGradient(0, 0, 0, H);
  backlight.addColorStop(0, "#17242a");
  backlight.addColorStop(1, "#090e13");
  rect(c, 0, 0, W, H, backlight);
  const L = levels[w.i], rows = L.map.length, cols = L.map[0].length;
  const sz = Math.max(0, Math.min((W - 16) / cols, (H - 16) / rows));
  if (!sz)
    return;
  const ox = (W - sz * cols) / 2, oy = (H - sz * rows) / 2;
  c.strokeStyle = "#5a747b";
  c.strokeRect(ox - 1, oy - 1, sz * cols + 2, sz * rows + 2);
  c.save();
  c.translate(ox, oy);
  c.scale(sz / 32, sz / 32);
  const [floorLight, floorDark, floorEdge] = floorColors[w.i];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const a = x * 32, b = y * 32, k = tile(w, x, y);
      if (k === "#")
        continue;
      rect(c, a, b, 31, 31, (x + y) % 2 ? floorLight : floorDark);
      line(c, [
        [
          a + 2,
          b + 26
        ],
        [
          a + 2,
          b + 4
        ],
        [
          a + 5,
          b + 2
        ],
        [
          a + 27,
          b + 2
        ]
      ], floorEdge, 0.9);
      line(c, [[a + 5, b + 29],[a + 26, b + 29],[a + 29, b + 26],[a + 29, b + 6]], "#111c258c");
      circle(c, a + 26.5, b + 25, 1, floorEdge);
      if (k === "S")
        line(c, [[a+10,b+11],[a+15,b+16],[a+10,b+21],[a+15,b+16],[a+21,b+16]], "#9ab7c5", 1.1);
      if (y > 0 && tile(w, x, y - 1) === "#")
        rect(c, a, b, 32, 5, "#09151d55");
      if (k === "E" || (!w.done && (k === "X" || k === "P"))) {
        const color = k === "E" ? "#77d7f2" : "#ffcf7c";
        c.save();
        c.translate(a + 16, b + 16);
        let light = c.createRadialGradient(0, 0, 2, 0, 0, 23);
        light.addColorStop(0, color + "99");
        light.addColorStop(1, color + "00");
        rect(c, -23, -23, 46, 46, light);
        c.strokeStyle = color;
        c.lineWidth = 1.6;
        c.strokeRect(-11, -11, 22, 22);
        if (k === "P") {
          line(c, [[-4,-12],[0,-8],[4,-12]], "#fff0bd", 1.3);
          c.rotate(-0.25);
          if (w.i === 3) {
            plate(c, -8, -6, 16, 12, color, "#223839");
            rect(c, -6, -3, 12, 4, "#334344");
          } else {
            plate(c, -4, -8, 8, 13, color, "#314746");
            circle(c, 0, -6, 3, "#465854");
            plate(c, -5, 4, w.i === 0 ? 8 : 12, 5, color, "#334542");
          }
        } else {
          c.font = "bold 19px monospace";
          c.fillStyle = color;
          c.fillText(k === "X" ? "\u2191" : "ϟ", -6, 7);
        }
        c.restore();
      }
      if (k === "D") {
        plate(c, a + 2, b + (w.open ? 1 : 3), 28, w.open ? 4 : 25, "#84694a", "#d3a66c");
        if (!w.open)
          rect(c, a + 15, b + 4, 2, 22, "#423e38");
      }
      if (k === "T") {
        for (let i = 1; i < 6; i++)
          rect(c, a + i * 5, b + 3, 2, 26, w.t % 2 ? "#8e7967" : "#ff925f");
      }
    }
  machinery(c, w, t);
  if (w.box) {
    let [x, y] = w.box;
    plate(c, x * 32 + 3, y * 32 + 3, 25, 25, "#977955", "#b9a27a");
    line(c, [
      [
        x * 32 + 5,
        y * 32 + 5
      ],
      [
        x * 32 + 26,
        y * 32 + 26
      ]
    ], "#514d3f", 3);
  }
  const p = v || w, xx = p.x * 32 + 16, yy = p.y * 32 + 16;
  const effort = p.move || 0;
  const moving = Boolean(p.dx || p.dy);
  const step = moving ? Math.abs(Math.sin(p.stride * TAU)) * effort : 0;
  const lift = step * 2.8 + (p.action === "collect" || p.action === "repair" ? effort * 3 : 0);
  const stage = Math.min(4, w.i + (w.done ? 1 : 0));
  const angle = p.angle ?? w.d * Math.PI / 2;
  if (moving && step > 0.1) {
    c.save();
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = step * (0.55 - i * 0.12);
      circle(c, xx - p.dx * (13 + i * 4) + p.dy * (i - 1) * 3,
        yy - p.dy * (13 + i * 4) + p.dx * (i - 1) * 3, 1.8 - i * 0.4, "#a5e5ec");
    }
    c.restore();
  }
  circle(c, xx, yy, 14, "#07171def");
  c.beginPath();
  c.arc(xx, yy, 13.6, 0, TAU);
  c.strokeStyle = "#85efd4";
  c.lineWidth = 1.25;
  c.stroke();
  const pivot = stage === 4 ? 1 : -3;
  robot(c, xx - Math.sin(angle) * pivot, yy - lift + Math.cos(angle) * pivot,
    0.69 + step * 0.025, stage, moving ? p.stride * 1.6 : t, effort, angle + Math.PI / 2, true);
  c.save();
  c.translate(xx, yy);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(19, 0);
  c.lineTo(11, -4.8);
  c.lineTo(11, 4.8);
  c.closePath();
  c.lineWidth = 1.5;
  c.strokeStyle = "#0a1a1e";
  c.stroke();
  c.fillStyle = "#b3ffec";
  c.fill();
  c.restore();
  if (p.pulse) {
    c.strokeStyle = L.color;
    c.globalAlpha = 1 - p.pulse;
    c.beginPath();
    c.arc(xx, yy, 4 + 32 * p.pulse, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
  }
  c.restore();
}
const LOADING_STROKES = 5;
function loadingArt(canvas, progress, reducedMotion) {
  const c = canvas.getContext("2d");
  const cycle = progress * LOADING_STROKES;
  const stroke = Math.floor(cycle);
  const phase = cycle - stroke;
  const power = Math.min(1, phase / 0.65);
  const release = Math.max(0, (phase - 0.65) / 0.35);
  const ease = v => v * v * (3 - 2 * v);
  const swing = reducedMotion ? 0.8 : 1.65;
  const gearAngle = (stroke + ease(power)) * Math.PI / 3;
  const handleAngle = -swing / 2 + (ease(power) - ease(release)) * swing;
  c.clearRect(0, 0, 160, 120);
  c.fillStyle = "#657b6155";
  for (let y = 4; y < 120; y += 8)
    for (let x = 4; x < 160; x += 8)
      c.fillRect(x, y, 1, 1);

  c.save();
  c.translate(80, 60);
  c.save();
  c.rotate(gearAngle);
  c.fillStyle = "#283e35";
  for (let tooth = 0; tooth < 12; tooth++) {
    c.fillRect(-5, -35, 10, 12);
    c.rotate(Math.PI / 6);
  }
  c.beginPath();
  c.arc(0, 0, 29, 0, 2 * Math.PI);
  c.fill();
  c.strokeStyle = "#7b9574";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 22, 0, 2 * Math.PI);
  c.stroke();
  c.fillStyle = "#8a9e7c";
  c.fillRect(-3, -29, 6, 10);
  c.fillStyle = "#172c27";
  for (let spoke = 0; spoke < 3; spoke++) {
    c.fillRect(-3, 12, 6, 6);
    c.rotate(2 * Math.PI / 3);
  }
  c.fillStyle = "#a9b79a";
  c.fillRect(-9, -9, 18, 18);
  c.fillStyle = "#dbe3c5";
  c.fillRect(-6, -6, 12, 12);
  c.restore();

  // The open jaw grips the hub while the handle turns it.
  c.rotate(handleAngle);
  if (!reducedMotion)
    c.translate(Math.sin(release * Math.PI) * 5, 0);
  c.fillStyle = "#b06537";
  c.fillRect(9, -5, 47, 11);
  c.fillStyle = "#e7ad76";
  c.fillRect(14, -4, 39, 5);
  c.fillStyle = "#e6a16c";
  c.beginPath();
  c.moveTo(16, 7);
  for (const [x, y] of [[8, 15], [-3, 15], [-12, 8], [1, 8], [6, 3],
    [6, -3], [1, -8], [-12, -8], [-3, -15], [8, -15], [16, -7]])
    c.lineTo(x, y);
  c.closePath();
  c.fill();
  c.restore();
}

