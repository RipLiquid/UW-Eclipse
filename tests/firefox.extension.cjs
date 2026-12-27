"use strict";

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const { firefox } = require("playwright-core");
const manifest = require("../manifest.json");

const driverPath = process.env.GECKODRIVER || "geckodriver";
const origin = "https://learn.uwaterloo.ca";
const addonId = "uw-eclipse@ripliquid.github.io";
const archive = path.resolve(__dirname, "../dist", `UW-Eclipse-${manifest.version}-firefox.zip`);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const shell = `<!doctype html><html><head><title>LEARN fixture</title></head><body>
  <a href="#topic">Topic link</a><d2l-card></d2l-card>
  <script>document.querySelector("d2l-card").attachShadow({mode:"open"}).innerHTML = '<div class="d2l-card-container" style="background:white">Card</div>';</script>
  <iframe id="material" class="d2l-iframe-fit-user-content" src="/content/enforced/123/notes.html"></iframe>
</body></html>`;
const material = '<!doctype html><html><body style="background:white;color:black">Course material</body></html>';

async function availablePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function until(check, message) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await check()) return;
    await pause(100);
  }
  assert.fail(message);
}

(async () => {
  const port = await availablePort();
  const driver = spawn(driverPath, ["--port", String(port), "--allow-system-access"], { windowsHide: true, stdio: "ignore" });
  let session, socket, driverError;
  driver.on("error", error => { driverError = error; });
  async function request(method, route, body) {
    const response = await fetch(`http://127.0.0.1:${port}${route}`, {
      method, headers: { "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const { value } = await response.json();
    if (!response.ok) throw new Error(JSON.stringify(value));
    return value;
  }
  try {
    await until(async () => {
      if (driverError) throw driverError;
      try { return (await request("GET", "/status")).ready; } catch { return false; }
    }, "GeckoDriver did not start");
    const started = await request("POST", "/session", { capabilities: { alwaysMatch: {
      browserName: "firefox", webSocketUrl: true,
      "moz:firefoxOptions": { binary: firefox.executablePath(), args: ["-headless"] }
    } } });
    session = started.sessionId;
    const post = (route, body) => request("POST", `/session/${session}${route}`, body);
    await post("/timeouts", { pageLoad: 15000, script: 10000 });
    const execute = (script, args = []) => post("/execute/sync", { script, args });
    const handles = () => request("GET", `/session/${session}/window/handles`);

    assert.equal(await post("/moz/addon/install", { path: archive, temporary: true }), addonId);
    const before = await handles();
    // WebDriver normally cannot navigate to extension pages. Open the popup
    // through Firefox's own tab manager in this isolated test profile.
    await post("/moz/context", { context: "chrome" });
    await execute(`const uuid = JSON.parse(Services.prefs.getCharPref("extensions.webextensions.uuids"))[arguments[0]];
      const win = Services.wm.getMostRecentWindow("navigator:browser");
      win.gBrowser.selectedTab = win.gBrowser.addTab("moz-extension://" + uuid + "/popup.html", {
        triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()
      });`, [addonId]);
    await post("/moz/context", { context: "content" });
    const popup = (await handles()).find(handle => !before.includes(handle));
    await post("/window", { handle: popup });
    await until(() => execute('return Boolean(document.querySelector("input[name=mode]:checked"))'), "Popup did not initialize");
    assert.equal(await execute("return browser.runtime.getManifest().version"), manifest.version);
    assert.equal(await execute('return document.querySelector("input[name=mode]:checked").value'), "github");

    // Intercept all fixture requests before they reach the network. No live
    // LEARN account, login, or student information is involved in this test.
    socket = new WebSocket(started.capabilities.webSocketUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    let nextId = 0;
    const pending = new Map();
    let interceptError;
    function bidi(method, params) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    }
    socket.addEventListener("message", event => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const promise = pending.get(message.id);
        pending.delete(message.id);
        if (message.type === "success") promise.resolve(message.result);
        else promise.reject(new Error(JSON.stringify(message)));
      } else if (message.method === "network.beforeRequestSent" && message.params.isBlocked) {
        const { request: { request, url } } = message.params;
        bidi("network.provideResponse", {
          request, statusCode: 200,
          headers: [{ name: "Content-Type", value: { type: "string", value: "text/html" } }],
          body: { type: "string", value: url.includes("/content/enforced/") ? material : shell }
        }).catch(error => { interceptError = error; });
      }
    });
    await bidi("session.subscribe", { events: ["network.beforeRequestSent"] });
    await bidi("network.addIntercept", { phases: ["beforeRequestSent"], urlPatterns: [{ type: "pattern", protocol: "https", hostname: "learn.uwaterloo.ca" }] });
    const { handle: tab } = await post("/window/new", { type: "tab" });
    await post("/window", { handle: tab });
    await post("/url", { url: origin + "/d2l/home" });
    if (interceptError) throw interceptError;
    await until(() => execute('return document.documentElement.getAttribute("data-uw-learn-theme") === "github"'), "Firefox content script did not apply the default theme");
    await until(() => execute('return getComputedStyle(document.querySelector("d2l-card").shadowRoot.firstElementChild).backgroundColor === "rgb(22, 27, 34)"'), "Firefox shadow card did not become dark");

    await post("/window", { handle: popup });
    await execute('document.querySelector("#customization").open = true; document.querySelector(\'[data-accent="#b392f0"]\').click()');
    await until(() => execute('return document.querySelector("#accent-hex").value === "#b392f0"'), "Accent did not persist");
    await execute('document.querySelector(\'input[name=materials][value=reader]\').click()');
    await until(() => execute('return document.querySelector(\'input[name=materials][value=reader]\').checked'), "Reading preference did not update");
    await post("/window", { handle: tab });
    await until(() => execute('return document.querySelector("#material").contentDocument.documentElement.hasAttribute("data-uw-learn-reader")'), "Embedded HTML reading mode did not activate");
    assert.equal(await execute('return getComputedStyle(document.documentElement).getPropertyValue("--uw-link").trim()'), "#b392f0");
    await post("/url", { url: origin + "/d2l/lms/quizzing/user/quiz_attempt.d2l" });
    assert.equal(await execute('return document.documentElement.getAttribute("data-uw-learn-theme")'), null);
    assert.equal(await execute('return document.querySelector("#material").contentDocument.documentElement.hasAttribute("data-uw-learn-reader")'), false);
    console.log(`Firefox ${started.capabilities.browserVersion}: temporary installation, popup, shadow styles, accent, reading mode and protected route passed`);
  } finally {
    if (socket) socket.close();
    if (session) await request("DELETE", `/session/${session}`).catch(() => {});
    driver.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
