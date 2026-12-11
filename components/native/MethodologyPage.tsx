// How checks work: the method page. Its steps carry the verdict colours the
// tool's result uses (Replace, Verify, Proceed), so the guide reads as the
// same system as the tool. The copy's own links hand the reader to the cited
// provider pages, back to the checker and to contact.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import type { NativeRouteProps } from "./registry";

export default function MethodologyPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
          <div className="section-head lede-band">
            <Markdown text={content.heroText} className="lede" />
          </div>
          {(content.sections ?? []).map((section) => (
            <section className="doc-section" id={section.id} key={section.id}>
              <div className="section-head">
                <h2>{section.title}</h2>
                <div className="prose">
                  <Markdown text={section.body} />
                </div>
              </div>
              <ol className={`steps-doc${section.id === "matching" ? " step-doc--verdict" : ""}`}>
                {(section.items ?? []).map((step) => (
                  <li key={step.title}>
                    <h3>{step.title}</h3>
                    <div className="prose">
                      <Markdown text={step.body} />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
