// Pricing: Free / Studio / Team side by side on the permit desk — pale cards
// on the dark ground, the recommended tier (Studio) marked by the accent band
// and the only filled button, a monthly/annual billing toggle showing the
// matching set of prices, and every paid button going straight to its own
// checkout. The intro section and the billing FAQ follow in the copy's order.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { ResultsCount } from "./ResultsCount";
import { SectionTable } from "./SectionTable";
import { uiStringsFor } from "../../lib/ui-strings";
import type { UiStrings } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "../../lib/content";

// content/pricing.json names the yearly products "studio-yearly",
// "team-yearly", "agency-yearly" and "enterprise-yearly"; the pricing
// contract's tier ids — the ones the Worker sells and checkout charges —
// are the -annual twins.
const TIER_OF_PRODUCT: Record<string, string> = {
  studio: "studio",
  team: "team",
  agency: "agency",
  enterprise: "enterprise",
  "studio-yearly": "studio-annual",
  "team-yearly": "team-annual",
  "agency-yearly": "agency-annual",
  "enterprise-yearly": "enterprise-annual",
};

// The contract's price_display: the headline figure is what the buyer pays on
// the selected billing — the intro price for Studio monthly with the regular
// price struck beside it, the monthly equivalent for the annual twins.
type PriceDisplay = { figure: string; period: string; struck?: string; note?: string; saving?: string };
const DISPLAY: Record<string, PriceDisplay> = {
  studio: { figure: "$6", period: "first month", struck: "$12", note: "then $12/mo", saving: "Save $6 on your first month." },
  "studio-annual": { figure: "$9", period: "a month", note: "billed $108 yearly · save 25%", saving: "Monthly for a year costs $144 — this is one $108 payment." },
  team: { figure: "$24", period: "a month", saving: "Annual saves $48 a year." },
  "team-annual": { figure: "$20", period: "a month", note: "billed $240 yearly · save 17%", saving: "Save $48 a year compared to monthly." },
  agency: { figure: "$100", period: "a month", saving: "Annual saves $201 a year." },
  "agency-annual": { figure: "$83.25", period: "a month", note: "billed $999 yearly · save 17%", saving: "Monthly for a year costs $1,200 — this is one $999 payment." },
  enterprise: { figure: "$300", period: "a month", saving: "Annual saves $601 a year." },
  "enterprise-annual": { figure: "$249.92", period: "a month", note: "billed $2,999 yearly · save 17%", saving: "Save $601 a year compared to monthly." },
};

type PlanItem = { title: string; body: string };
type Cta = { label?: string; product?: string };

function checkoutHref(tier: string, moment: string, offer?: string): string {
  const params = new URLSearchParams({ plan: tier, moment });
  if (offer) params.set("offer_id", offer);
  return `/api/pay/checkout?${params.toString()}`;
}

function PlanCard({
  item, display, ctaLabel, tier, moment, offer, filled, recommended, freeCta, strings,
}: {
  item: PlanItem;
  display?: PriceDisplay;
  ctaLabel?: string;
  tier?: string;
  moment?: string;
  offer?: string;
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
          href={checkoutHref(tier, moment ?? "pricing-card", offer)}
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
  const agency = byTitle.get("Agency");
  const agencyAnnual = byTitle.get("Agency annual");
  const enterprise = byTitle.get("Enterprise");
  const enterpriseAnnual = byTitle.get("Enterprise annual");
  const lead = ctas[0];
  const secondary = ctas[1];
  // A named CTA never falls back to another plan: if the product id content/
  // pricing.json names has no contract tier, the control is not a checkout.
  const leadTier = lead ? TIER_OF_PRODUCT[lead.product ?? ""] : undefined;
  const secondaryTier = secondary ? TIER_OF_PRODUCT[secondary.product ?? ""] : undefined;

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
            {leadTier && lead ? (
              <a
                className="cta-button"
                href={checkoutHref(leadTier, "pricing-lead", leadTier === "studio" ? "studio-intro" : undefined)}
                data-shipsite-checkout
                data-product={leadTier}
              >
                {lead.label}
              </a>
            ) : null}
            {secondaryTier && secondary ? (
              <a
                className="cta-ghost"
                href={checkoutHref(secondaryTier, "pricing-lead")}
                data-shipsite-checkout
                data-product={secondaryTier}
              >
                {secondary.label}
              </a>
            ) : null}
          </div>
          {pageContent.dateModified ? (
            <p className="reviewed-line">
              {strings.pricing.lastUpdated}{" "}
              <time dateTime={pageContent.dateModified}>{pageContent.dateModified}</time>
            </p>
          ) : null}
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
                        offer="studio-intro"
                        filled
                        recommended
                        strings={strings}
                      />
                    </div>
                    <div className="plan-set plan-set--annual">
                      <PlanCard
                        item={studioAnnual}
                        display={DISPLAY["studio-annual"]}
                        ctaLabel={ctaByProduct.get("studio-yearly")}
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
                        ctaLabel={ctaByProduct.get("team-yearly")}
                        tier="team-annual"
                        strings={strings}
                      />
                    </div>
                  </div>
                  {agency && agencyAnnual ? (
                    <div className="plan-column plan-column--agency">
                      <div className="plan-set plan-set--monthly">
                        <PlanCard
                          item={agency}
                          display={DISPLAY.agency}
                          ctaLabel={ctaByProduct.get("agency") ?? `Start ${agency.title}`}
                          tier="agency"
                          strings={strings}
                        />
                      </div>
                      <div className="plan-set plan-set--annual">
                        <PlanCard
                          item={agencyAnnual}
                          display={DISPLAY["agency-annual"]}
                          ctaLabel={ctaByProduct.get("agency-yearly") ?? `Choose ${agencyAnnual.title}`}
                          tier="agency-annual"
                          strings={strings}
                        />
                      </div>
                    </div>
                  ) : null}
                  {enterprise && enterpriseAnnual ? (
                    <div className="plan-column plan-column--enterprise">
                      <div className="plan-set plan-set--monthly">
                        <PlanCard
                          item={enterprise}
                          display={DISPLAY.enterprise}
                          ctaLabel={ctaByProduct.get("enterprise") ?? `Start ${enterprise.title}`}
                          tier="enterprise"
                          strings={strings}
                        />
                      </div>
                      <div className="plan-set plan-set--annual">
                        <PlanCard
                          item={enterpriseAnnual}
                          display={DISPLAY["enterprise-annual"]}
                          ctaLabel={ctaByProduct.get("enterprise-yearly") ?? `Choose ${enterpriseAnnual.title}`}
                          tier="enterprise-annual"
                          strings={strings}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
              {plans?.table ? (
                <SectionTable table={plans.table} tableClass="compare-table--plans" />
              ) : null}
              <div className="offer-trust">
                <p className="trust-line">
                  {strings.pricing.trustLead}
                  <a href="/refund/">{strings.pricing.refundLink}</a>
                  {strings.pricing.trustTail}
                </p>
                <figure className="ask-return">
                  <div className="table-scroll">
                    <table className="compare-table billing-facts">
                      <caption>{strings.pricing.billingCaption}</caption>
                      <thead>
                        <tr>
                          {strings.pricing.billingColumns.map((column) => (
                            <th scope="col" key={column}>{column}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {strings.pricing.billingRows.map(([question, answer]) => (
                          <tr key={question}>
                            <th scope="row">{question}</th>
                            <td>{answer}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </figure>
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
