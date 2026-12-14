// The policy-document layout the four legal pages share: the policy as a
// document sheet in the site's system, with an on-this-page index beside the
// longer ones on desktop. Each policy page renders its own approved copy
// through this component in its own file.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { SectionTable } from "./SectionTable";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export function DocPage({ content, config, withAside }: NativeRouteProps & { withAside?: boolean }) {
  const strings = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const aside = withAside === true && sections.length > 3;

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className={`doc-grid${aside ? " has-aside" : ""}`}>
            {aside ? (
              <nav className="doc-aside" aria-label={strings.doc.onThisPage}>
                <p className="doc-aside-title">{strings.doc.onThisPage}</p>
                {sections.map((section) => (
                  <a key={section.id} href={`#${section.id}`}>
                    {section.title}
                  </a>
                ))}
              </nav>
            ) : null}
            <article className="doc-sheet">
              <h1 className="doc-title">{content.h1}</h1>
              <Markdown text={content.heroText} className="doc-lede" />
              {sections.map((section) => (
                <section className="doc-section" id={section.id} key={section.id}>
                  <h2>{section.title}</h2>
                  <div className="prose">
                    <Markdown text={section.body} />
                  </div>
                  {section.table ? <SectionTable table={section.table} /> : null}
                </section>
              ))}
            </article>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
