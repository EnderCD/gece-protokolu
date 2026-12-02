"use strict";
// Sektör donanımı duvar hücrelerine sabitlenir. Koridorlardaki ışıklar geçişleri vurgular.
function machinery(c, w, t) {
  const rows = levels[w.i].map, accent = levels[w.i].color;
  for (let y = 0; y < rows.length; y++)
    for (let x = 0; x < 9; x++) {
      if (rows[y][x] !== "#")
        continue;
      let a = x * 32, b = y * 32, seed = x * 31 + y * 13 + w.i * 7;
      c.save();
      c.translate(a, b);
      if (y === 0 || y === rows.length - 1) {
        rect(c, 0, 0, 32, 32, "#182328");
        rect(c, 0, 4, 32, 2, "#344044");
        rect(c, 0, 27, 32, 3, "#0e171a");
        for (let n = 0; n < 2; n++) {
          let py = 9 + n * 9;
          rect(c, 0, py, 32, 6, "#0d1719");
          rect(c, 0, py, 32, 4, n ? "#4b5149" : "#475b5d");
          rect(c, 0, py, 32, 1, n ? "#727768" : "#718486");
          rect(c, 4 + n * 14, py - 1, 3, 7, "#273539");
          rect(c, 4 + n * 14, py - 1, 1, 7, "#77827a");
        }
        if (seed % 4 === 0) {
          plate(c, 17, 4, 12, 22, "#55615a", "#313e3e");
          for (let j = 0; j < 3; j++)
            rect(c, 19, 8 + j * 5, 8, 2, "#2c3936");
          rect(c, 24, 7, 2, 2, accent);
        }
      } else if (seed % 4 === 0) {
        plate(c, 1, 1, 30, 29, "#273335", "#53625e");
        circle(c, 16, 15, 12, "#0e191e");
        circle(c, 16, 15, 10, "#414e4d");
        c.save();
        c.translate(16, 15);
        c.rotate(t * (0.55 + w.i * 0.15) + seed);
        for (let j = 0; j < 6; j++) {
          c.rotate(TAU / 6);
          c.beginPath();
          c.moveTo(1, -2);
          c.lineTo(9, -4);
          c.lineTo(9, 1);
          c.lineTo(2, 4);
          c.fillStyle = "#84908a";
          c.fill();
        }
        c.restore();
        circle(c, 16, 15, 3, "#303e3f");
        for (let j = 0; j < 3; j++)
          line(c, [
            [
              5,
              9 + j * 6
            ],
            [
              27,
              9 + j * 6
            ]
          ], "#23313699", 1);
      } else if (seed % 4 === 1) {
        plate(c, 2, 2, 28, 26, "#4a5753", "#313c3a");
        rect(c, 5, 5, 21, 11, "#1b2b2e");
        line(c, [
          [
            6,
            12
          ],
          [
            10,
            12
          ],
          [
            12,
            8
          ],
          [
            15,
            14
          ],
          [
            17,
            10
          ],
          [
            24,
            10
          ]
        ], accent, 1);
        for (let j = 0; j < 3; j++) {
          circle(c, 7 + j * 6, 21, 2, j === 1 ? "#c58f65" : "#293b3b");
        }
        rect(c, 24, 18, 2, 6, "#889085");
      } else if (seed % 4 === 2) {
        for (let j = 0; j < 3; j++) {
          let xx = 5 + j * 7;
          line(c, [
            [
              xx,
              0
            ],
            [
              xx,
              11
            ],
            [
              xx + 4,
              15
            ],
            [
              xx + 4,
              32
            ]
          ], "#121d20", 4);
          line(c, [
            [
              xx,
              0
            ],
            [
              xx,
              11
            ],
            [
              xx + 4,
              15
            ],
            [
              xx + 4,
              32
            ]
          ], j === 2 ? "#87704e" : "#5d706c", 1.7);
        }
        rect(c, 2, 5, 25, 3, "#3a4846");
      }
      if (y > 0 && y < rows.length - 1 && rows[y + 1]?.[x] !== "#" && seed % 3 !== 0) {
        rect(c, 6, 28, 20, 3, "#657671");
        rect(c, 8, 29, 16, 1, accent);
        let g = c.createRadialGradient(16, 32, 1, 16, 32, 27);
        g.addColorStop(0, accent + "38");
        g.addColorStop(1, accent + "00");
        rect(c, -10, 30, 52, 27, g);
      }
      c.restore();
    }
  // Yön işaretleri hareket edilebilir başlangıç karosunun üzerine boyanır.
  let sy = rows.findIndex(r => r.includes("S")), sx = rows[sy].indexOf("S");
  for (let i = 0; i < 2; i++)
    line(c, [
      [
        sx * 32 + 20 + i * 4,
        sy * 32 + 11
      ],
      [
        sx * 32 + 24 + i * 4,
        sy * 32 + 16
      ],
      [
        sx * 32 + 20 + i * 4,
        sy * 32 + 21
      ]
    ], "#d6d7af88", 1.6);
  for (let i = 0; i < 10; i++) {
    let xx = (i * 43 + t * (2 + i % 2)) % 288, yy = (i * 23 + Math.sin(t * 0.6 + i) * 3) % (rows.length * 32);
    circle(c, xx, yy, 0.65, accent + "55");
  }
}
