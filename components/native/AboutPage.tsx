// About: who runs the checker and where its role ends. The method narrative
// reads as prose; the boundary and the operator sit side by side so the way to
// reach a person is visible with the limits, and the page ends on that pair.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import type { NativeRouteProps } from "./registry";

export default function AboutPage({ content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const byId = (id: string) => sections.find((section) => section.id === id);
  const result = byId("result");
  const scope = byId("scope");
  const operator = byId("operator");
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
          {result ? (
            <section className="doc-section" id={result.id}>
              <div className="section-head">
                <h2>{result.title}</h2>
                <div className="prose">
                  <Markdown text={result.body} />
                </div>
              </div>
            </section>
          ) : null}
          <div className="about-duo">
            {scope ? (
              <section className="item about-card" id={scope.id}>
                <h2>{scope.title}</h2>
                <div className="prose">
                  <Markdown text={scope.body} />
                </div>
              </section>
            ) : null}
            {operator ? (
              <section className="item about-card about-card--accent" id={operator.id}>
                <h2>{operator.title}</h2>
                <div className="prose">
                  <Markdown text={operator.body} />
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
