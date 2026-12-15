// How license checks work: the method page. An editorial reading layout in
// the home's system — the title band and lede the other inner pages use,
// then every section as a heading rail beside a content column (the first
// section's column carries the code-drawn figure of the layered license
// sheets a check reads; the matching section's column carries it), and one
// action at the end into the checker on the
// home page. Sections render in content/methodology.json's array order.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { uiStringsFor } from "../../lib/ui-strings";
import { imageDerivatives } from "../../lib/images";
import type { NativeRouteProps } from "./registry";

// The layered license sheets: base license underneath, extended license,
// editorial restriction above, and on the top sheet the clause band that
// decides the planned use. The drawing itself ships as the pre-built asset
// public/images/rule-matching-diagram.png (the same geometry, baked at
// build time); the caption stays in the page's own type.
function SheetsFigure() {
  const derived = imageDerivatives("/images/rule-matching-diagram.png");
  const img = (
    <img
      src="/images/rule-matching-diagram.png"
      width={1120}
      height={760}
      loading="lazy"
      alt=""
    />
  );
  return (
    <figure className="method-figure">
      {derived ? (
        <picture>
          {derived.sources.map((source) => (
            <source key={source.type} type={source.type} srcSet={source.srcSet} />
          ))}
          {img}
        </picture>
      ) : (
        img
      )}
      <figcaption>
        The layers a check reads in order: base license, extended license,
        editorial restriction. The band on the top sheet is the clause that
        decides the planned use.
      </figcaption>
    </figure>
  );
}

export default function MethodologyPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const cta = content.ctas?.[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
          {content.heroText ? (
            <div className="section-head lede-band">
              <Markdown text={content.heroText} className="lede" />
            </div>
          ) : null}
          {(content.sections ?? []).map((section) => (
            <section className="doc-section doc-split" id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              <div className={`doc-body${section.id === "matching" ? " doc-body--split" : ""}`}>
                <div className="prose">
                  <Markdown text={section.body} />
                </div>
                {section.steps ? (
                  <ol className="steps-doc">
                    {section.steps.map((step) => (
                      <li key={step.title}>
                        <h3>{step.title}</h3>
                        <div className="prose">
                          <Markdown text={step.body} />
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : null}
                {section.id === "matching" ? <SheetsFigure /> : null}
              </div>
            </section>
          ))}
          {cta ? (
            <div className="method-close">
              <p>{strings.methodPage.closeLine}</p>
              <a className="cta-button" href={cta.href === "/" ? "/#checker" : cta.href}>
                {cta.label}
              </a>
            </div>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
