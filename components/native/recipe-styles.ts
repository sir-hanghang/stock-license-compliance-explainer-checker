// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
//
// Token system (two grounds, one set of names):
// - The page ground is dark pine (--background); inks tuned for it are light:
//   --text / --text-muted / --accent-ink / --secondary-ink. These are the
//   tokens the layout kit and the Paywall cards pick up.
// - The pale permit card is its own ground (--permit) with dark inks
//   --ink / --ink-muted / --permit-accent. app/globals.css re-maps the generic
//   ink names inside pale-sheet contexts (.tool, .item, .doc-sheet, ...) to
//   these, so every token keeps one meaning per ground.
// --surface aliases --permit (not a literal), so sheets that take a card tone
// follow the card ground wherever they sit.
export const recipeStyles: string = ":root{--background:#0F231C;--permit:#F4F6F1;--surface:var(--permit);--surface-alt:#FFFFFF;--text:#E9EFE7;--text-on-dark:#E9EFE7;--text-muted:#B7C6BD;--ink:#1C2B24;--ink-muted:#56655C;--permit-accent:#0E6B48;--accent:#33B87E;--on-accent:#06231A;--accent-ink:#7CDCAF;--secondary:#A93528;--secondary-ink:#F2A99C;--amber:#8A6210;--line:#C6CFC2;--radius:16px;--radius-card:16px;--radius-control:10px;} html{background:var(--background);} body{color:var(--text);font-family:'Public Sans',system-ui,sans-serif;font-size:17px;line-height:1.6;} h1,h2,h3,.ss-hero-head h1{font-family:'Newsreader',Georgia,serif;font-weight:600;color:var(--text);} .ss-header,.ss-footer{color:var(--text-on-dark);} .ss-header a,.ss-footer a{color:var(--text-on-dark);} .ss-tool{background:var(--surface);border-radius:var(--radius-card);box-shadow:0 12px 32px rgba(6,20,15,.35);} .ss-field-control,.ss-field-input,select,textarea,input{background:#fff;border:1.5px solid var(--line);border-radius:var(--radius-control);color:var(--ink);} .ss-field-control:focus-visible,select:focus-visible,textarea:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:1px;} .ss-primary{background:var(--accent);color:var(--on-accent);border-radius:999px;font-weight:700;min-height:48px;} .ss-primary:hover{background:#2AA66F;} .ss-primary:active{background:#248F5F;} .ss-primary[aria-disabled='true']{opacity:.45;} .ss-secondary{background:transparent;color:var(--ink);text-decoration:underline;min-height:44px;} .verdict{border:3px solid currentColor;border-radius:var(--radius-control);padding:.2em .6em;display:inline-block;} .verdict[data-call='proceed']{color:#0E7A4A;} .verdict[data-call='replace']{color:var(--secondary);} .verdict[data-call='verify']{color:var(--amber);} .citation{font-size:.875rem;color:#3D5147;} a{color:var(--accent);} a:focus-visible{outline:2px solid var(--accent);outline-offset:2px;} @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;}}";
