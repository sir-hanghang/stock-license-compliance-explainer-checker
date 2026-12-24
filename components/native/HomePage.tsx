// Home: the permit desk. One compact serif title line, then the pale
// permit-card tool — inputs on the left half, the verdict landing on the right
// half — and below it the page's approved sections in their array order: what
// the checker asks and returns (the three verdict words, then the worked
// checks with their check date), what to settle at delivery, the collapsed
// questions, and one action back to the tool.

import type { ReactNode } from "react";

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import LicenseChecker from "./LicenseChecker";
import { Markdown } from "./Markdown";
import { SectionTable } from "./SectionTable";
import { RULE_REVIEWED } from "../../lib/license-docs";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "../../lib/content";

const STAMP_CLASS: Record<string, string> = {
  proceed: "stamp-mini--proceed",
  verify: "stamp-mini--verify",
  replace: "stamp-mini--replace",
};

/** The checker's three verdict words lead each card as their stamp; any other
 * item title falls back to a plain heading. */
function stampClass(title: string): string | null {
  const key = title.trim().toLowerCase();
  return key in STAMP_CLASS ? STAMP_CLASS[key] : null;
}

function SectionBlock({ section, reviewedLabel }: { section: PageSection; reviewedLabel: string }): ReactNode {
  if (section.id === "checker") {
    // The tool itself owns the page's `#checker` anchor; the explainer section
    // takes a distinct id so both stay addressable.
    return (
      <section className="doc-section on-ground" id="checker-explainer">
        <div className="section-head">
          <h2>{section.title}</h2>
          <div className="prose">
            <Markdown text={section.body} />
          </div>
          {section.items?.length ? (
            <div className="outcome-grid">
              {section.items.map((item) => {
                const stamp = stampClass(item.title);
                return (
                  <article className="outcome-card" key={item.title}>
                    {stamp ? <p className={`stamp-mini ${stamp}`}>{item.title}</p> : <h3>{item.title}</h3>}
                    <div className="prose-sm">
                      <Markdown text={item.body} />
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}
          {section.table ? <SectionTable table={section.table} reviewedLabel={reviewedLabel} /> : null}
        </div>
      </section>
    );
  }
  return (
    <section className="doc-section on-ground" id={section.id}>
      <div className="section-head">
        <h2>{section.title}</h2>
        <div className="prose">
          <Markdown text={section.body} />
        </div>
        {section.items?.length ? (
          <ol className="steps-doc">
            {section.items.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <div className="prose-sm">
                  <Markdown text={item.body} />
                </div>
              </li>
            ))}
          </ol>
        ) : null}
        {section.table ? <SectionTable table={section.table} reviewedLabel={reviewedLabel} /> : null}
      </div>
    </section>
  );
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const s = strings.home;

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band home-title">
            <h1>{content.h1}</h1>
          </div>
        </div>
        <section className="tool-section" id="checker" aria-label={strings.tool.regionLabel}>
          <div className="container">
            <LicenseChecker strings={strings} />
            <p className="reviewed-line">
              {s.rulesUpdated} <time dateTime={RULE_REVIEWED}>{RULE_REVIEWED}</time>
            </p>
          </div>
        </section>
        <div className="container tool-follow">
          <Markdown text={content.heroText ?? ""} className="lede" />
          {content.ctas?.length ? (
            <p className="cta-line">
              {content.ctas.map((cta) => (
                <a key={cta.href} href={cta.href}>
                  {cta.label}
                </a>
              ))}
            </p>
          ) : null}
        </div>
        <div className="container home-body">
          {(content.sections ?? []).map((section) => (
            <SectionBlock key={section.id} section={section} reviewedLabel={s.rulesUpdated} />
          ))}
        </div>
        {content.faq?.length ? (
          <section className="band-alt faq-band" aria-label={s.faqHeading}>
            <div className="container">
              <h2>{s.faqHeading}</h2>
              <div className="faq-list">
                {content.faq.map((entry) => (
                  <details className="faq-item" key={entry.question}>
                    <summary>{entry.question}</summary>
                    <div className="prose">
                      <Markdown text={entry.answer} />
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        <div className="container closing">
          <a className="cta-button" href="#checker">{s.backToTool}</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
