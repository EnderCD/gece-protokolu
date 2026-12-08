// Run with node tests/browser.cjs. Set CHROME_PATH on other platforms.
const {spawn} = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http"), assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "robox-test-"));
const server = http.createServer((req, res) => {
  let name = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  if (!/^(?:assets\/)?[\w-]+\.[\w]+$/.test(name) || !fs.existsSync(path.join(root, name))) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Content-Type", {
    js: "text/javascript",
    css: "text/css",
    html: "text/html; charset=utf-8",
    webmanifest: "application/manifest+json",
    png: "image/png",
    ttf: "font/ttf"
  }[name.split(".").pop()] || "application/octet-stream");
  fs.createReadStream(path.join(root, name)).pipe(res);
});
let next = 0, buf = "", session, chrome, errors = [], pending = new Map();
function rpc(method, params = {}, tab = true) {
  let id = ++next;
  return new Promise((resolve, reject) => {
    pending.set(id, {
      resolve,
      reject
    });
    chrome.stdio[3].write(JSON.stringify({
      id,
      method,
      params,
      ...tab && session ? { sessionId: session } : {}
    }) + "\0");
  });
}
const pause = ms => new Promise(r => setTimeout(r, ms));
async function js(expression) {
  let v = await rpc("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (v.exceptionDetails)
    throw Error(v.exceptionDetails.exception?.description || v.exceptionDetails.text);
  return v.result.value;
}
async function until(expr, ms = 9000) {
  let end = Date.now() + ms;
  while (Date.now() < end) {
    if (await js(expr))
      return;
    await pause(60);
  }
  throw Error("Timeout " + expr + " " + await js("document.title"));
}
async function screenshot(name) {
  let {data} = await rpc("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(process.env.ROBOX_SCREEN_DIR || tmp, name + ".png"), Buffer.from(data, "base64"));
}
async function test() {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  let url = "http://127.0.0.1:" + server.address().port + "/";
  chrome = spawn(process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-breakpad",
    "--remote-debugging-pipe",
    "--user-data-dir=" + path.join(tmp, "profile")
  ], {
    stdio: [
      "ignore",
      "ignore",
      "ignore",
      "pipe",
      "pipe"
    ],
    windowsHide: true
  });
  chrome.stdio[4].on("data", b => {
    buf += b.toString();
    let i;
    while ((i = buf.indexOf("\0")) >= 0) {
      let m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      if (m.method === "Runtime.exceptionThrown")
        errors.push(m.params.exceptionDetails.exception?.description);
      if (pending.has(m.id)) {
        let p = pending.get(m.id);
        pending.delete(m.id);
        m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);
      }
    }
  });
  const {browserContextId} = await rpc("Target.createBrowserContext", {}, false);
  const {targetId} = await rpc("Target.createTarget", { url: "about:blank", browserContextId }, false);
  session = (await rpc("Target.attachToTarget", {
    targetId,
    flatten: true
  }, false)).sessionId;
  await rpc("Runtime.enable");
  await rpc("Page.enable");
  await rpc("Page.navigate", { url });
  try {
    await until("typeof world!=='undefined'", 3500);
  } catch {
    console.log("HTTP unavailable; testing local-file gameplay");
    url = require("node:url").pathToFileURL(path.join(root, "index.html")).href;
    await rpc("Page.navigate", { url });
    await until("typeof world!=='undefined'");
  }
  await rpc("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 820,
    deviceScaleFactor: 1,
    mobile: false
  });
  async function point(selector) {
    return js("(()=>{let e=document.querySelector(" + JSON.stringify(selector) + ");e.scrollIntoView({block:'nearest'});let r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  }
  await until("document.fonts.load('700 16px \"Kode Mono\"', 'Türkçe').then(faces => faces.some(face => face.status === 'loaded'))");
  await screenshot("home");
  assert.equal(await js("Boolean(musicSource)"), false);
  const start = await point("#start");
  for (const type of ["mousePressed", "mouseReleased"])
    await rpc("Input.dispatchMouseEvent", { type, ...start, button: "left", clickCount: 1 });
  await until("shown==='game' && audio.state==='running' && musicSource.loop");
  await js("window.musicProbe = audio.createAnalyser(); musicGain.connect(musicProbe)");
  const peak = "Math.max(...new Float32Array(musicProbe.fftSize).map((_, i, samples) => { if (!i) musicProbe.getFloatTimeDomainData(samples); return Math.abs(samples[i]) }))";
  await until(peak + " > 0.01");
  await js("document.querySelector('#game').hidden || document.querySelector('header .settings').click()");
  await js("let musicSlider = document.querySelectorAll('#dialogBody input')[1]; musicSlider.value = 0; musicSlider.dispatchEvent(new Event('input'))");
  await until(peak + " < 0.002");
  await js("musicSlider.value = 22; musicSlider.dispatchEvent(new Event('input')); $('closeDialog').click(); $('menu').click()");
  await until("shown==='home' && !sceneChanging && !musicSource");
  await js("$('resume').click()");
  await until("shown==='game' && musicSource?.loop");
  console.log("PASS Kode Mono loaded, audible soundtrack signal, mute, menu stop and resume");
  await js("$('speed').click()");
  async function drag(touch) {
    let a = await point("#palette button"), b = await point("#tree>.end");
    if (touch) {
      await rpc("Emulation.setTouchEmulationEnabled", { enabled: true });
      for (const [type, p] of [
          [
            "touchStart",
            a
          ],
          [
            "touchMove",
            b
          ],
          [
            "touchEnd",
            null
          ]
        ])
        await rpc("Input.dispatchTouchEvent", {
          type,
          touchPoints: p ? [p] : []
        });
      await rpc("Emulation.setTouchEmulationEnabled", { enabled: false });
    } else {
      for (let [type, p] of [
          [
            "mousePressed",
            a
          ],
          [
            "mouseMoved",
            b
          ],
          [
            "mouseReleased",
            b
          ]
        ])
        await rpc("Input.dispatchMouseEvent", {
          type,
          ...p,
          button: "left",
          buttons: type === "mouseReleased" ? 0 : 1,
          clickCount: 1
        });
    }
    await pause(300);
  }
  await drag(false);
  assert.equal(await js("program.length"), 1);
  await drag(true);
  assert.equal(await js("program.length"), 2);
  await js(`(() => {
    [...$("tabs").children].find(b => b.textContent === "Sayı").click();
    const select = value => [...$("palette").children].find(b => JSON.parse(b.dataset.key) === value).click();
    const sockets = () => [...$("tree").querySelectorAll(".socket")];
    select(2);
    sockets()[0].click();
    select(1);
    sockets()[0].click();
    select(1);
    sockets()[1].click();
  })()`);
  assert.deepEqual(await js("program.map(n => [n.k, n.arg])"), [["x", 1], ["x", 1]]);
  await js("$('undo').click();$('redo').click();$('step').click()");
  await until("active&&!busy");
  assert.equal(await js("world.x"), 2);
  await js("$('stop').click()");
  assert.equal(await js("active"), false);
  await rpc("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true
  });
  await screenshot("mobile");
  assert.equal(await js("document.documentElement.scrollWidth<=innerWidth"), true);
  await rpc("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 820,
    deviceScaleFactor: 1,
    mobile: false
  });
  await screenshot("desktop");
  await js("$('lesson').click()");
  assert.equal(await js("lesson"), 0);
  async function buildLesson(k, parent = "", arg = false) {
    await js(`(()=>{let k=${ JSON.stringify(k) },name=Object.keys(cats).find(n=>cats[n].includes(k));[...$('tabs').children].find(b=>b.textContent===name).click();[...$('palette').children].find(b=>JSON.parse(b.dataset.key)===k).click();let node=null;walk(n=>{if(n.k===${ JSON.stringify(parent) })node=n});let dest=node?$('n-'+node.id).querySelector(${ JSON.stringify(arg ? ":scope>.blockHead>.socket" : ":scope>.nest>.end") }):$('tree').lastElementChild;dest.click()})()`);
  }
  const moveX = [["x"], [1, "x", true]];
  const exercises = [
    moveX,
    [...moveX, ...moveX],
    [["if"], ["eastFree", "if", true], ["x", "if"], [1, "x", true]],
    [
      ["if"], ["northFree", "if", true], ["y", "if"], [-1, "y", true],
      ["else if"], ["southFree", "else if", true], ["y", "else if"], [1, "y", true],
      ["else"], ["left", "else"]
    ],
    [["for"], [3, "for", true], ["x", "for"], [1, "x", true]]
  ];
  for (const [i, items] of exercises.entries()) {
    assert.equal(await js("lesson"), i);
    for (let args of items)
      await buildLesson(...args);
    await js("$('run').click()");
    await until("$('modal').open");
    await js("$('dialogBody').querySelector('button').click()");
  }
  assert.equal(await js("lesson"), null);
  assert.equal(await js("world.x"), 2);
  console.log("PASS five interactive lessons, conditional and numeric sockets, main mission restoration");
  let prog = async keys => {
    await js("$('clear').click()");
    const directions = [["x", 1], ["y", 1], ["x", -1], ["y", -1]];
    let heading = await js("world.d");
    for (const key of keys) {
      if (key === "go") {
        const [axis, step] = directions[heading];
        await buildLesson(axis);
        await buildLesson(step, axis, true);
      } else {
        await buildLesson(key);
      }
      if (key === "right") heading = (heading + 1) % 4;
      if (key === "left") heading = (heading + 3) % 4;
    }
  };
  await prog([
    "go",
    "go",
    "collect"
  ]);
  await js("$('run').click()");
  await until("$('modal').open");
  for (let [i, seq] of [
      [
        1,
        [
          "go",
          "go",
          "power",
          "go",
          "open",
          "go",
          "go",
          "go",
          "collect"
        ]
      ],
      [
        2,
        [
          "go",
          "push",
          "push",
          "right",
          "go",
          "go",
          "left",
          "go",
          "go",
          "collect"
        ]
      ],
      [
        3,
        [
          "go",
          "go",
          "right",
          "go",
          "go",
          "left",
          "go",
          "go",
          "left",
          "go",
          "go",
          "right",
          "go",
          "go",
          "collect"
        ]
      ],
      [
        4,
        [
          "go",
          "go",
          "go",
          "power",
          "go",
          "go",
          "go",
          "repair"
        ]
      ]
    ]) {
    await js("$('dialogBody').querySelector('button').click()");
    assert.equal(await js("world.i"), i);
    await prog(seq);
    await js("$('run').click()");
    await until("$('modal').open", 13000);
  }
  await until("$('dialogBody').textContent.includes('%100')");
  assert.equal(await js("read(SAVE).ending"), true);
  console.log("PASS mouse + touch drag, undo/redo, step/stop, five maps and ending, responsive width");
  await rpc("Page.reload");
  await until("document.getElementById('resume')&&!document.getElementById('resume').hidden");
  await js("$('resume').click()");
  await until("typeof ending!=='undefined'&&ending&&$('modal').open");
  console.log("PASS saved ending reload");
  if (url.startsWith("http")) {
    await until("!!navigator.serviceWorker.controller");
    await rpc("Network.enable");
    await rpc("Network.emulateNetworkConditions", {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0
    });
    await rpc("Page.reload");
    await until("typeof world!=='undefined'");
    assert.equal(await js("!!read(SAVE).ending"), true);
    assert.equal(await js("document.fonts.load('700 16px \"Kode Mono\"').then(faces => faces.some(face => face.status === 'loaded'))"), true);
    assert.equal(await js("typeof renderSoundtrack"), "function");
    console.log("PASS offline reload");
  }
  assert.deepEqual(errors, []);
  console.log("Screens:", tmp);
}
test().catch(e => {
  console.error(e);
  process.exitCode = 1;
}).finally(() => {
  chrome?.kill();
  server.close();
});
