// The selling funnel's one runtime (lib/shipsite-funnel.js). Reports
// paywall_shown for cards marked data-shipsite-paywall when they become
// visible, and cta_click for presses of anything marked data-shipsite-cta,
// carrying each element's moment / offer / variant / product marks as props.
// The first install on a page wins. Interface: lib/shipsite-funnel.d.ts.
export function installShipsiteFunnel(track) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  const w = window;
  if (w.__shipsiteFunnel) return w.__shipsiteFunnel;
  w.__shipsiteFunnel = true;
  const seen = new WeakSet();
  const propsOf = (el) => {
    const props = {};
    const pairs = [
      ["data-shipsite-moment", "moment"],
      ["data-shipsite-offer", "offer"],
      ["data-shipsite-variant", "variant"],
      ["data-product", "product"],
      ["data-experiment", "experiment"],
      ["data-variant-test", "test"],
    ];
    for (const [attr, key] of pairs) {
      const value = el.getAttribute(attr);
      if (value) props[key] = value;
    }
    return props;
  };
  const shown = () => {
    let cards;
    try { cards = document.querySelectorAll("[data-shipsite-paywall]"); } catch { return; }
    const view = w.innerHeight || document.documentElement.clientHeight || 800;
    cards.forEach((card) => {
      if (seen.has(card)) return;
      const box = card.getBoundingClientRect();
      if (box.width < 1 || box.height < 1) return;
      if (box.bottom < 0 || box.top > view) return;
      seen.add(card);
      try { track("paywall_shown", propsOf(card)); } catch { /* the page keeps working */ }
    });
  };
  const onClick = (event) => {
    const target = event.target;
    const cta = target && typeof target.closest === "function" ? target.closest("[data-shipsite-cta]") : null;
    if (!cta) return;
    try { track("cta_click", propsOf(cta)); } catch { /* the page keeps working */ }
  };
  const schedule = () => {
    if (typeof w.requestAnimationFrame === "function") w.requestAnimationFrame(shown);
    else shown();
  };
  document.addEventListener("click", onClick, true);
  try {
    new MutationObserver(schedule).observe(document.documentElement, { subtree: true, childList: true, attributes: true });
  } catch { /* older engines still report on the timers below */ }
  w.addEventListener("resize", schedule, { passive: true });
  w.addEventListener("scroll", schedule, { passive: true });
  schedule();
  return {
    rescan: shown,
    stop() {
      document.removeEventListener("click", onClick, true);
      w.__shipsiteFunnel = false;
    },
  };
}
export default installShipsiteFunnel;
