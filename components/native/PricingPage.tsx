// Pricing: Free / Studio / Team side by side on the permit desk — pale cards
// on the dark ground, the recommended tier (Studio) marked by the accent band
// and the only filled button, a monthly/annual billing toggle showing the
// matching set of prices, and every paid button going straight to its own
// checkout. The intro section and the billing FAQ follow in the copy's order.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { ResultsCount } from "./ResultsCount";
import { uiStringsFor } from "../../lib/ui-strings";
import type { UiStrings } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "../../lib/content";

// content/pricing.json's ctas name the pricing contract's tier ids directly —
// studio, studio-annual, team, team-annual — the same ids checkout charges.
type PriceDisplay = { figure: string; period: string; struck?: string; note?: string; saving?: string };
// The contract's price_display: the monthly headline is what the buyer pays
// today; the annual twins lead with the per-month equivalent and say what is
// billed once a year beside it.
const DISPLAY: Record<string, PriceDisplay> = {
  studio: { figure: "$9", period: "a month" },
  "studio-annual": { figure: "$7.50", period: "a month", note: "billed $90 yearly", saving: "Two months free compared with monthly." },
  team: { figure: "$29", period: "a month" },
  "team-annual": { figure: "$24.17", period: "a month", note: "billed $290 yearly", saving: "Two months free compared with monthly." },
};

type PlanItem = { title: string; body: string };
type PlanTable = { caption: string; columns: string[]; rows: { cells: string[] }[]; lastCheckedAt: string };
type Cta = { label?: string; product?: string };

function checkoutHref(tier: string, moment: string): string {
  const params = new URLSearchParams({ plan: tier, moment });
  return `/api/pay/checkout?${params.toString()}`;
}

function PlanCard({
  item, display, ctaLabel, tier, moment, filled, recommended, freeCta, strings,
}: {
  item: PlanItem;
  display?: PriceDisplay;
  ctaLabel?: string;
  tier?: string;
  moment?: string;
  filled?: boolean;
  recommended?: boolean;
  freeCta?: string;
  strings: UiStrings;
}) {
  return (
    <article className={`plan-card${recommended ? " plan-card--featured" : ""}`}>
      {recommended ? <p className="plan-flag">{strings.pricing.recommended}</p> : null}
      <h3>{item.title}</h3>
      {display ? (
        <p className="plan-price">
          <span className="plan-figure">{display.figure}</span>
          <span className="plan-unit">{display.period}</span>
          {display.struck ? <s className="plan-struck">{display.struck}</s> : null}
        </p>
      ) : null}
      {display?.note ? <p className="plan-note">{display.note}</p> : null}
      <div className="prose plan-rest">
        <Markdown text={item.body} />
      </div>
      {tier && ctaLabel ? (
        <a
          className={`plan-cta${filled ? " plan-cta--filled" : " plan-cta--outline"}`}
          href={checkoutHref(tier, moment ?? "pricing-card")}
          data-shipsite-checkout
          data-product={tier}
        >
          {ctaLabel}
        </a>
      ) : (
        <a className="plan-cta plan-cta--quiet" href="/#checker">
          {freeCta ?? strings.pricing.freeCta}
        </a>
      )}
      {display?.saving ? <p className="plan-saving">{display.saving}</p> : null}
    </article>
  );
}

function renderSection(section: PageSection, strings: UiStrings) {
  if (section.id === "plans") return null;
  return (
    <section id={section.id} className="doc-section notice-band" key={section.id}>
      <div className="section-head">
        <h2>{section.title}</h2>
        <div className="prose">
          <Markdown text={section.body} />
        </div>
      </div>
    </section>
  );
}

