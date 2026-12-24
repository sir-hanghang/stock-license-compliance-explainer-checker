// Landing variant: iStock license for a client website. Same editorial
// family as /methodology/ — title band, lede band, doc-split sections in the
// content's array order — with the checker set into the flow where the copy
// promises it, pre-filled for this page's case (iStock, standard, delivered
// on a client website). The visitor can change every field.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import LicenseChecker, { type CheckerPreset } from "./LicenseChecker";
import { Markdown } from "./Markdown";
import { SectionTable } from "./SectionTable";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "../../lib/content";

const PRESET = {
  provider: "istock",
  license: "standard",
  editorial: "no",
  "planned-use": "company-website",
} satisfies CheckerPreset;

export default function IstocClientWebsitePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const sections: PageSection[] = content.sections ?? [];
  const checker = sections.find((section) => section.id === "checker");
  const after = checker ? sections.filter((section) => section.id !== "checker") : sections;

  const renderSection = (section: PageSection) => (
    <section className="doc-section doc-split" id={section.id} key={section.id}>
      <h2 id={section.anchors?.[0]}>{section.title}</h2>
      <div className="doc-body">
        {section.body ? (
          <div className="prose">
            <Markdown text={section.body} />
          </div>
        ) : null}
        {section.table ? (
          <SectionTable table={section.table} />
        ) : section.items && section.items.length > 0 ? (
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
            {content.dateModified ? (
              <p className="reviewed-line">
                {strings.rulesUpdated} <time dateTime={content.dateModified}>{content.dateModified}</time>
              </p>
            ) : null}
          </div>
        </div>
        <section className="tool-section" id="checker" aria-label={strings.tool.regionLabel}>
            <div className="container">
              {checker ? <h2 id="commercial-use">{checker.title}</h2> : null}
              <LicenseChecker
                strings={strings}
                preset={PRESET}
                example={{
                  values: PRESET,
                  notes: "Use an iStock photo as the banner on my café client’s homepage.",
                  credit: "Example: an iStock photo for a café client’s homepage.",
                }}
              />
              {checker?.body ? (
                <div className="prose">
                  <Markdown text={checker.body} />
                </div>
              ) : null}
              {checker?.items?.length ? (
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
              ) : null}
            </div>
        </section>
        {content.heroText ? (
          <div className="container tool-follow">
            <Markdown text={content.heroText} className="lede" />
          </div>
        ) : null}
        <div className="container">
          {after.map(renderSection)}
          <section className="doc-section" aria-label="Related pages">
            <h2>Related pages</h2>
            <ul className="quiet-list">
              <li>
                <h3>
                  <a href="/adobe-stock-license-for-merchandise/">Adobe Stock license for merchandise</a>
                </h3>
                <div className="prose-sm">The same preset for the Adobe Stock side: whether standard, enhanced or extended covers a mug for resale, and what an editorial-only mark changes.</div>
              </li>
              <li>
                <h3>
                  <a href="/adobe-stock-license-social-media-ads/">Adobe Stock license for paid social media ads</a>
                </h3>
                <div className="prose-sm">Boosting a post or running paid Instagram and Facebook ads reads a different Standard condition — check it before you spend.</div>
              </li>
            </ul>
          </section>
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
          {content.closing ? (
            <section className="doc-section">
              <div className="closing">
                <h2>{content.closing.title}</h2>
                <a className="cta-button" href="#checker">{content.closing.label}</a>
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
