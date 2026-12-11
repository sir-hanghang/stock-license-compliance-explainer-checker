// About: who runs this independent stock license checker, how it stays
// separate from the providers, what a check does and does not do. An
// editorial reading layout: the title band sits at the container edge and
// every section is a heading rail beside a content column, so the page
// reads as one document at desktop width. Sections render in
// content/about.json's array order; each keeps its id as the anchor.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import type { NativeRouteProps } from "./registry";

function toolHref(href: string): string {
  // The checker itself lives at the top of the home page; a call to action
  // into it lands there, not above it.
  return href === "/" ? "/#checker" : href;
}

export default function AboutPage({ content, config }: NativeRouteProps) {
  const cta = content.ctas?.[0];

  const ctaLink = cta ? (
    <a className="cta-button" href={toolHref(cta.href)}>
      {cta.label}
    </a>
  ) : null;

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
            {!content.heroText ? <div className="about-cta">{ctaLink}</div> : null}
          </div>
          {content.heroText ? (
            <div className="section-head lede-band about-lede">
              <Markdown text={content.heroText} className="lede" />
              {ctaLink}
            </div>
          ) : null}
          {(content.sections ?? []).map((section) => (
            <section className="doc-section doc-split" id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              <div className="doc-body">
                <div className="prose">
                  <Markdown text={section.body} />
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
              </div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
