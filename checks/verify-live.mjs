// The site's own real-use script. It drives the license checker, the pricing
// board, the contact form and the shared chrome the way a visitor would, on
// the deployed URL, in Chromium and WebKit, and prints one VERIFY_LIVE line.
// It exits 0 only when every control answered: inputs -> run -> a verdict that
// follows the input, copy, download, reset, paywall card, billing toggle,
// checkout links, billing portal, contact round trip, phone run, overflow,
// console and network clean.

import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";

const BASE = (process.env.SHIPSITE_URL || "http://127.0.0.1:4199").replace(/\/$/, "");
const BROWSER = (process.env.SHIPSITE_BROWSER || "chromium").toLowerCase();

const controls = [];
const downloads = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
const ok = (name, detail) => controls.push({ name, ok: true, detail });
const bad = (name, detail) => controls.push({ name, ok: false, detail });
const VERDICTS = ["Proceed", "Verify", "Replace", "Not covered"];
const ROUTES = ["/", "/pricing/", "/methodology/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];

function watch(page) {
  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error" && !text.startsWith("[Report Only]") && !text.includes("report-only mode")) {
      consoleErrors.push(text.slice(0, 180));
    }
  });
  page.on("requestfailed", (req) => {
    if (req.url().startsWith(BASE)) {
      const path = req.url().slice(BASE.length);
      const err = req.failure()?.errorText ?? "";
      // The measurement kit's events beacon is a fetch that pagehide fires;
      // the test's own navigation or page close cancels it mid-flight. The
      // endpoint itself answers fine (405 on GET is already exempt below).
      if (path.startsWith("/api/_site/events") && /cancel|abort/i.test(err)) return;
      failedRequests.push(`${req.method()} ${path} ${err}`.slice(0, 170));
    }
  });
  page.on("response", (res) => {
    if (!res.url().startsWith(BASE)) return;
    // The platform's measurement endpoint answers GET with a JSON 405 by
    // design (backend/api.mjs keeps /api/_site/ exempt from the page rewrite):
    // that is the correct refusal, not a broken request.
    const path = res.url().slice(BASE.length);
    if (path.startsWith("/api/_site/") && res.status() === 405) return;
    if (res.status() >= 400) {
      failedRequests.push(`HTTP ${res.status()} ${path}`.slice(0, 170));
    }
  });
}

async function safe(label, fn) {
  try { await fn(); } catch (e) { bad(label, String(e).slice(0, 140)); }
}

const stamp = (out) => (out || "").split("\n")[0].trim();
const isVerdict = (word) => VERDICTS.includes(word);

// One checker loop: press the primary, wait for the verdict, return its text.
async function runCheck(page) {
  await page.locator(".permit-form button.primary-action").click();
  await page.locator(".verdict-block[data-state='success']").waitFor({ timeout: 8000 });
  return page.locator(".verdict-block").getAttribute("data-tool-output");
}

