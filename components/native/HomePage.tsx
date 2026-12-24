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

const CALL_WORDS: Record<string, string> = { proceed: "Proceed", verify: "Verify", replace: "Replace" };

/** The verdict word leads each example card: "… — proceed" splits into the
 * card's subject and its call, both as the copy wrote them. */
function callOf(title: string): { rest: string; call: string | null } {
  const at = title.lastIndexOf("—");
  if (at > 0) {
    const call = title.slice(at + 1).trim().toLowerCase();
    if (call in CALL_WORDS) return { rest: title.slice(0, at).trim(), call };
  }
  return { rest: title, call: null };
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const s = strings.home;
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
            <figure className="ask-return">
              <div className="table-scroll">
                <table className="compare-table">
                  <thead>
                    <tr><th scope="col">The check</th><th scope="col">The outcome</th></tr>
                  </thead>
                  <tbody>
                    <tr><th scope="row">A social post on a Standard license</th><td><span className="stamp-mini stamp-mini--proceed">Proceed</span> — ordinary posting is covered by the license itself</td></tr>
                    <tr><th scope="row">An editorial-only image in a campaign</th><td><span className="stamp-mini stamp-mini--replace">Replace</span> — no license tier lifts the editorial-only restriction</td></tr>
                    <tr><th scope="row">An iStock image delivered on a client website</th><td><span className="stamp-mini stamp-mini--verify">Verify</span> — confirm what the non-transferable rights let the handoff carry</td></tr>
                  </tbody>
                </table>
              </div>
            </figure>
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
              <figure className="ask-return">
                <div className="table-scroll">
                  <table className="compare-table">
                    <thead>
                      <tr><th scope="col">The boundary</th><th scope="col">What a check does instead</th></tr>
                    </thead>
                    <tbody>
                      {(limits.items ?? []).map((item) => (
                        <tr key={item.title}>
                          <th scope="row">{item.title}</th>
                          <td><Markdown text={item.body} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </figure>
            </aside>
          ) : null}
        </div>,
      );
      return;
    }
    nodes.push(
      section.id === "checker" ? (
        <div className="duo" key={section.id}>
          <div className="duo-examples" id="checker-explainer">
            <h2>{section.title}</h2>
            <div className="prose on-ground">
              <Markdown text={section.body} />
            </div>
          </div>
          <aside className="duo-limits">
            <figure className="ask-return">
              <div className="table-scroll">
                <table className="compare-table">
                  <thead>
                    <tr><th scope="col">The checker asks</th><th scope="col">What you enter</th></tr>
                  </thead>
                  <tbody>
                    <tr><th scope="row">Provider</th><td>Adobe Stock or iStock — the matching terms load for the one you pick</td></tr>
                    <tr><th scope="row">License on the image</th><td>The license name on the download page or receipt</td></tr>
                    <tr><th scope="row">Editorial use only?</th><td>Whether the image is marked editorial</td></tr>
                    <tr><th scope="row">Planned use</th><td>A social media ad, a client website, merchandise for resale, …</td></tr>
                  </tbody>
                </table>
              </div>
              <div className="table-scroll">
                <table className="compare-table">
                  <thead>
                    <tr><th scope="col">It returns</th><th scope="col">What that means</th></tr>
                  </thead>
                  <tbody>
                    <tr><th scope="row">Proceed</th><td>The license covers this use — the clause behind it is cited</td></tr>
                    <tr><th scope="row">Replace</th><td>This image cannot back the use — swap it or clear it with the provider first</td></tr>
                    <tr><th scope="row">Verify</th><td>A condition decides — the checker lists exactly what to confirm before you publish</td></tr>
                  </tbody>
                </table>
              </div>
            </figure>
          </aside>
        </div>
      ) : (
        <section className="doc-section on-ground" id={section.id} key={section.id}>
          <div className="section-head">
            <h2>{section.title}</h2>
            <div className="prose">
              <Markdown text={section.body} />
            </div>
          </div>
        </section>
      ),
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
          <p className="closing-line">One more image to clear before the client sees it? The checker waits at the top of this page.</p>
          <a className="cta-button" href="#checker">{s.backToTool}</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
