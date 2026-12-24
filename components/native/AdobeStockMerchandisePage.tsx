// Landing variant: Adobe Stock license for merchandise (mug resale). The
// same editorial family as /istock-license-client-website/ — title band,
// lede band, doc-split sections in the content's array order — with the
// checker set into the flow where the copy promises it, pre-filled for this
// page's case (Adobe Stock, standard, merchandise for resale). The visitor
// can change every field.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import LicenseChecker, { type CheckerPreset } from "./LicenseChecker";
import { Markdown } from "./Markdown";
import { SectionTable } from "./SectionTable";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "../../lib/content";

const PRESET: CheckerPreset = {
  provider: "adobe-stock",
  license: "standard",
  editorial: "no",
  "planned-use": "merchandise",
};

export default function AdobeStockMerchandisePage({ content, config, route }: NativeRouteProps) {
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
          </div>
          {before.map(renderSection)}
        </div>
        {checker ? (
          <section className="tool-section" id="checker" aria-label={strings.tool.regionLabel}>
            <div className="container">
              <h2>{checker.title}</h2>
              <LicenseChecker strings={strings} preset={PRESET} />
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
        {content.heroText ? (
          <div className="container tool-follow">
            <Markdown text={content.heroText} className="lede" />
          </div>
        ) : null}
        <div className="container">
          {after.map(renderSection)}
          {route.lastModified ? (
            <p className="prose-sm">
              Last updated: <time dateTime={route.lastModified}>{route.lastModified}</time>
            </p>
          ) : null}
          {content.faq?.length ? (
            <section className="doc-section faq-block" aria-label="Questions about the Adobe Stock merchandise check">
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
          <section className="doc-section" aria-label="Related pages">
            <h2>Related pages</h2>
            <ul className="quiet-list">
              <li>
                <h3>
                  <a href="/istock-license-client-website/">iStock license for a client website</a>
                </h3>
                <div className="prose-sm">The same checker preset for the iStock side: a licensed image delivered on a client&apos;s website.</div>
              </li>
              <li>
                <h3>
                  <a href="/adobe-stock-license-social-media-ads/">Adobe Stock license for paid social media ads</a>
                </h3>
                <div className="prose-sm">Boosting a post or running paid Instagram and Facebook ads reads a different Standard condition — check it before you spend.</div>
              </li>
              <li>
                <h3>
                  <a href="/adobe-stock-license-for-selling-templates/">Adobe Stock license for selling templates</a>
                </h3>
                <div className="prose-sm">The photo inside an editable buyer file rather than on the goods: the template-resale check, with embedded-photo and placeholder-only delivery compared.</div>
              </li>
              <li>
                <h3>
                  <a href="/methodology/">How the check works</a>
                </h3>
                <div className="prose-sm">The rules the engine reads, in order, and where each clause comes from.</div>
              </li>
              <li>
                <h3>
                  <a href="/#checker">The full checker</a>
                </h3>
                <div className="prose-sm">Any provider, any license, any planned use — start from the tool itself.</div>
              </li>
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
