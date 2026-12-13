// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#EFF2EC;--surface:#F9FAF5;--surface-alt:#E3E9DF;--text:#1D2A24;--text-soft:#45554C;--accent:#166B4E;--on-accent:#FFFFFF;--secondary:#9A3B2E;--line:#C9D2C6;--radius:12px;--radius-inner:8px;}body{font-family:'Hanken Grotesk',-apple-system,sans-serif;color:var(--text);}h1,h2,h3,.stamp{font-family:'Zilla Slab',Georgia,serif;}.stamp{letter-spacing:.01em;}";
