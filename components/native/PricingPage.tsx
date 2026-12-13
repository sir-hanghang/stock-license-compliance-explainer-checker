import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { ResultsCount } from "./ResultsCount";
import { uiStringsFor } from "../../lib/ui-strings";
import type { UiStrings } from "../../lib/ui-strings";
import { RULE_REVIEWED } from "../../lib/license-docs";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "../../lib/content";

type PriceDisplay = { figure: string; period: string; struck?: string; note?: string; saving?: string };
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
          href={checkoutHref(tier, moment ?? "page", offer)}
          data-shipsite-checkout
          data-product={tier} data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer={offer ?? tier}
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
  const prices = strings.pricing.displays;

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
          </div>
          {sections.map(section => {
            if (section.id !== "plans") return renderSection(section, strings);
            const table = section.table;
            return (
            <section key={section.id} id="plans" className="doc-section pricing-board">
              <h2>{section.title}</h2>
              <div className="pricing-shell">
                <div className="billing-toggle" role="radiogroup" aria-label={strings.pricing.toggleGroup}>
                  <label className="billing-option billing-option--monthly">
                    {strings.pricing.toggleMonthly}
                    <input type="radio" name="billing" defaultChecked className="billing-radio" />
                  </label>
                  <label className="billing-option billing-option--annual">
                    {strings.pricing.toggleAnnual}
                    <span className="billing-save">{strings.pricing.toggleSave}</span>
                    <input type="radio" name="billing" className="billing-radio" />
                  </label>
                </div>
                <div className="plans-grid pricing-cols">
                  {section.items?.map(item => {
                    const id = item.title.toLowerCase() as keyof typeof prices;
                    return <div className={`plan-column plan-column--${id}`} key={id}>
                      {id === "free" ? <PlanCard item={item} display={prices.free} strings={strings}/> :
                        (["monthly", "annual"] as const).map(interval => {
                          const tier = interval === "monthly" ? id : `${id}-annual`;
                          const display = prices[id][interval];
                          return <div key={tier} className={`plan-set plan-set--${interval}`}>
                            <PlanCard item={item} display={display} ctaLabel={display.button} tier={tier}
                              offer={tier === "studio" ? "studio-intro" : tier} filled={id === "studio"}
                              recommended={id === "studio"} strings={strings}/>
                          </div>;
                        })}
                    </div>;
                  })}
                </div>
              </div>
              <div className="comparison">
                <h2>{table?.caption}</h2>
                <Markdown text={section.body}/>
                {table && <>
                  <div className="ss-scroll" role="region" tabIndex={0} aria-label={table.caption}>
                    <table><thead><tr><th scope="col">{strings.pricing.feature}</th>{table.columns.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
                    <tbody>{table.rows.map(({cells}) => <tr key={cells[0]}><th scope="row">{cells[0]}</th>{cells.slice(1).map((cell,i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table>
                  </div>
                  <p className="trust-line">{strings.pricing.pricesUpdated} <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time></p>
                </>}
              </div>
            </section>);
          })}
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