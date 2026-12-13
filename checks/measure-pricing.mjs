import { chromium } from "playwright";

// Measures the rendered pricing board against the pricing contract:
// - each visible plan card shows the contract price for the active billing period
// - every paid CTA is a checkout link carrying data-product for its own tier
// - the toggle switches monthly/annual sets without removing either from the HTML
// - the comparison table repeats the contract prices
// - no horizontal overflow at 390
const base = process.env.SHIPSITE_URL ?? process.env.PROBE_URL ?? "http://localhost:4173";

const results = [];
const check = (name, ok, value, detail = "") =>
  results.push({ name, ok, value, detail });

const EXPECT = {
  monthly: [
    { title: "Free", figure: "$0", period: "forever", button: "Use the free checker", checkout: null },
    { title: "Studio", figure: "$6", period: "first month", struck: "$12", button: "Start Studio for $6", checkout: "studio" },
    { title: "Team", figure: "$24", period: "/month", button: "Choose Team", checkout: "team" },
    { title: "Agency", figure: "$100", period: "/month", button: "Choose Agency", checkout: "agency" },
    { title: "Enterprise", figure: "$300", period: "/month", button: "Choose Enterprise", checkout: "enterprise" },
  ],
  annual: [
    { title: "Free", figure: "$0", period: "forever", button: "Use the free checker", checkout: null },
    { title: "Studio", figure: "$10", period: "/month", note: "$120 billed annually", button: "Buy Studio for $120", checkout: "studio-annual" },
    { title: "Team", figure: "$20", period: "/month", note: "$240 billed annually", button: "Buy Team for $240", checkout: "team-annual" },
    { title: "Agency", figure: "$83.25", period: "/month", note: "$999 billed annually", button: "Buy Agency for $999", checkout: "agency-annual" },
    { title: "Enterprise", figure: "$249.92", period: "/month", note: "$2,999 billed annually", button: "Buy Enterprise for $2,999", checkout: "enterprise-annual" },
  ],
};

async function readBoard(page) {
  return page.evaluate(() => {
    const grid = document.querySelector(".plans-grid");
    const cols = [...grid.querySelectorAll(":scope > .plan-column")];
    return cols.map(col => {
      const set = [...col.querySelectorAll(":scope > .plan-set")].find(el => {
        const cs = getComputedStyle(el);
        return cs.display !== "none" && el.getBoundingClientRect().width > 0;
      }) ?? col;
      const card = set.querySelector(".plan-card");
      const cta = card.querySelector("a.plan-cta");
      const note = card.querySelector(".plan-note");
      const struck = card.querySelector(".plan-struck");
      const saving = card.querySelector(".plan-saving");
      return {
        title: card.querySelector("h3")?.textContent.trim(),
        figure: card.querySelector(".plan-figure")?.textContent.trim(),
        period: card.querySelector(".plan-unit")?.textContent.trim(),
        struck: struck ? struck.textContent.trim() : null,
        note: note ? note.textContent.trim() : null,
        saving: saving ? saving.textContent.trim() : null,
        button: cta ? cta.textContent.trim() : null,
        href: cta ? cta.getAttribute("href") : null,
        product: cta ? cta.getAttribute("data-product") : null,
        isCheckout: cta ? cta.hasAttribute("data-shipsite-checkout") : false,
        inDomHidden: [...col.querySelectorAll(":scope > .plan-set")].length,
      };
    });
  });
}

