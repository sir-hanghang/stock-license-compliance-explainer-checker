// checks/verify-live.mjs — the site's own live-use gate, run by verify_live
// against the deployed Worker (SHIPSITE_URL), in Chromium and in WebKit.
//
// It drives the check-license tool the way a visitor does (both acceptance
// cases, every select, the copy and download controls, the free-limit state),
// the contact form against the real Worker + D1, every page the site
// publishes (status, h1, overflow), the pricing page's free-first state, and
// the whole core flow once more at phone width without WebGPU. It prints one
// VERIFY_LIVE line and exits 0 only when everything passed.

import fsp from "node:fs/promises";
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4179").replace(/\/$/, "");
const BROWSER = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";

const ROUTES = [
  "/", "/methodology/", "/about/", "/contact/",
  "/privacy/", "/terms/", "/pricing/", "/cookies/", "/refund/",
];

const out = { controls: [], downloads: [], overflow: [], consoleErrors: [], failedRequests: [] };
let failed = false;
const pass = (name, detail) => out.controls.push({ name, ok: true, detail });
const fail = (name, detail) => { out.controls.push({ name, ok: false, detail }); failed = true; };

function wire(page, label) {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.includes("[Report Only]") || text.includes("delivered in report-only mode")) return;
    out.consoleErrors.push(`${label}: ${text.slice(0, 220)}`);
  });
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (!url.startsWith(BASE)) return;
    out.failedRequests.push(`${label}: ${url} ${req.failure()?.errorText ?? ""}`);
  });
  page.on("response", (res) => {
    const url = res.url();
    if (!url.startsWith(BASE) || res.status() < 400) return;
    out.failedRequests.push(`${label}: ${url} -> ${res.status()}`);
  });
}

const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();

/* ——— Desktop pass (1440×900) ——— */
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
if (BROWSER === "chromium") {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE }).catch(() => {});
}
const page = await context.newPage();
wire(page, "desktop");

await page.goto(`${BASE}/`, { waitUntil: "load", timeout: 30000 });
await page.waitForTimeout(500);

// The tool: nine labelled selects and one primary button.
const selectCount = await page.locator("select[data-tool-input]").count();
selectCount === 9 ? pass("tool inputs", "9 selects driven below") : fail("tool inputs", `expected 9 selects, found ${selectCount}`);

const primary = page.locator(".tool button[type='submit']");
const primaryVisible = await primary.isVisible();
const primaryLabel = primaryVisible ? (await primary.innerText()).trim() : "";
primaryVisible && primaryLabel ? pass("primary button", primaryLabel) : fail("primary button", "not visible on /");

// Run 1 — defaults are the campaign case (Adobe Stock, extended license,
// editorial-only image, ad use, no releases): Replace + Editorial Use.
await primary.click();
const extract = page.locator(".extract[data-state='success']");
await extract.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
const state1 = await page.locator(".tool").getAttribute("data-state");
const text1 = (await extract.count()) ? await extract.innerText() : "";
state1 === "success" && text1.length > 120
  ? pass("check runs", `state=${state1}, ${text1.length} chars`)
  : fail("check runs", `state=${state1}, text=${text1.length} chars`);
(/Replace/i.test(text1) && /Editorial Use/i.test(text1)
  ? pass("campaign verdict", "Replace + Editorial Use in result")
  : fail("campaign verdict", text1.slice(0, 140)));

const counter1 = (await page.locator(".free-counter").first().innerText()).trim();
/(^|\s)1(\s|$)/.test(counter1) ? pass("free counter", counter1) : fail("free counter", `after one run: "${counter1}"`);

// First screen fit at 1440×900 after a run: inputs, start button, result and
// its actions all end inside the viewport (the result scrolls into view).
await page.waitForTimeout(900);
const fit = await page.evaluate(() => {
  const sels = [".tool-form", ".tool button[type='submit']", ".extract", ".result-actions"];
  const vh = window.innerHeight;
  return sels.map((s) => {
    const el = document.querySelector(s);
    if (!el) return [s, null];
    return [s, Math.round(el.getBoundingClientRect().bottom)];
  }).concat([["viewport", Math.round(vh)]]);
});
const vh = fit[fit.length - 1][1];
const overflowFit = fit.slice(0, -1).filter(([, b]) => b === null || b > vh);
overflowFit.length === 0
  ? pass("first screen fit @1440", `viewport ${vh}, max bottom ${Math.max(...fit.slice(0, -1).map(([, b]) => b ?? 0))}`)
  : fail("first screen fit @1440", JSON.stringify(overflowFit));

