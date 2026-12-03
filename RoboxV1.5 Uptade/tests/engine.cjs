const assert = require("node:assert/strict");
const {fresh, act, sense, execute, validate} = require("../engine.js");
const node = (k, arg, body) => ({
  k,
  arg,
  body
});
function run(seq, w) {
  validate(seq);
  let trace = [];
  for (let ev of execute(seq, w)) {
    if (ev.action) {
      trace.push(ev.action);
      act(w, ev.action);
    }
  }
  return trace;
}
for (let seq of [
    [node("if", null, [node("go")])],
    [node("for", 0, [node("go")])],
    [node("if", "ahead", [])],
    [node("else", null, [node("go")])],
    [
      node("go"),
      node("else if", "wall", [node("go")])
    ]
  ])
  assert.throws(() => validate(seq));
let w = fresh(0), branch = [
    node("if", "part", [node("collect")]),
    node("else if", "ahead", [node("go")]),
    node("else", null, [node("left")])
  ];
assert.deepEqual(run([node("for", 2, [node("for", 2, branch)])], w), [
  "go",
  "go",
  "go",
  "collect"
]);
assert(w.done);
w = fresh(0);
w.d = 3;
assert.deepEqual(run(branch, w), ["left"]);
assert.throws(() => act(w, "go"));
assert.equal(w.x, 1);
assert.equal(w.y, 2);
w = fresh(1);
assert.throws(() => act(w, "open"));
assert.throws(() => act(w, "power"));
act(w, "go");
act(w, "go");
act(w, "power");
act(w, "go");
assert(!sense(w, "ahead"));
act(w, "open");
assert(sense(w, "ahead"));
w = fresh(2);
act(w, "go");
act(w, "push");
act(w, "pull");
assert.deepEqual(w.box, [
  3,
  1
]);
w = fresh(0);
assert.throws(() => act(w, "push"));
console.log("PASS nested loops, all three branches, input validation, gates, walls, arm interactions");