export default function PricingPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const pageContent: PageContent = content;
  const sections = pageContent.sections ?? [];
  const plans = sections.find((section) => section.id === "plans");
  const items = (plans?.items ?? []) as PlanItem[];
  const byTitle = new Map(items.map((item) => [item.title, item]));
  const ctas = (content.ctas ?? []) as Cta[];
  const ctaByProduct = new Map(ctas.map((cta) => [cta.product ?? "", cta.label ?? ""]));
  const free = byTitle.get("Free");
  const studio = byTitle.get("Studio");
  const studioAnnual = byTitle.get("Studio annual");
  const team = byTitle.get("Team");
  const teamAnnual = byTitle.get("Team annual");
  const lead = ctaByProduct.get("studio");
  const secondary = ctaByProduct.get("team");
  const freeQuiet = ctaByProduct.get("free");
  const table = (plans as unknown as { table?: PlanTable })?.table;

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
          <div className="section-head lede-band pricing-lede">
            <Markdown text={content.heroText} className="lede" />
            {lead ? (
              <a
                className="cta-button"
                href={checkoutHref("studio", "pricing-lead")}
                data-shipsite-checkout
                data-product="studio"
              >
                {lead}
              </a>
            ) : null}
            {secondary ? (
              <a
                className="cta-ghost"
                href={checkoutHref("team", "pricing-lead")}
                data-shipsite-checkout
                data-product="team"
              >
                {secondary}
              </a>
            ) : null}
            {freeQuiet ? (
              <a className="quiet-link" href="/">
                {freeQuiet}
              </a>
            ) : null}
          </div>
          {free && studio && studioAnnual && team && teamAnnual ? (
            <section id="plans" className="doc-section pricing-board">
              <div className="section-head">
                <h2>{plans?.title}</h2>
                {plans?.body ? (
                  <div className="prose">
                    <Markdown text={plans.body} />
                  </div>
                ) : null}
              </div>
              <div className="pricing-shell">
                <input type="radio" id="billing-monthly" name="billing" defaultChecked className="billing-radio" />
                <input type="radio" id="billing-annual" name="billing" className="billing-radio" />
                <div className="billing-toggle">
                  <label htmlFor="billing-monthly" className="billing-option">
                    {strings.pricing.toggleMonthly}
                  </label>
                  <label htmlFor="billing-annual" className="billing-option">
                    {strings.pricing.toggleAnnual}
                    <span className="billing-save">{strings.pricing.toggleSave}</span>
                  </label>
                </div>
                <div className="plans-grid pricing-cols">
                  <div className="plan-column plan-column--free">
                    <PlanCard item={free} freeCta={strings.pricing.freeCta} strings={strings} />
                  </div>
                  <div className="plan-column plan-column--studio">
                    <div className="plan-set plan-set--monthly">
                      <PlanCard
                        item={studio}
                        display={DISPLAY.studio}
                        ctaLabel={ctaByProduct.get("studio")}
                        tier="studio"
                        filled
                        recommended
                        strings={strings}
                      />
                    </div>
                    <div className="plan-set plan-set--annual">
                      <PlanCard
                        item={studioAnnual}
                        display={DISPLAY["studio-annual"]}
                        ctaLabel={ctaByProduct.get("studio-annual")}
                        tier="studio-annual"
                        filled
                        strings={strings}
                      />
                    </div>
                  </div>
                  <div className="plan-column plan-column--team">
                    <div className="plan-set plan-set--monthly">
                      <PlanCard
                        item={team}
                        display={DISPLAY.team}
                        ctaLabel={ctaByProduct.get("team")}
                        tier="team"
                        strings={strings}
                      />
                    </div>
                    <div className="plan-set plan-set--annual">
                      <PlanCard
                        item={teamAnnual}
                        display={DISPLAY["team-annual"]}
                        ctaLabel={ctaByProduct.get("team-annual")}
                        tier="team-annual"
                        strings={strings}
                      />
                    </div>
                  </div>
                </div>
              </div>
              {table ? (
                <figure className="plan-table-wrap">
                  <table className="plan-table">
                    <caption>{table.caption}</caption>
                    <thead>
                      <tr>
                        {table.columns.map((column, i) => (
                          <th key={i} scope="col">{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row) => (
                        <tr key={row.cells[0]}>
                          {row.cells.map((cell, i) =>
                            i === 0 ? (
                              <th key={i} scope="row">{cell}</th>
                            ) : (
                              <td key={i}>{cell}</td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <figcaption className="table-check">
                    Checked against the pricing contract on{" "}
                    <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
                  </figcaption>
                </figure>
              ) : null}
              <div className="offer-trust">
                <p className="trust-line">
                  {strings.pricing.trustLead}
                  <a href="/refund/">{strings.pricing.refundLink}</a>
                  {strings.pricing.trustTail}
                </p>
                <div className="manage-plan">
                  <p className="manage-title">{strings.pricing.manageTitle}</p>
                  <a className="manage-link" href="/api/pay/portal" data-shipsite-billing-portal>
                    {strings.pricing.manageLabel}
                  </a>
                  <p className="manage-line">{strings.pricing.manageLine}</p>
                </div>
                <ResultsCount />
              </div>
            </section>
          ) : null}
          {sections.map((section) => renderSection(section, strings))}
          {content.faq?.length ? (
            <section className="doc-section faq-block" aria-label="Billing questions">
              <div className="faq-list">
                {content.faq.map((entry) => (
                  <details className="faq-entry" key={entry.question}>
                    <summary>{entry.question}</summary>
                    <div className="faq-answer">
                      <Markdown text={entry.answer} />
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
