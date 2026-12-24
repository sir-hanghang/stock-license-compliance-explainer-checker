// Pricing: Free / Pro / Studio / Agency / Enterprise side by side on the page
// ground — pale cards, the entry tier (Pro) marked as recommended with the
// only filled lead, a monthly/annual billing toggle showing the matching set
// of prices, and every paid button going straight to its own checkout. The
// billing FAQ follows in the copy's order.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { ResultsCount } from "./ResultsCount";
import { SectionTable } from "./SectionTable";
import { uiStringsFor } from "../../lib/ui-strings";
import type { UiStrings } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "../../lib/content";

// content/pricing.json names the yearly products "pro-yearly" and
// "studio-yearly"; the pricing contract's tier ids — the ones the Worker
// sells and checkout charges — are the -annual twins.
const TIER_OF_PRODUCT: Record<string, string> = {
  pro: "pro",
  studio: "studio",
  agency: "agency",
  enterprise: "enterprise",
  "pro-yearly": "pro-annual",
  "studio-yearly": "studio-annual",
  "agency-yearly": "agency-annual",
  "enterprise-yearly": "enterprise-annual",
};

// The contract's price display: the headline figure is the monthly price;
// an annual card shows the monthly equivalent with the real yearly charge
// beside it and the monthly rate struck (monthly × 12 is the comparison).
type PriceDisplay = { figure: string; period: string; struck?: string; note?: string };
const DISPLAY: Record<string, PriceDisplay> = {
  pro: { figure: "$5", period: "a month" },
  "pro-annual": { figure: "$4", period: "a month", struck: "$5", note: "$48 billed yearly · save 20%" },
  studio: { figure: "$12", period: "a month" },
  "studio-annual": { figure: "$9", period: "a month", struck: "$12", note: "$108 billed yearly · save 25%" },
  agency: { figure: "$100", period: "a month" },
  "agency-annual": { figure: "$83.25", period: "a month", struck: "$100", note: "$999 billed yearly · save 17%" },
  enterprise: { figure: "$300", period: "a month" },
  "enterprise-annual": { figure: "$249.92", period: "a month", struck: "$300", note: "$2,999 billed yearly · save 17%" },
};

type PlanItem = { title: string; body: string };
type Cta = { label?: string; product?: string };

function checkoutHref(tier: string, moment: string): string {
  return `/api/pay/checkout?plan=${tier}&moment=${moment}`;
}

function PlanCard({
  item, display, ctaLabel, tier, filled, recommended, freeCta, strings,
}: {
  item: PlanItem;
  display?: PriceDisplay;
  ctaLabel?: string;
  tier?: string;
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
          href={checkoutHref(tier, "pricing-card")}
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
  const pro = byTitle.get("Pro");
  const proAnnual = byTitle.get("Pro annual");
  const studio = byTitle.get("Studio");
  const studioAnnual = byTitle.get("Studio annual");
  const agency = byTitle.get("Agency");
  const agencyAnnual = byTitle.get("Agency annual");
  const enterprise = byTitle.get("Enterprise");
  const enterpriseAnnual = byTitle.get("Enterprise annual");
  const lead = ctas[0];
  const secondary = ctas[1];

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
                href={checkoutHref(TIER_OF_PRODUCT[lead.product ?? ""] ?? "pro", "pricing-lead")}
                data-shipsite-checkout
                data-product={TIER_OF_PRODUCT[lead.product ?? ""] ?? "pro"}
              >
                {lead.label}
              </a>
            ) : null}
            {secondary ? (
              <a
                className="cta-ghost"
                href={checkoutHref(TIER_OF_PRODUCT[secondary.product ?? ""] ?? "studio", "pricing-lead")}
                data-shipsite-checkout
                data-product={TIER_OF_PRODUCT[secondary.product ?? ""] ?? "studio"}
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
          {free && pro && proAnnual && studio && studioAnnual && agency && agencyAnnual && enterprise && enterpriseAnnual ? (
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
                        item={pro}
                        display={DISPLAY.pro}
                        ctaLabel={ctaByProduct.get("pro")}
                        tier="pro"
                        filled
                        recommended
                        strings={strings}
                      />
                    </div>
                    <div className="plan-set plan-set--annual">
                      <PlanCard
                        item={proAnnual}
                        display={DISPLAY["pro-annual"]}
                        ctaLabel={ctaByProduct.get("pro-yearly")}
                        tier="pro-annual"
                        filled
                        strings={strings}
                      />
                    </div>
                  </div>
                  <div className="plan-column plan-column--plain">
                    <div className="plan-set plan-set--monthly">
                      <PlanCard
                        item={studio}
                        display={DISPLAY.studio}
                        ctaLabel={ctaByProduct.get("studio")}
                        tier="studio"
                        strings={strings}
                      />
                    </div>
                    <div className="plan-set plan-set--annual">
                      <PlanCard
                        item={studioAnnual}
                        display={DISPLAY["studio-annual"]}
                        ctaLabel={ctaByProduct.get("studio-yearly")}
                        tier="studio-annual"
                        strings={strings}
                      />
                    </div>
                  </div>
                  <div className="plan-column plan-column--plain">
                    <div className="plan-set plan-set--monthly">
                      <PlanCard
                        item={agency}
                        display={DISPLAY.agency}
                        ctaLabel={ctaByProduct.get("agency")}
                        tier="agency"
                        strings={strings}
                      />
                    </div>
                    <div className="plan-set plan-set--annual">
                      <PlanCard
                        item={agencyAnnual}
                        display={DISPLAY["agency-annual"]}
                        ctaLabel={ctaByProduct.get("agency-yearly")}
                        tier="agency-annual"
                        strings={strings}
                      />
                    </div>
                  </div>
                  <div className="plan-column plan-column--plain">
                    <div className="plan-set plan-set--monthly">
                      <PlanCard
                        item={enterprise}
                        display={DISPLAY.enterprise}
                        ctaLabel={ctaByProduct.get("enterprise")}
                        tier="enterprise"
                        strings={strings}
                      />
                    </div>
                    <div className="plan-set plan-set--annual">
                      <PlanCard
                        item={enterpriseAnnual}
                        display={DISPLAY["enterprise-annual"]}
                        ctaLabel={ctaByProduct.get("enterprise-yearly")}
                        tier="enterprise-annual"
                        strings={strings}
                      />
                    </div>
                  </div>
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