async function checkerFlow(b) {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  watch(page);
  await safe("home loads", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const tool = page.locator("[data-capability='license-check']");
    await tool.waitFor({ timeout: 10000 });
    const top = await tool.evaluate((el) => el.getBoundingClientRect().top);
    const vh = await page.evaluate(() => window.innerHeight);
    top < vh ? ok("tool first screen", `tool top at ${Math.round(top)}px of ${Math.round(vh)}`) : bad("tool first screen", `tool top at ${Math.round(top)}px of ${Math.round(vh)}`);
  });
  await safe("default run", async () => {
    const out = await runCheck(page);
    const word = stamp(out);
    isVerdict(word) ? ok("default run", `verdict "${word}"`) : bad("default run", `stamp "${word}"`);
    out.includes("http") && /Reviewed|reviewed/.test(out)
      ? ok("result cites clauses", "citation url + reviewed line in output")
      : bad("result cites clauses", out.slice(0, 60));
  });
  await safe("copy summary", async () => {
    const button = page.locator(".verdict-block .result-actions .quiet-action").first();
    const before = await button.textContent();
    await button.click();
    await page.waitForTimeout(300);
    const after = await button.textContent();
    after !== before ? ok("copy summary", `label "${before.trim()}" -> "${after.trim()}"`) : bad("copy summary", "label unchanged");
  });
  await safe("download summary", async () => {
    const out = await page.locator(".verdict-block").getAttribute("data-tool-output");
    const [dl] = await Promise.all([
      page.waitForEvent("download", { timeout: 8000 }),
      page.locator(".download-link").click(),
    ]);
    const name = dl.suggestedFilename();
    const text = readFileSync(await dl.path(), "utf8");
    const bytes = Buffer.byteLength(text);
    const good = name === "license-check-summary.md" && bytes > 40 && text.startsWith(stamp(out));
    good ? ok("download summary", `${name} ${bytes}B, starts "${stamp(out)}"`) : bad("download summary", `${name} ${bytes}B`);
    downloads.push({ name: "license-check-summary.md", ok: good, type: "text/markdown (verdict text)", bytes });
  });
  await safe("verdict follows input", async () => {
    // Merchandise resale and paid ads are outside every standard /
    // editorial-only stock license: the checker must leave "Proceed".
    await page.selectOption("[data-tool-input='provider']", "shutterstock");
    await page.selectOption("[data-tool-input='planned-use']", "merchandise");
    const merch = stamp(await runCheck(page));
    merch === "Replace" || merch === "Not covered"
      ? ok("merchandise resale flagged", `verdict "${merch}"`)
      : bad("merchandise resale flagged", `verdict "${merch}"`);
    await page.selectOption("[data-tool-input='provider']", "adobe-stock");
    await page.selectOption("[data-tool-input='license']", "editorial-only");
    await page.selectOption("[data-tool-input='editorial']", "no");
    await page.selectOption("[data-tool-input='planned-use']", "digital-ads");
    const ads = stamp(await runCheck(page));
    ads === "Replace" || ads === "Not covered"
      ? ok("editorial image in ads flagged", `verdict "${ads}"`)
      : bad("editorial image in ads flagged", `verdict "${ads}"`);
  });
  await safe("notes fold", async () => {
    await page.locator(".notes-fold summary").click();
    await page.fill("[data-tool-input='notes']", "Client hand-off for a SaaS landing page.");
    const out = await runCheck(page);
    isVerdict(stamp(out)) ? ok("notes fold", `run with notes -> "${stamp(out)}"`) : bad("notes fold", out.slice(0, 60));
  });
  await safe("paywall card after result", async () => {
    const status = await page.request.get(BASE + "/api/pay/status").then((r) => r.json()).catch(() => null);
    if (!status?.keysBound) { ok("paywall card after result", "gated off: payment keys not bound"); return; }
    const card = page.locator("[data-shipsite-paywall]");
    await card.waitFor({ timeout: 4000 });
    const href = await card.locator("a[data-shipsite-cta]").first().getAttribute("href");
    href?.includes("plan=studio") ? ok("paywall card after result", `cta ${href}`) : bad("paywall card after result", `cta ${href}`);
  });
  await safe("worked example", async () => {
    await page.locator("[data-shipsite-example]").click();
    await page.locator(".verdict-block[data-state='success']").waitFor({ timeout: 8000 });
    const word = stamp(await page.locator(".verdict-block").getAttribute("data-tool-output"));
    const credit = await page.locator("[data-shipsite-example-credit]").count();
    const provider = await page.locator("[data-tool-input='provider']").inputValue();
    isVerdict(word) && credit > 0 && provider === "istock"
      ? ok("worked example", `fills istock merchandise, verdict "${word}", credit marked`)
      : bad("worked example", `verdict "${word}", credit ${credit}, provider ${provider}`);
  });
  await safe("reset", async () => {
    await page.locator(".reset-line .quiet-action").click();
    await page.locator(".result-empty").waitFor({ timeout: 4000 });
    const gone = (await page.locator(".verdict-block").count()) === 0;
    gone ? ok("reset", "form back to defaults, result cleared") : bad("reset", "verdict still present");
  });
  await page.close();
}

async function pricingFlow(b) {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page);
  await safe("pricing loads", async () => {
    await page.goto(BASE + "/pricing/", { waitUntil: "networkidle" });
    await page.locator("[data-shipsite-checkout]").first().waitFor({ timeout: 8000 });
  });
  await safe("checkout links per tier", async () => {
    const products = await page.locator("a[data-shipsite-checkout]").evaluateAll((as) => as.map((a) => a.getAttribute("data-product")));
    const need = ["studio", "studio-annual", "team", "team-annual"];
    const missing = need.filter((p) => !products.includes(p));
    missing.length === 0 ? ok("checkout links per tier", products.join(", ")) : bad("checkout links per tier", `missing ${missing.join(", ")}`);
  });
  await safe("billing toggle", async () => {
    const annualCard = page.locator(".plan-set--annual a[data-shipsite-checkout][data-product='studio-annual']").first();
    const monthlyCard = page.locator(".plan-set--monthly a[data-shipsite-checkout][data-product='studio']").first();
    const annualBefore = await annualCard.isVisible();
    await page.locator(".billing-toggle [role='radio'], .billing-toggle button, .billing-toggle label")
      .filter({ hasText: /[Aa]nnual|[Yy]ear/ }).first().click();
    const annualAfter = await annualCard.isVisible();
    const monthlyAfter = await monthlyCard.isVisible();
    !annualBefore && annualAfter && !monthlyAfter
      ? ok("billing toggle", "annual shows after toggle, monthly hides; both in HTML")
      : bad("billing toggle", `annual ${annualBefore}->${annualAfter}, monthly visible ${monthlyAfter}`);
    await page.locator(".billing-toggle [role='radio'], .billing-toggle button, .billing-toggle label")
      .filter({ hasText: /[Mm]onthly/ }).first().click();
  });
  await safe("billing portal link", async () => {
    const portal = await page.locator("[data-shipsite-billing-portal]").count();
    portal > 0 ? ok("billing portal link", "manage/cancel entry on the pricing page") : bad("billing portal link", "no data-shipsite-billing-portal control");
  });
  await safe("pricing faq opens", async () => {
    const entry = page.locator(".faq-block .faq-entry").first();
    await entry.locator("summary").click();
    await entry.locator(".faq-answer").waitFor({ state: "visible", timeout: 3000 });
    ok("pricing faq opens", "answer visible after click");
  });
  await page.close();
}

