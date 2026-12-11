// Pricing: three plan cards side by side (the recommended one highlighted),
// the allowance comparison table, the checkout note and the billing FAQ. The
// paid cards carry their checkout links: one per billing cycle, straight to
// the Worker's Stripe checkout.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { ResultsCount } from "./ResultsCount";
import { uiStringsFor } from "../../lib/ui-strings";
import type { UiStrings } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "../../lib/content";

type PlanGroup = { name: string; bodies: string[] };

function planGroups(items: { title: string; body: string }[] | undefined): PlanGroup[] {
  const groups: PlanGroup[] = [];
  for (const item of items ?? []) {
    const last = groups[groups.length - 1];
    if (last && last.name === item.title) {
      last.bodies.push(item.body);
    } else {
      groups.push({ name: item.title, bodies: [item.body] });
    }
  }
  return groups;
}

// The copy states each price in prose ("$19 a month. Recommended for…").
// Typeset the figure and the unit from that sentence; the words stay as
// written and appear once.
function priceOf(body: string): { figure: string; unit: string; rest: string } {
  const match = body.match(/^(\$[\d.]+)/);
  const figure = match ? match[1] : "";
  let tail = body.slice(figure.length).trim();
  let unit = "";
  if (tail.startsWith("a month")) {
    unit = "a month";
    tail = tail.slice("a month".length).replace(/^[.\s]+/, "");
  } else if (tail.startsWith(".")) {
    tail = tail.slice(1).trim();
  }
  return { figure, unit, rest: tail };
}

function renderSection(section: PageSection, freeHref: string | undefined, freeLabel: string | undefined, strings: UiStrings) {
  if (section.id === "plans") {
    return (
      <section id={section.id} className="doc-section" key={section.id}>
        <div className="section-head">
          <h2>{section.title}</h2>
          <div className="prose">
            <Markdown text={section.body} />
          </div>
        </div>
        <div className="plans-grid">
          {planGroups(section.items).map((group) => {
            const first = priceOf(group.bodies[0] ?? "");
            const featured = group.name === "Pro";
            const tierId = group.name.toLowerCase();
            return (
              <article className={`plan-card${featured ? " plan-card--featured" : ""}`} key={group.name}>
                {featured ? <p className="plan-flag">{strings.pricing.recommended}</p> : null}
                <h3>{group.name}</h3>
                <p className="plan-price">
                  <span className="plan-figure">{first.figure}</span>
                  {first.unit ? <span className="plan-unit">{first.unit}</span> : null}
                </p>
                {first.rest ? (
                  <div className="prose plan-rest">
                    <Markdown text={first.rest} />
                  </div>
                ) : null}
                {group.bodies.slice(1).map((body) => (
                  <p className="plan-cycle" key={body.slice(0, 24)}>
                    <Markdown text={body} />
                  </p>
                ))}
                {group.name === "Free" && freeHref ? (
                  <a className="secondary-action plan-cta" href={freeHref}>
                    {freeLabel}
                  </a>
                ) : group.name === "Free" ? null : (
                  <div className="plan-buy">
                    <a
                      className="cta-button plan-cta"
                      href={`/api/pay/checkout?plan=${tierId}`}
                      data-shipsite-checkout
                      data-product={tierId}
                    >
                      {strings.pricing.checkoutMonthly}
                    </a>
                    {group.bodies.length > 1 ? (
                      <a
                        className="secondary-action plan-cta"
                        href={`/api/pay/checkout?plan=${tierId}-annual`}
                        data-shipsite-checkout
                        data-product={`${tierId}-annual`}
                      >
                        {strings.pricing.checkoutAnnual}
                      </a>
                    ) : null}
                  </div>
                )}
              </article>
            );
          })}
        </div>
        <div className="offer-trust">
          <p className="trust-line">
            <strong>Cancellation and refunds:</strong> paid plans can be cancelled before their renewal date, and
            refunds follow the <a href="/refund/">refund policy</a>.
          </p>
          <ResultsCount />
        </div>
      </section>
    );
  }
  if (section.id === "comparison" && section.table) {
    return (
      <section id={section.id} className="doc-section" key={section.id}>
        <div className="section-head">
          <h2>{section.title}</h2>
          <div className="prose">
            <Markdown text={section.body} />
          </div>
        </div>
        <div className="table-scroll">
          <table className="compare-table">
            <caption>{section.table.caption}</caption>
            <thead>
              <tr>
                {section.table.columns.map((column) => (
                  <th scope="col" key={column}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row, index) => (
                <tr key={index}>
                  {row.cells.map((cell, cellIndex) =>
                    cellIndex === 0 ? (
                      <th scope="row" key={cellIndex}>
                        {cell}
                      </th>
                    ) : (
                      <td key={cellIndex}>{cell}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }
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
  const freeCta = content.ctas?.[0];
  const pageContent: PageContent = content;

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
            {freeCta ? (
              <a className="cta-button" href={freeCta.href}>
                {freeCta.label}
              </a>
            ) : null}
          </div>
          {(pageContent.sections ?? []).map((section) =>
            renderSection(section, freeCta?.href, freeCta?.label, strings),
          )}
          {content.faq?.length ? (
            <section className="doc-section faq-block" aria-label="Billing questions">
              <dl className="faq-list">
                {content.faq.map((entry) => (
                  <div className="faq-entry" key={entry.question}>
                    <dt>{entry.question}</dt>
                    <dd>
                      <Markdown text={entry.answer} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