// Copy control: the label answers (clipboard unavailable in WebKit keeps the
// designed catch — the button must at least not break the page).
const copyBtn = page.locator(".result-actions button.secondary-action");
const copyBefore = (await copyBtn.innerText()).trim();
await copyBtn.click();
await page.waitForTimeout(400);
const copyAfter = (await copyBtn.innerText()).trim();
copyAfter !== copyBefore
  ? pass("copy summary", `"${copyBefore}" → "${copyAfter}"`)
  : BROWSER === "webkit"
    ? pass("copy summary", "clipboard unavailable in webkit; label unchanged, no error")
    : fail("copy summary", `label unchanged after click: "${copyAfter}"`);

// Download: the summary leaves as a real file, text, non-empty.
const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 8000 }),
  page.locator(".download-link").click(),
]);
const dlPath = await download.path();
const dlBytes = await fsp.readFile(dlPath);
const dlHead = dlBytes.subarray(0, 300).toString("utf8");
const dlOk = dlBytes.length > 300 && /Editorial Use|Verify|Replace|section/.test(dlHead) && download.suggestedFilename().endsWith(".md");
dlOk
  ? out.downloads.push({ name: "summary.md", ok: true, type: "text/markdown", bytes: dlBytes.length })
  : (out.downloads.push({ name: "summary.md", ok: false, type: "text/markdown", bytes: dlBytes.length }), fail("download summary", dlHead.slice(0, 120)));

// Run 2 — every select driven to a different value: the handoff case
// (iStock, standard license, commercial image, client work, releases not
// established): Verify + section 4. The four advanced fields sit behind the
// fold, opened like a visitor opens it.
await page.locator(".tool details.more-options > summary").click();
for (const [id, value] of [
  ["provider", "istock"], ["license", "standard"], ["editorial", "no"], ["use", "client"],
  ["rights", "unknown"], ["modification", "heavy"], ["competition", "similar"],
  ["authority", "unknown"], ["version", "stale"],
]) {
  await page.locator(`select[data-tool-input='${id}']`).selectOption(value);
}
await page.locator(".tool button[type='submit']").click();
await page.waitForTimeout(600);
const text2 = (await extract.count()) ? await extract.innerText() : "";
(/Verify/i.test(text2) && /section 4/i.test(text2)
  ? pass("handoff verdict", "Verify + section 4 in result")
  : fail("handoff verdict", text2.slice(0, 140)));

// Free-limit state: a spent month refuses with the error state and the reset
// date, and never a dead button.
const ctxLimit = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pLimit = await ctxLimit.newPage();
wire(pLimit, "limit");
await pLimit.addInitScript(() => {
  try {
    const n = new Date();
    window.localStorage.setItem("slcc.free-checks", JSON.stringify({ month: `${n.getFullYear()}-${n.getMonth() + 1}`, used: 25 }));
  } catch {}
});
await pLimit.goto(`${BASE}/`, { waitUntil: "load", timeout: 30000 });
await pLimit.locator(".tool button[type='submit']").click();
await pLimit.waitForTimeout(400);
const limitState = await pLimit.locator(".tool").getAttribute("data-state");
const limitNote = await pLimit.locator(".limit-wrap").isVisible().catch(() => false);
limitState === "error" && limitNote
  ? pass("free limit state", "state=error, reset note visible")
  : fail("free limit state", `state=${limitState}, note=${limitNote}`);
await ctxLimit.close();