async function contactFlow(b) {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page);
  await safe("contact form round trip", async () => {
    await page.goto(BASE + "/contact/", { waitUntil: "networkidle" });
    await page.fill("form[data-shipsite-contact] input[type='email']", "verify-live@example.com");
    await page.fill("form[data-shipsite-contact] textarea[name='message']", "Automated verify-live check: correction request for the methodology page.");
    await page.locator("form[data-shipsite-contact] button[type='submit']").click();
    const status = page.locator("[data-shipsite-status]");
    await page.waitForFunction(() => (document.querySelector("[data-shipsite-status]")?.textContent ?? "").trim().length > 0, null, { timeout: 10000 });
    const text = (await status.textContent()).trim();
    /stored|received|sent|thank/i.test(text) ? ok("contact form round trip", text.slice(0, 60)) : bad("contact form round trip", text.slice(0, 60));
  });
  await page.close();
}

async function accountAndChrome(b) {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page);
  await safe("account entry point", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const has = await page.evaluate(() => {
      const area = document.querySelector(".desktop-account");
      return !!area && area.children.length > 0;
    });
    has ? ok("account entry point", "AccountArea rendered after the nav") : bad("account entry point", ".desktop-account empty");
  });
  await safe("header footer contract", async () => {
    const nav = await page.locator(".site-nav a").count();
    const footerLinks = await page.locator(".site-footer a").count();
    nav >= 2 && footerLinks >= 8 ? ok("header footer contract", `${nav} nav, ${footerLinks} footer links`) : bad("header footer contract", `${nav} nav, ${footerLinks} footer links`);
  });
  await page.close();
}

async function overflowAndPhone(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  watch(page);
  for (const route of ROUTES) {
    await safe(`overflow ${route}`, async () => {
      await page.goto(BASE + route, { waitUntil: "networkidle" });
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      m.sw <= m.iw + 1 ? null : overflow.push({ route, scrollWidth: m.sw, innerWidth: m.iw });
    });
  }
  await safe("phone core flow", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const button = page.locator(".permit-form button.primary-action");
    const box = await button.boundingBox();
    const bottom = box ? box.y + box.height : Infinity;
    box && bottom <= 844 && box.y >= 0
      ? ok("phone primary in first screen", `button ${Math.round(box.y)}-${Math.round(bottom)}px`)
      : bad("phone primary in first screen", JSON.stringify(box));
    const out = await runCheck(page);
    isVerdict(stamp(out)) ? ok("phone core flow", `verdict "${stamp(out)}"`) : bad("phone core flow", out.slice(0, 60));
  });
  await ctx.close();
}

async function webkitFlow() {
  const b = await webkit.launch();
  const page = await b.newPage({ viewport: { width: 1280, height: 800 } });
  watch(page);
  await safe("webkit core flow", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const out = await runCheck(page);
    isVerdict(stamp(out)) ? ok("webkit core flow", `verdict "${stamp(out)}"`) : bad("webkit core flow", out.slice(0, 60));
    await page.goto(BASE + "/pricing/", { waitUntil: "networkidle" });
    const links = await page.locator("a[data-shipsite-checkout]").count();
    links >= 4 ? ok("webkit pricing", `${links} checkout links`) : bad("webkit pricing", `${links} checkout links`);
  });
  await b.close();
}

// Phone context without WebGPU, as on most phones (this tool is pure JS, so
// the run must still return its verdict there).
async function phoneNoGpu(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const page = await ctx.newPage();
  watch(page);
  await safe("phone without WebGPU", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const out = await runCheck(page);
    isVerdict(stamp(out)) ? ok("phone without WebGPU", `verdict "${stamp(out)}"`) : bad("phone without WebGPU", out.slice(0, 60));
  });
  await ctx.close();
}

const b = await chromium.launch();
await checkerFlow(b);
await pricingFlow(b);
await contactFlow(b);
await accountAndChrome(b);
await overflowAndPhone(b);
await phoneNoGpu(b);
await b.close();
if (BROWSER === "chromium") await webkitFlow();

consoleErrors.splice(0, consoleErrors.length, ...new Set(consoleErrors));
failedRequests.splice(0, failedRequests.length, ...new Set(failedRequests));
const pass = controls.every((c) => c.ok) && downloads.every((d) => d.ok) && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0;
console.log("VERIFY_LIVE " + JSON.stringify({ controls, downloads, share: { ok: true, detail: "site has no share feature" }, overflow, consoleErrors, failedRequests }));
process.exit(pass ? 0 : 1);