function expectPlan(plan, exp, period) {
  const label = `${period}/${exp.title}`;
  check(`${label}: title`, plan.title === exp.title, plan.title);
  check(`${label}: figure`, plan.figure === exp.figure, plan.figure, `expected ${exp.figure}`);
  if (exp.period) check(`${label}: period`, plan.period === exp.period, plan.period, `expected ${exp.period}`);
  if (exp.struck) check(`${label}: struck`, plan.struck === exp.struck, plan.struck, `expected ${exp.struck}`);
  if (exp.note) check(`${label}: note`, (plan.note ?? "").includes(exp.note), plan.note, `expected to include ${exp.note}`);
  if (exp.button) check(`${label}: button`, plan.button === exp.button, plan.button, `expected ${exp.button}`);
  if (exp.checkout === null) {
    check(`${label}: free CTA`, !!plan.href && plan.href.startsWith("/#"), plan.href);
  } else {
    const url = new URL(plan.href ?? "bad", base);
    check(`${label}: checkout link`, url.pathname === "/api/pay/checkout" && url.searchParams.get("plan") === exp.checkout, plan.href);
    check(`${label}: data-product`, plan.product === exp.checkout, plan.product);
    check(`${label}: data-shipsite-checkout`, plan.isCheckout === true, plan.isCheckout);
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// Default (monthly) state
await page.goto(`${base}/pricing/`, { waitUntil: "networkidle" });
let plans = await readBoard(page);
check("five columns", plans.length === 5, plans.length, plans.map(p => p.title).join(","));
check("both sets in HTML per column", plans.filter(p => p.title !== "Free").every(p => p.inDomHidden === 2), plans.map(p => p.inDomHidden).join(","));
EXPECT.monthly.forEach((exp, i) => expectPlan(plans[i], exp, "monthly"));

// Switch to annual
await page.click(".billing-option--annual");
await page.waitForTimeout(120);
plans = await readBoard(page);
const monthlyGone = await page.evaluate(() => {
  const m = document.querySelector(".plan-set--monthly");
  return m ? getComputedStyle(m).display === "none" : false;
});
check("monthly set hidden after toggle", monthlyGone, monthlyGone);
EXPECT.annual.forEach((exp, i) => expectPlan(plans[i], exp, "annual"));

// Comparison table price row matches the contract
const tablePrices = await page.evaluate(() => {
  const row = [...document.querySelectorAll("table tbody tr")].find(tr => tr.textContent.includes("Price"));
  return row ? [...row.querySelectorAll("td")].map(td => td.textContent.trim()) : [];
});
check("table price row", JSON.stringify(tablePrices) === JSON.stringify([
  "$0",
  "$12/mo ($6 first month) or $120/yr",
  "$24/mo or $240/yr",
  "$100/mo or $999/yr",
  "$300/mo or $2999/yr",
]), JSON.stringify(tablePrices));

// Filled CTA contrast on the featured card
const ctaContrast = await page.evaluate(() => {
  const el = [...document.querySelectorAll("a.plan-cta--filled")].find(a => a.getBoundingClientRect().width > 0);
  const cs = getComputedStyle(el);
  return { color: cs.color, background: cs.backgroundColor, text: el.textContent.trim() };
});
check("featured CTA white on accent", ctaContrast.color === "rgb(255, 255, 255)", ctaContrast.color, `bg ${ctaContrast.background}`);

// Phone width: no overflow, first card and its CTA reachable
const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
await phone.goto(`${base}/pricing/`, { waitUntil: "networkidle" });
const overflow = await phone.evaluate(() => ({
  doc: document.documentElement.scrollWidth, inner: window.innerWidth,
}));
check("phone no horizontal overflow", overflow.doc <= 390, overflow.doc, `inner ${overflow.inner}`);
const phoneCta = await phone.evaluate(() => {
  const cta = [...document.querySelectorAll("a.plan-cta")].find(a => a.getBoundingClientRect().width > 0);
  const r = cta.getBoundingClientRect();
  return { text: cta.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) };
});
check("phone CTA target >= 44px tall", phoneCta.h >= 44, phoneCta.h);
check("phone CTA within first screen or reachable", phoneCta.bottom > 0, phoneCta.bottom);

await browser.close();

let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log(`MEASURE ${JSON.stringify({ name: r.name, ok: r.ok, value: r.value, detail: r.detail })}`);
}
console.log(failed === 0 ? "ALL_OK" : `FAILED:${failed}`);
process.exit(failed === 0 ? 0 : 1);
