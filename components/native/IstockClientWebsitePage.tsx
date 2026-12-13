// Landing variant: iStock license for a client website. Same editorial
// family as /methodology/ — title band, lede band, doc-split sections in the
// content's array order — with the checker set into the flow where the copy
// promises it, pre-filled for this page's case (iStock, standard, delivered
// on a client website). The visitor can change every field.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import LicenseChecker, { type CheckerPreset } from "./LicenseChecker";
import { Markdown } from "./Markdown";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "../../lib/content";

const PRESET: CheckerPreset = {
  provider: "istock",
  editorial: "commercial",
  use: "web-social",
};

export default function IstocClientWebsitePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const sections: PageSection[] = content.sections ?? [];
  const checker = sections.find((section) => section.id === "checker");
  const before = checker ? sections.slice(0, sections.indexOf(checker)) : sections;
  const after = checker ? sections.slice(sections.indexOf(checker) + 1) : [];

  const renderSection = (section: PageSection) => (
    <section className="doc-section doc-split" id={section.id} key={section.id}>
      <h2>{section.title}</h2>
      <div className="doc-body">
        {section.body ? (
          <div className="prose">
            <Markdown text={section.body} />
          </div>
        ) : null}
        {section.items && section.items.length > 0 ? (
          <ol className="steps-doc">
            {section.items.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <div className="prose">
                  <Markdown text={item.body} />
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </section>
  );

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
            <div id="checker" className="tool-section"><LicenseChecker strings={strings} preset={PRESET} /></div>
          </div>
          {content.heroText ? (
            <div className="section-head lede-band">
              <Markdown text={content.heroText} className="lede" />
            </div>
          ) : null}
          {before.map(renderSection)}
        </div>
        {checker ? (
          <section className="tool-section" id="checker-explainer">
            <div className="container">
              <h2>{checker.title}</h2>
              
              <div className="prose">
                <Markdown text={checker.body} />
              </div>
              <ul className="quiet-list">
                {(checker.items ?? []).map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <div className="prose-sm">
                      <Markdown text={item.body} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
        <div className="container">
          {after.map(renderSection)}
          {content.faq?.length ? (
            <section className="doc-section faq-block" aria-label="Questions about the iStock client-website check">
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
          <div className="closing">
            <p className="closing-line">{strings.closingLine}</p>
            <a className="cta-button" href="#checker">{strings.backToTool}</a>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
