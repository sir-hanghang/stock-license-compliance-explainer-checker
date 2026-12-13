// Home: the permit desk. One compact serif title line, then the pale
// permit-card tool — inputs on the left half, the verdict landing on the right
// half — and below it the page's approved sections in their array order: what
// the checker asks, three worked outcomes with their verdict words leading,
// the boundaries beside them, who is behind it, the collapsed questions, and
// one action back to the tool.

import type { ReactNode } from "react";

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import LicenseChecker from "./LicenseChecker";
import { Markdown } from "./Markdown";
import { RULE_REVIEWED } from "../../lib/license-docs";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "../../lib/content";

/** The verdict words are the tool's own result words, from ui-strings: the call
 * key arrives lowercase from the copy's title ("… — proceed"). */
const CALL_KEYS = { proceed: true, verify: true, replace: true } as const;
type CallKey = keyof typeof CALL_KEYS;

/** The verdict word leads each example card: "… — proceed" splits into the
 * card's subject and its call, both as the copy wrote them. */
function callOf(title: string): { rest: string; call: CallKey | null } {
  const at = title.lastIndexOf("—");
  if (at > 0) {
    const call = title.slice(at + 1).trim().toLowerCase();
    if (call === "proceed" || call === "verify" || call === "replace")
      return { rest: title.slice(0, at).trim(), call };
  }
  return { rest: title, call: null };
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const s = strings.home;
  const CALL_WORDS: Record<CallKey, string> = {
    proceed: strings.tool.verdictProceed,
    verify: strings.tool.verdictVerify,
    replace: strings.tool.verdictReplace,
  };
  const sections: PageSection[] = content.sections ?? [];
  const nodes: ReactNode[] = [];
  const paired = new Set<string>();

  sections.forEach((section, index) => {
    if (paired.has(section.id)) return;
    if (section.id === "examples") {
      const next = sections[index + 1];
      const limits = next && next.id === "limits" ? next : null;
      if (limits) paired.add(limits.id);
      nodes.push(
        <div className="duo" key="examples-limits">
          <div className="duo-examples" id="examples">
            <h2>{section.title}</h2>
            {section.body ? (
              <div className="prose on-ground">
                <Markdown text={section.body} />
              </div>
            ) : null}
            <div className="outcome-grid">
              {(section.items ?? []).map((item) => {
                const { rest, call } = callOf(item.title);
                return (
                  <article className="outcome-card" key={item.title}>
                    {call ? <p className={`stamp-mini stamp-mini--${call}`}>{CALL_WORDS[call]}</p> : null}
                    <h3>
                      {rest.toLowerCase() === "istock image for a client website" ? (
                        <a href="/istock-license-client-website">istock image for a client website</a>
                      ) : rest}
                    </h3>
                    <div className="prose-sm">
                      <Markdown text={item.body} />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
          {limits ? (
            <aside className="duo-limits" id="limits">
              <h2>{limits.title}</h2>
              <div className="prose on-ground">
                <Markdown text={limits.body} />
              </div>
              <ul className="quiet-list">
                {(limits.items ?? []).map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <div className="prose-sm">
                      <Markdown text={item.body} />
                    </div>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </div>,
      );
      return;
    }
    nodes.push(
      <section className="doc-section on-ground" id={section.id === "checker" ? "checker-explainer" : section.id} key={section.id}>
        <div className="section-head">
          <h2>{section.title}</h2>
          <div className="prose">
            <Markdown text={section.body} />
          </div>
        </div>
      </section>,
    );
  });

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
        <div className="container home-body">{nodes}</div>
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
          <p className="closing-line">{s.closingLine}</p>
          <a className="cta-button" href="#checker">{s.backToTool}</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
