// Tool variant: Adobe Stock license for selling editable invitation
// templates. The same editorial family as /adobe-stock-license-for-merchandise/
// and /adobe-stock-license-social-media-ads/ — title band, lede band,
// doc-split sections in the content's array order — with the checker set into
// the flow where the copy promises it, pre-filled for this page's case
// (Adobe Stock, standard, template for resale). The visitor can change every
// field. The two-packages gallery renders as equal-width Cards.

import { Cards, Faq } from "../Layout";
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
  "planned-use": "template-resale",
};

// Sections whose items are a gallery: rendered as equal-width Cards.
const GALLERY_IDS = ["two-packages"];

export default function AdobeStockSellingTemplatesPage({ content, config, route }: NativeRouteProps) {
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
        ) : GALLERY_IDS.includes(section.id) && section.items && section.items.length > 0 ? (
          <Cards>
            {section.items.map((item) => (
              <article className="item" key={item.title}>
                <h3>{item.title}</h3>
                <div className="prose-sm">
                  <Markdown text={item.body} />
                </div>
              </article>
            ))}
          </Cards>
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
          {content.faq?.length ? <Faq items={content.faq} /> : null}
          <section className="doc-section" aria-label="Related pages">
            <h2>Related pages</h2>
            <ul className="quiet-list">
              <li>
                <h3>
                  <a href="/adobe-stock-license-for-merchandise/">Adobe Stock license for merchandise</a>
                </h3>
                <div className="prose-sm">The photo on physical goods rather than inside a buyer file — the merchandise fork of the same question.</div>
              </li>
              <li>
                <h3>
                  <a href="/adobe-stock-license-social-media-ads/">Adobe Stock license for paid social media ads</a>
                </h3>
                <div className="prose-sm">The same photo in paid placements: a different Standard condition, checked before you spend.</div>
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
