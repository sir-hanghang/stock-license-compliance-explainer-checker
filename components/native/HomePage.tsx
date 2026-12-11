// The home page: the check-license tool first — the h1 above it, the intro
// and the checker section's notes below it — then the worked examples, the
// limits, and the way back to the tool. Every word comes from
// content/home.json (frozen copy), rendered in the array's order.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import LicenseChecker from "./LicenseChecker";
import Markdown from "./Markdown";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";

function SectionItems({ items }: { items?: { title: string; body: string }[] }) {
  const list = items ?? [];
  return (
    <div className="items-grid">
      {list.map((item, index) => (
        <div className="item" key={index}>
          <h3>{item.title}</h3>
          <Markdown text={item.body} />
        </div>
      ))}
    </div>
  );
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const sections: PageSection[] = Array.isArray(content.sections) ? content.sections : [];
  const checker = sections.find((section) => section.id === "checker");
  const rest = checker ? sections.filter((section) => section !== checker) : sections;

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
        </div>

        <section id="checker" className="tool-section" aria-label={strings.tool.regionLabel}>
          <div className="container">
            <LicenseChecker strings={strings} />
            <div className="tool-follow">
              <Markdown className="lede tool-intro" text={content.heroText ?? ""} />
              <p className="cta-line">
                {(content.ctas ?? []).map((cta) => (
                  <a key={cta.href} href={cta.href}>
                    {cta.label}
                  </a>
                ))}
              </p>
            </div>
            {checker ? (
              <div className="checker-notes">
                <h2>{checker.title}</h2>
                <Markdown className="prose" text={checker.body ?? ""} />
                {checker.items?.length ? <SectionItems items={checker.items} /> : null}
              </div>
            ) : null}
          </div>
        </section>

        {rest.map((section, index) => {
          const closing = section.id === "check-next";
          return (
            <section
              key={section.id ?? index}
              id={section.id ?? undefined}
              className={closing ? "section closing" : index % 2 === 0 ? "section band-alt" : "section"}
            >
              <div className="container">
                <h2>{section.title}</h2>
                <Markdown className="prose" text={section.body ?? ""} />
                {section.items?.length ? <SectionItems items={section.items} /> : null}
              </div>
            </section>
          );
        })}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
