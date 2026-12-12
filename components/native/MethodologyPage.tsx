// How license checks work: the method page. An editorial reading layout in
// the home's system: the title band and lede with the approved calls to
// action, then every section as a heading rail beside a content column —
// the six steps as a reading grid with the sticky seal figure beside them,
// the verify cases as their own list, the hand-off section closing the
// reading, and the questions as a definition list at the end. Sections
// render in content/methodology.json's array order.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The layered license sheets: base license underneath, extended license,
// editorial restriction above, and on the top sheet the clause band that
// decides the planned use. Drawn from the tool's matching order, not a
// screenshot of anything.
function SheetsFigure({ sticky }: { sticky?: boolean }) {
  return (
    <figure className={`method-figure${sticky ? " method-figure--sticky" : ""}`}>
      <svg viewBox="0 0 560 380" aria-hidden="true" focusable="false">
        <g stroke="#d9e8e1" strokeWidth="1.5">
          <rect x="206" y="70" width="280" height="190" rx="10" fill="#f4f9f6" />
          <rect x="184" y="94" width="280" height="190" rx="10" fill="#eef6f2" />
          <rect x="162" y="118" width="280" height="190" rx="10" fill="#e7f1ec" />
        </g>
        <rect x="140" y="142" width="280" height="190" rx="10" fill="#ffffff" stroke="#d3e4dc" strokeWidth="1.5" />
        <g fill="#d7e8e0">
          <rect x="162" y="162" width="150" height="9" rx="4.5" />
          <rect x="162" y="177" width="210" height="9" rx="4.5" />
        </g>
        <rect x="152" y="198" width="256" height="46" rx="8" fill="var(--accent, #33b87e)" />
        <g fill="#ffffff" opacity="0.92">
          <rect x="170" y="210" width="190" height="9" rx="4.5" />
          <rect x="170" y="224" width="140" height="9" rx="4.5" />
        </g>
        <g fill="#d7e8e0">
          <rect x="162" y="258" width="230" height="9" rx="4.5" />
          <rect x="162" y="273" width="170" height="9" rx="4.5" />
          <rect x="162" y="300" width="120" height="9" rx="4.5" />
        </g>
      </svg>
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

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
          <div className="section-head lede-band method-lede">
            <Markdown text={content.heroText} className="lede" />
            {content.ctas?.length ? (
              <p className="cta-line">
                {content.ctas.map((cta) => (
                  <a key={cta.href} href={cta.href} className={cta.primary ? "cta-button" : undefined}>
                    {cta.label}
                  </a>
                ))}
              </p>
            ) : null}
          </div>
          {(content.sections ?? []).map((section, i) => (
            <section className="doc-section doc-split" id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              <div className={i === 1 ? "doc-body has-figure" : "doc-body"}>
                <div className="prose">
                  <Markdown text={section.body} />
                  {section.steps?.length ? (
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
                  {section.items?.length ? (
                    <ul className="steps-doc cases">
                      {section.items.map((item) => (
                        <li key={item.title}>
                          <h3>{item.title}</h3>
                          <div className="prose">
                            <Markdown text={item.body} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                {i === 1 ? <SheetsFigure sticky /> : null}
              </div>
            </section>
          ))}
          {content.faq?.length ? (
            <section className="doc-section method-faq" id="questions" aria-label={strings.doc.faqLabel}>
              <dl className="faq-list">
                {content.faq.map((entry) => (
                  <div className="faq-pair" key={entry.question}>
                    <dt>{entry.question}</dt>
                    <dd>
                      <Markdown text={entry.answer} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
