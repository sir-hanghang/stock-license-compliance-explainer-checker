// A minimal, dependency-free PDF writer for the record export
// (GET /api/records/:id/export). Produces a valid single-font document:
// catalog, page tree, Helvetica regular + bold, one content stream per page,
// and a correct xref table. Text is ASCII-escaped and word-wrapped.

function escapePdf(text) {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function toAscii(text) {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00d7/g, "x")
    .replace(/[^\x20-\x7E]/g, "");
}

function wrapText(text, width) {
  const words = toAscii(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// blocks: [{ lines: [string], size?, bold?, gap?, width? }]
export function simplePdf(blocks) {
  const pageW = 612;
  const pageH = 792;
  const margin = 72;

  const pagesContent = [];
  let ops = [];
  let y = pageH - margin;
  const ensureRoom = (lh) => {
    if (y - lh < margin + 12) {
      pagesContent.push(ops);
      ops = [];
      y = pageH - margin;
    }
  };
  for (const block of blocks) {
    const size = block.size ?? 11;
    const bold = Boolean(block.bold);
    const lh = Math.round(size * 1.5);
    for (const raw of block.lines ?? []) {
      for (const line of wrapText(raw, block.width ?? (bold ? 80 : 96))) {
        ensureRoom(lh);
        ops.push(
          `BT /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${margin} ${y} Tm (${escapePdf(line)}) Tj ET`,
        );
        y -= lh;
      }
    }
    y -= block.gap ?? 8;
    if (y < margin + 60) ensureRoom(60);
  }
  if (ops.length) pagesContent.push(ops);
  if (!pagesContent.length) pagesContent.push(["BT /F1 11 Tf 1 0 0 1 72 720 Tm () Tj ET"]);

  const contents = pagesContent.map((pageOps) => pageOps.join("\n"));
  // Object numbering: 1 catalog, 2 pages tree, 3 F1, 4 F2, then per page:
  // page object (5 + 2i) and its content stream (6 + 2i).
  const objects = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pagesContent
    .map((_, i) => `${5 + i * 2} 0 R`)
    .join(" ")}] /Count ${pagesContent.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
  pagesContent.forEach((_, i) => {
    const pageObj = 5 + i * 2;
    const contentObj = pageObj + 1;
    objects[pageObj] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj} 0 R >>`;
    objects[contentObj] = { stream: contents[i] };
  });

  const encoder = new TextEncoder();
  const parts = [encoder.encode("%PDF-1.4\n")];
  let offset = parts[0].length;
  const offsets = [];
  const count = objects.length - 1;
  for (let n = 1; n <= count; n++) {
    offsets[n] = offset;
    const obj = objects[n];
    if (obj && typeof obj === "object" && obj.stream !== undefined) {
      const streamBytes = encoder.encode(obj.stream);
      const headText = `${n} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`;
      const head = encoder.encode(headText);
      const tail = encoder.encode("\nendstream\nendobj\n");
      parts.push(head, streamBytes, tail);
      offset += head.length + streamBytes.length + tail.length;
    } else {
      const bytes = encoder.encode(`${n} 0 obj\n${obj ?? "<< >>"}\nendobj\n`);
      parts.push(bytes);
      offset += bytes.length;
    }
  }

  const xrefOffset = offset;
  let xref = `xref\n0 ${count + 1}\n0000000000 65535 f \n`;
  for (let n = 1; n <= count; n++) {
    xref += `${String(offsets[n]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${count + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(encoder.encode(xref));

  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let position = 0;
  for (const part of parts) {
    result.set(part, position);
    position += part.length;
  }
  return result;
}
