"use strict";
const $ = id => document.getElementById(id), clone = o => JSON.parse(JSON.stringify(o)), uid = () => crypto.randomUUID();
let program = [], undoStack = [], redoStack = [], category = "Hareket", pick = null, drag = null, sizing = 1;
const cats = {
  "Hareket": [
    "x",
    "y",
    "right",
    "left",
    "wait"
  ],
  "İşlem": [
    "collect",
    "scan",
    "push",
    "pull",
    "power",
    "open",
    "repair"
  ],
  "Akış": controls,
  "Sensör": Object.keys(sensors),
  "Sayı": [
    -1,
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8,
    9
  ]
};
function kind(k) {
  return typeof k === "number" ? "number" : Object.hasOwn(sensors, k) ? "sensor" : controls.includes(k) ? "control" : "action";
}
function label(k) {
  return actions[k] || sensors[k] || String(k);
}
function socketType(k) {
  if (isAxis(k) || k === "for")
    return "number";
  if (k === "if" || k === "else if")
    return "sensor";
  return null;
}
function btn(txt, cls = "", fn) {
  let e = document.createElement("button");
  e.textContent = txt;
  e.className = cls;
  if (fn)
    e.onclick = fn;
  return e;
}
function walk(fn, seq = program) {
  for (const n of seq) {
    fn(n, seq);
    if (n.body)
      walk(fn, n.body);
  }
}
function findNode(id) {
  let hit;
  walk((n, s) => {
    if (n.id === id)
      hit = {
        n,
        s
      };
  });
  return hit;
}
function group(id) {
  return id ? findNode(id)?.n.body : program;
}
function mark() {
  undoStack.push(clone(program));
  if (undoStack.length > 40)
    undoStack.shift();
  redoStack = [];
}
function undo(reverse = false) {
  let from = reverse ? redoStack : undoStack, to = reverse ? undoStack : redoStack;
  if (!from.length || active)
    return;
  to.push(clone(program));
  program = from.pop();
  changed();
}
function changed() {
  pick = null;
  editor();
  save();
  tutorial();
}
function feedback(msg) {
  $("feedback").textContent = msg;
}
function unlocked(k) {
  if (lesson !== null)
    return lessons[lesson].keys.includes(k);
  if (world.i === 0 && [
      "push",
      "pull",
      "power",
      "open",
      "repair"
    ].includes(k))
    return false;
  if (k === "repair" && world.i < 4)
    return false;
  return true;
}
function editor() {
  let tabs = $("tabs"), pal = $("palette");
  tabs.replaceChildren();
  pal.replaceChildren();
  let choices = Object.keys(cats).filter(c => lesson !== null ? cats[c].some(unlocked) : world.i > 0 || stats.runs > 0 || ![
    "Akış",
    "Sensör"
  ].includes(c));
  if (!choices.includes(category))
    category = choices[0];
  for (const c of choices)
    tabs.append(btn(c, c === category ? "active" : "", () => {
      category = c;
      editor();
    }));
  for (const k of cats[category].filter(unlocked)) {
    let b = btn(label(k), "chip " + kind(k));
    b.dataset.key = JSON.stringify(k);
    b.setAttribute("aria-label", label(k) + " bloğunu seç");
    pal.append(b);
  }
  let root = $("tree");
  root.replaceChildren();
  root.style.zoom = sizing;
  drawGroup(root, program, "");
  let count = 0;
  walk(() => count++);
  $("blockCount").textContent = count + " blok";
  $("undo").disabled = !undoStack.length || active;
  $("redo").disabled = !redoStack.length || active;
  highlight();
}
function drawGroup(el, seq, parent) {
  for (let i = 0; i <= seq.length; i++) {
    let s = btn(i === seq.length ? "\uFF0B Buraya yerleştir" : "", "");
    s.className = "slot" + (i === seq.length ? " end" : "");
    s.dataset.parent = parent;
    s.dataset.index = i;
    s.setAttribute("aria-label", "Komut yuvası " + (i + 1));
    el.append(s);
    if (i === seq.length)
      break;
    let n = seq[i], box = document.createElement("div"), head = document.createElement("div");
    box.className = "node " + kind(n.k);
    box.id = "n-" + n.id;
    head.className = "blockHead";
    const type = socketType(n.k);
    const prefix = n.k === "for" ? "for (let i = 0; i <" : type === "sensor" ? n.k + " (" : label(n.k);
    let b = btn(prefix, "nodeLabel");
    b.dataset.move = n.id;
    head.append(b);
    if (type) {
      const name = isAxis(n.k) ? "-1 / 1" : type === "number" ? "Sayı" : "Koşul";
      const sock = btn(n.arg == null ? name : label(n.arg), "socket " + type);
      sock.setAttribute("aria-label", label(n.k) + " · " + name + (n.arg == null ? "" : ": " + label(n.arg)));
      sock.dataset.socket = type;
      sock.dataset.id = n.id;
      head.append(sock);
      const tail = document.createElement("span");
      tail.className = "blockSuffix";
      tail.textContent = n.k === "for" ? "; i++) {" : type === "sensor" ? ") {" : ";";
      head.append(tail);
    } else if (n.k === "else") {
      b.textContent = "else {";
    }
    let dup = btn("\u29C9", "mini", () => {
      if (active)
        return;
      let cp = clone(n);
      cp.id = uid();
      if (cp.body)
        walk(ch => ch.id = uid(), cp.body);
      if (n.k === "else") {
        feedback("Bir if zincirinde tek else olabilir.");
        return;
      }
      mark();
      seq.splice(i + 1, 0, cp);
      changed();
    });
    dup.title = "Bloğu çoğalt";
    let del = btn("\xD7", "mini", () => {
      if (active)
        return;
      mark();
      seq.splice(i, 1);
      if (n.k === "if")
        while ([
            "else",
            "else if"
          ].includes(seq[i]?.k))
          seq.splice(i, 1);
      changed();
    });
    del.title = "Bloğu kaldır";
    head.append(dup, del);
    box.append(head);
    if (n.body) {
      let nest = document.createElement("div");
      nest.className = "nest";
      drawGroup(nest, n.body, n.id);
      box.append(nest);
      const brace = document.createElement("span");
      brace.className = "blockSuffix blockBrace";
      brace.textContent = "}";
      box.append(brace);
    }
    el.append(box);
  }
}
function chains(seq) {
  return seq.every((n, i) => (![
    "else",
    "else if"
  ].includes(n.k) || [
    "if",
    "else if"
  ].includes(seq[i - 1]?.k)) && (!n.body || chains(n.body)));
}
function planDrop(p, el) {
  if (!p || !el)
    return false;
  let type = kind(p.k);
  if (el.dataset.socket) {
    if (type !== el.dataset.socket || p.id)
      return false;
    const k = findNode(el.dataset.id)?.n.k;
    if (type === "number")
      return isAxis(k) ? isStep(p.k) : p.k >= 1;
    return true;
  }
  if (!el.classList.contains("slot") || [
      "sensor",
      "number"
    ].includes(type))
    return false;
  let dst = group(el.dataset.parent);
  if (!dst)
    return false;
  let j = Number(el.dataset.index), src = p.id && findNode(p.id);
  if (src && document.getElementById("n-" + p.id)?.contains(el))
    return false;
  let node = src ? src.n : { k: p.k };
  let at = src?.s.indexOf(node);
  if (src) {
    src.s.splice(at, 1);
    if (src.s === dst && at < j)
      j--;
  }
  dst.splice(j, 0, node);
  let ok = chains(program);
  dst.splice(j, 1);
  if (src)
    src.s.splice(at, 0, node);
  return ok;
}
function highlight() {
  document.querySelectorAll(".valid,.over,.selected").forEach(x => x.classList.remove("valid", "over", "selected"));
  if (!pick)
    return;
  document.querySelectorAll(".slot,.socket").forEach(e => {
    if (planDrop(pick, e))
      e.classList.add("valid");
  });
  let b = pick.id ? document.querySelector("#n-" + pick.id + " .nodeLabel") : Array.from($("palette").children).find(b => JSON.parse(b.dataset.key) === pick.k);
  b?.classList.add("selected");
}
function place(el) {
  if (active || !planDrop(pick, el)) {
    feedback("Bu blok burada bağlanamaz. İşaretli bir yuva seç.");
    tone("fail");
    return;
  }
  mark();
  if (el.dataset.socket)
    findNode(el.dataset.id).n.arg = pick.k;
  else {
    let dst = group(el.dataset.parent), j = +el.dataset.index;
    let n;
    if (pick.id) {
      let src = findNode(pick.id);
      n = src.n;
      let i = src.s.indexOf(n);
      src.s.splice(i, 1);
      if (src.s === dst && i < j)
        j--;
    } else {
      n = {
        k: pick.k,
        id: uid()
      };
      if (controls.includes(n.k))
        n.body = [];
      if (socketType(n.k))
        n.arg = null;
    }
    dst.splice(j, 0, n);
  }
  tone("snap");
  feedback("Blok bağlandı.");
  changed();
}
function source(e) {
  let b = e.closest("[data-key],[data-move]");
  if (!b)
    return null;
  return b.dataset.move ? {
    k: findNode(b.dataset.move).n.k,
    id: b.dataset.move
  } : { k: JSON.parse(b.dataset.key) };
}
function target(e) {
  return e?.closest(".slot,.socket");
}
document.addEventListener("pointerdown", e => {
  let p = source(e.target);
  if (active || !p || e.button !== 0)
    return;
  drag = {
    p,
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId
  };
});
document.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id)
    return;
  if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) {
    drag.ghost = btn(label(drag.p.k), "chip dragGhost");
    document.body.append(drag.ghost);
    pick = drag.p;
    highlight();
    tone("drag");
  }
  if (!drag.ghost)
    return;
  drag.ghost.style.left = e.clientX + 8 + "px";
  drag.ghost.style.top = e.clientY + 8 + "px";
  let dest = target(document.elementFromPoint(e.clientX, e.clientY));
  document.querySelector(".over")?.classList.remove("over");
  if (planDrop(pick, dest))
    dest.classList.add("over");
  let r = $("workspace").getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
    if (e.clientY < r.top + 25)
      $("workspace").scrollTop -= 10;
    if (e.clientY > r.bottom - 25)
      $("workspace").scrollTop += 10;
  }
  if (e.pointerType === "touch") {
    const lcd = $("screen");
    const edges = lcd.getBoundingClientRect();
    if (e.clientY > edges.bottom - 38)
      lcd.scrollBy(0, 12);
    if (e.clientY < edges.top + 38)
      lcd.scrollBy(0, -12);
  }
});
let suppress = 0;
document.addEventListener("pointerup", e => {
  if (!drag || drag.id !== e.pointerId)
    return;
  if (drag.ghost) {
    drag.ghost.remove();
    place(target(document.elementFromPoint(e.clientX, e.clientY)));
    pick = null;
    highlight();
    suppress = performance.now() + 250;
  }
  drag = null;
});
document.addEventListener("pointercancel", () => {
  drag?.ghost?.remove();
  drag = null;
  pick = null;
  highlight();
});
document.addEventListener("click", e => {
  if (active || performance.now() < suppress)
    return;
  let p = source(e.target);
  if (p) {
    pick = p;
    highlight();
    feedback("İşaretli bir yuvaya dokun veya bloğu sürükle.");
    return;
  }
  let dst = target(e.target);
  if (!dst)
    return;
  if (pick)
    place(dst);
  else {
    category = dst.dataset.socket === "number" ? "Sayı" : dst.dataset.socket === "sensor" ? "Sensör" : "Hareket";
    editor();
    feedback("Önce bir blok seç, ardından yuvaya dokun.");
  }
});
$("undo").onclick = () => undo();
$("redo").onclick = () => undo(true);
$("clear").onclick = () => {
  if (active || !program.length)
    return;
  mark();
  program = [];
  changed();
};
$("zoom").onclick = () => {
  sizing = sizing === 1 ? 1.2 : sizing === 1.2 ? 0.8 : 1;
  $("zoom").textContent = Math.round(sizing * 100) + "%";
  editor();
};
