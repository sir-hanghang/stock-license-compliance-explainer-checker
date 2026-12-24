import { Faq } from "../Layout";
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
  "planned-use": "digital-ads",
};

export default function AdobeStockSocialMediaAdsPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const sections: PageSection[] = content.sections ?? [];
  const checker = sections.find((section) => section.id === "checker");
  const after = sections.filter(section => !["short-answer", "checker"].includes(section.id));

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <header id="short-answer" className="container">
          <h1>{content.h1}</h1>
          <div className="lede"><Markdown text={content.heroText ?? ""} /></div>
        </header>
        {checker && (
          <section className="tool-section" id="checker" aria-label={strings.tool.regionLabel}>
            <div className="container">
              <h2>{checker.title}</h2>
              <LicenseChecker
                strings={strings}
                preset={PRESET}
                socialAds
                example={{
                  values: { provider: "adobe-stock", license: "standard", editorial: "no", "planned-use": "digital-ads" },
                  notes: strings.tool.socialAdsExampleNotes,
                  credit: strings.tool.socialAdsExampleCredit,
                }}
              />
              {checker.body ? (
                <div className="prose"><Markdown text={checker.body} /></div>
              ) : null}
            </div>
          </section>
        )}
        <div className="container">
          {after.map(section => (
            <section className="doc-section doc-split" id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              <div className="doc-body">
                {section.body && <div className="prose"><Markdown text={section.body} /></div>}
                {section.table && <SectionTable table={section.table} />}
              </div>
            </section>
          ))}
          {content.faq?.length ? <Faq items={content.faq} /> : null}
        </div>
        {content.ctas?.length ? (
          <div className="container closing">
            <a className="cta-button" href={content.ctas[0].href}>{content.ctas[0].label}</a>
            {content.ctas.slice(1).map((cta) => (
              <p className="prose-sm" key={cta.href}>
                <a href={cta.href}>{cta.label}</a>
              </p>
            ))}
          </div>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
