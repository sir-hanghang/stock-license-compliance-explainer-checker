// About: who runs this independent stock license checker, how it stays
// separate from the providers, what a check does and does not do, how the
// rules are kept current, and how corrections reach the owner. The sections
// come from content/about.json in the order the page promises.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import type { NativeRouteProps } from "./registry";

export default function AboutPage({ content, config }: NativeRouteProps) {
  const cta = content.ctas?.[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
          <div className="section-head lede-band about-lede">
            <Markdown text={content.heroText} className="lede" />
            {cta ? (
              <a className="cta-button" href={cta.href}>
                {cta.label}
              </a>
            ) : null}
          </div>
          {(content.sections ?? []).map((section) => (
            <section className="doc-section" id={section.id} key={section.id}>
              <div className="section-head">
                <h2>{section.title}</h2>
                <div className="prose">
                  <Markdown text={section.body} />
                </div>
              </div>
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
            </section>
          ))}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
