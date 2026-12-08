"use strict";

function wallRail(c, cap) {
  rect(c, 0, 0, 32, 32, "#172936");
  rect(c, 0, 3, 32, 2, "#527080");
  rect(c, 0, 27, 32, 3, "#0a1721");
  rect(c, 0, 8, 32, 5, "#273e50");
  rect(c, 0, 8, 32, 1, "#7091a0");
  rect(c, 0, 18, 32, 5, "#514342");
  rect(c, 0, 18, 32, 1, "#996e58");
  rect(c, 5, 6, 2, 19, "#6d8184");
  if (cap) {
    plate(c, 18, 5, 10, 22, "#445663", "#738793");
    rect(c, 21, 9, 4, 2, "#7ee1d2");
    for (let y = 15; y < 23; y += 3)
      rect(c, 20, y, 6, 1, "#223744");
  }
}

function wallFan(c, angle) {
  plate(c, 2, 2, 28, 27, "#223d50", "#4d7b93");
  circle(c, 16, 15, 11, "#0c1b27");
  circle(c, 16, 15, 9.6, "#38586a");
  c.save();
  c.translate(16, 15);
  c.rotate(angle);
  for (let i = 0; i < 5; i++) {
    c.rotate(TAU / 5);
    c.beginPath();
    c.moveTo(-1, 1);
    c.quadraticCurveTo(3, -6, 8, -4);
    c.quadraticCurveTo(8, 1, 1, 3);
    c.fillStyle = "#80afc3";
    c.fill();
  }
  c.restore();
  circle(c, 16, 15, 3, "#182a35");
  circle(c, 16, 15, 1.4, "#83d9df");
}

function wallConsole(c, t) {
  plate(c, 2, 3, 28, 26, "#3e3051", "#746082");
  rect(c, 5, 6, 22, 12, "#1d192c");
  const sweep = 6 + (t * 8) % 19;
  rect(c, sweep, 7, 1, 10, "#a995ce50");
  line(c, [[6,13],[11,13],[14,9],[17,15],[20,11],[24,11]], "#d2b8f5", 1.2);
  circle(c, 8, 22, 1.6, "#ddb5ff");
  circle(c, 13, 22, 1.6, "#a775b6");
  rect(c, 19, 21, 6, 2, "#88769b");
}

function wallConduit(c, t) {
  plate(c, 2, 1, 28, 30, "#322a29", "#755242");
  const colors = ["#ad6546", "#e2a05f", "#976658"];
  colors.forEach((color, i) => {
    const x = 7 + i * 7;
    const points = [[x,3],[x,11],[x+3,16],[x+3,28]];
    line(c, points, "#181c22", 4);
    line(c, points, color, 2);
    const pulse = (t * 14 + i * 7) % 26 + 3;
    circle(c, x + Math.max(0, Math.min(3, (pulse - 11) * 0.6)), pulse, 0.9, "#ffe2aa");
  });
  rect(c, 4, 6, 24, 2, "#836951");
  rect(c, 4, 25, 24, 2, "#836951");
}

function machinery(c, w, t) {
  const rows = levels[w.i].map, accent = levels[w.i].color;
  for (let y = 0; y < rows.length; y++)
    for (let x = 0; x < rows[y].length; x++) {
      if (rows[y][x] !== "#")
        continue;
      const seed = x * 31 + y * 13 + w.i * 7;
      c.save();
      c.translate(x * 32, y * 32);
      rect(c, 0, 0, 31, 31, "#19232d");
      if (y === 0 || y === rows.length - 1)
        wallRail(c, seed % 4 === 0);
      else if (seed % 4 === 0)
        wallFan(c, t * (0.65 + w.i * 0.15) + seed);
      else if (seed % 4 === 1)
        wallConsole(c, t);
      else if (seed % 4 === 2)
        wallConduit(c, t);
      else {
        plate(c, 2, 2, 28, 27, "#2a3542", "#4f6273");
        for (let i = 0; i < 5; i++)
          line(c, [[7+i*4,21],[5+i*4,25]], "#647486", 1.5);
        rect(c, 7, 6, 5, 2, "#94a6b7");
      }
      if (y < rows.length - 1 && rows[y + 1][x] !== "#" && seed % 3 !== 0)
        rect(c, 7, 29, 18, 1, accent + "a0");
      c.restore();
    }
}
