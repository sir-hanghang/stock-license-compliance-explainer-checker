// A section's own facts drawn as a definition table from the content's
// `table` block: the shared compare-table kit fed by JSON, so a long run of
// prose gets a landing element and the reader gets rows they can scan.

import type { PageTable } from "../../lib/content";
import { Markdown } from "./Markdown";

export function SectionTable({ table, tableClass, reviewedLabel }: { table: PageTable; tableClass?: string; reviewedLabel?: string }) {
  return (
    <figure className="ask-return">
      <div className="table-scroll" tabIndex={0} role="region" aria-label={table.caption ?? "Comparison table"}>
        <table className={`compare-table${tableClass ? ` ${tableClass}` : ""}`}>
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th scope="col" key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index}>
                {row.cells.map((cell, cellIndex) =>
                  cellIndex === 0 ? (
                    <th scope="row" key={cellIndex}><Markdown text={cell} /></th>
                  ) : (
                    <td key={cellIndex}><Markdown text={cell} /></td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt && reviewedLabel ? (
        <figcaption className="table-note">
          {reviewedLabel} <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </figcaption>
      ) : null}
    </figure>
  );
}