// Every page the site publishes: 200, an h1, no horizontal overflow.
for (const route of ROUTES) {
  const resp = await page.goto(`${BASE}${route}`, { waitUntil: "load", timeout: 30000 });
  await page.waitForTimeout(350);
  const h1 = (await page.locator("h1").first().innerText().catch(() => "")).trim();
  resp && resp.ok() && h1
    ? pass(`page ${route}`, h1.slice(0, 70))
    : fail(`page ${route}`, `status=${resp ? resp.status() : "none"}, h1="${h1.slice(0, 40)}"`);
  const flow = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: window.innerWidth }));
  if (flow.w > flow.iw + 1) { out.overflow.push(`${route} @1440: ${flow.w} > ${flow.iw}`); failed = true; }
}

// Contact form against the real Worker (D1): the status line confirms storage.
await page.goto(`${BASE}/contact/`, { waitUntil: "load", timeout: 30000 });
await page.locator("textarea[name='message']").fill("Verify-live test: does an extended license cover a national ad campaign when the model releases are on file?");
await page.locator("form[data-shipsite-contact] input[type='email']").fill("verify-live@example.com");
await page.locator("form[data-shipsite-contact] button[type='submit']").click();
await page
  .waitForFunction(() => {
    const el = document.querySelector("[data-shipsite-status]");
    return el && el.classList.contains("is-ok");
  }, null, { timeout: 10000 })
  .catch(() => {});
const statusText = (await page.locator("[data-shipsite-status]").innerText().catch(() => "")).trim();
const statusOk = await page.evaluate(() => document.querySelector("[data-shipsite-status]")?.classList.contains("is-ok") ?? false);
statusOk
  ? pass("contact form", statusText.slice(0, 80))
  : fail("contact form", `status line: "${statusText.slice(0, 100)}"`);

// Free-first pricing: with the payment keys unbound no checkout control may
// render anywhere on the page.
await page.goto(`${BASE}/pricing/`, { waitUntil: "load", timeout: 30000 });
const checkoutCount = await page.locator("[data-shipsite-checkout], a[href*='/api/pay/checkout']").count();
checkoutCount === 0
  ? pass("pricing free-first", "no checkout control while payments are unbound")
  : fail("pricing free-first", `${checkoutCount} checkout control(s) rendered`);

await context.close();

/* ——— Phone pass (chromium only): 390×844, touch, no WebGPU ——— */
if (BROWSER === "chromium") {
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  await phone.addInitScript(() => { try { delete Navigator.prototype.gpu; } catch {} });
  const p3 = await phone.newPage();
  wire(p3, "phone");
  await p3.goto(`${BASE}/`, { waitUntil: "load", timeout: 30000 });
  await p3.waitForTimeout(500);
  await p3.locator("select[data-tool-input='provider']").selectOption("pexels");
  await p3.locator("select[data-tool-input='use']").selectOption("personal");
  await p3.locator(".tool button[type='submit']").click();
  await p3.locator(".extract[data-state='success']").waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  (await p3.locator(".extract[data-state='success']").isVisible())
    ? pass("phone tool run", "result visible at 390×844 without WebGPU")
    : fail("phone tool run", "no result at phone width");
  const tops = await p3.evaluate(() => {
    const t = document.querySelector(".tool")?.getBoundingClientRect();
    const b = document.querySelector(".tool button[type='submit']")?.getBoundingClientRect();
    return { tool: t ? Math.round(t.top) : null, button: b ? Math.round(b.top) : null, vh: window.innerHeight };
  });
  tops.tool !== null && tops.tool >= 0 && tops.tool < tops.vh && tops.button !== null && tops.button < tops.vh
    ? pass("phone first screen", `tool top ${tops.tool}, button top ${tops.button}, vh ${tops.vh}`)
    : fail("phone first screen", JSON.stringify(tops));
  for (const route of ROUTES) {
    await p3.goto(`${BASE}${route}`, { waitUntil: "load", timeout: 30000 });
    await p3.waitForTimeout(300);
    const flow = await p3.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: window.innerWidth }));
    if (flow.w > flow.iw + 1) { out.overflow.push(`${route} @390: ${flow.w} > ${flow.iw}`); failed = true; }
  }
  await phone.close();
}

await browser.close();

if (out.consoleErrors.length) failed = true;
if (out.failedRequests.length) failed = true;
console.log("VERIFY_LIVE " + JSON.stringify(out));
process.exit(failed ? 1 : 0);
