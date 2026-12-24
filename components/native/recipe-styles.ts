// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
//
// Proof pink field, white working sheets, deep wine accent: Newsreader carries
// the titles and the verdict, Public Sans checks the order fields. Kept in
// step with app/globals.css — the two sheets state one design.
export const recipeStyles: string = [
  ":root{--background:#ffbccc;--permit:#ffffff;--surface:#ffffff;--surface-alt:#ffffff;--text:#321321;--text-muted:#67384a;--ink:#321321;--ink-muted:#754655;--permit-accent:#970037;--accent:#970037;--on-accent:#ffffff;--accent-ink:#870031;--accent-strong:#77002c;--accent-deep:#54001e;--accent-soft:#ffe1e9;--secondary:#855763;--secondary-ink:#5f3d4a;--ok-ink:#0A5C38;--warn-ink:#6D4C0A;--bad-ink:#A00026;--line:#bb8998;--line-soft:#edd2da;--field-line:#855763;--radius:16px;--radius-card:16px;--radius-panel:16px;--radius-control:10px;--font-display:'Petrona','Iowan Old Style',Georgia,serif;--font-body:'DM Sans','Segoe UI',system-ui,sans-serif;}",
  "html{background:var(--background);}",
  "body{color:var(--text);font-family:var(--font-body);font-size:17px;line-height:1.55;}",
  "h1,h2,h3,h4,.ss-hero-head h1{font-family:var(--font-display);font-weight:700;color:var(--text);}",
  ".ss-header,.ss-footer{color:var(--text);}.ss-header a,.ss-footer a{color:var(--text);}",
  ".ss-tool{background:var(--surface);border-radius:16px;}",
  ".ss-field-control,.ss-field-input,select,textarea,input{background:#ffffff;border:1.5px solid var(--field-line);border-radius:var(--radius-control);color:var(--ink);font-family:inherit;font-size:16px;}",
  ".ss-field-control:hover,select:hover,textarea:hover,input:hover{background:var(--accent-soft);}",
  ".ss-field-control:focus-visible,select:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid var(--accent);outline-offset:2px;}",
  ".ss-primary{background:var(--accent);color:var(--on-accent);border-radius:999px;font-weight:700;min-height:48px;}",
  ".ss-primary:hover{background:var(--accent-strong);}",
  ".ss-primary:active{background:var(--accent-deep);transform:translateY(2px);}",
  ".ss-primary[aria-disabled='true'],.ss-primary:disabled,button:disabled,select:disabled{background:#a04c6b;color:#ffffff;cursor:not-allowed;}",
  ".ss-secondary{background:transparent;color:var(--ink);text-decoration:underline;min-height:44px;}",
  ".verdict{border:3px solid currentColor;border-radius:var(--radius-control);padding:.2em .6em;display:inline-block;}",
  ".verdict[data-call='proceed']{color:var(--ok-ink);}",
  ".verdict[data-call='replace']{color:var(--bad-ink);}",
  ".verdict[data-call='verify']{color:var(--warn-ink);}",
  ".citation{font-size:.875rem;color:#533745;}",
  "a{color:var(--accent);}",
  "a:hover{color:var(--accent-strong);}",
  "a:focus-visible,:focus-visible{outline:3px solid var(--accent);outline-offset:2px;}",
  "@media (prefers-reduced-motion:reduce){*{animation-duration:0.01ms!important;transition-duration:0.01ms!important;}}",
].join("");
