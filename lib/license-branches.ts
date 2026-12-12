// The branches the checker walks: the use/license combinations each
// "Getty Images'" not "Getty Images's"; "Unsplash's" keeps its spoken 's.
const pos = (name: string) => (/sh$/i.test(name) || !/s$/i.test(name) ? `${name}'s` : `${name}'`);


// result carries. Every headline states the verdict word first; every branch
// cites the clause it rests on. Only the branches whose terms this site has
// verified (Adobe Stock, iStock) may end in "proceed" — the rest end in
// "verify" or "replace", never a green light from an unverified source.

import { CLAUSES, PROVIDERS, type CheckInput, type Citation, type Condition, type Verdict } from "./license-docs";

export interface Branch {
  verdict: Verdict;
  headline: string;
  conditions: Condition[];
  missing: string[];
  citations: Citation[];
}

const c = (text: string): Condition => ({ text });

function cite(providerKey: string, section: string): Citation[] {
  const provider = CLAUSES[providerKey];
  const exact = provider?.[section];
  if (exact) return [exact];
  const fallback = provider?.standard;
  if (fallback) return [fallback];
  const info = PROVIDERS[providerKey];
  return [
    {
      label: info ? info.doc : "the provider's published terms",
      clause: "The provider's current published terms.",
      url: info ? info.url : "",
    },
  ];
}

const USE_WORD: Record<string, string> = {
  web: "a blog or website",
  social: "a social media post",
  ads: "paid advertising",
  print: "a print run",
  merch: "merchandise for sale",
  logo: "a logo or trademark",
  template: "a template for resale",
};

const INVOICE = c("Keep the invoice with the image ID alongside the licensed file.");

// ---- Editorial gate. Works for every provider: an editorial license or an
// "editorial use only" flag never backs a commercial layout, whatever tier
// was bought with it.
export function editorialBranch(input: CheckInput): Branch {
  const citations = cite(input.provider, "editorial");
  const commercial = ["ads", "merch", "logo", "template", "print"].includes(input.use);
  if (commercial) {
    return {
      verdict: "replace",
      headline: `Replace: an editorial image never backs ${USE_WORD[input.use]} — the “editorial use only” flag excludes commercial layouts whatever license was bought.`,
      conditions: [
        c("Editorial use demands the piece itself be news or commentary; the flag also caps modification at light cropping."),
      ],
      missing: ["A non-editorial image whose standard license matches the use"],
      citations,
    };
  }
  return {
    verdict: "verify",
    headline: `Verify: an editorial image clears ${USE_WORD[input.use]} only when the piece itself is editorial — a news report or commentary, not promotion.`,
    conditions: [c("Confirm the placement is non-commercial; add the credit line the file carries.")],
    missing: ["The editorial nature of the piece the image runs in"],
    citations,
  };
}

// ---- Adobe Stock: standard and extended tiers (stock.adobe.com/license-terms).
export function adobeBranch(input: CheckInput): Branch {
  const base = cite("adobe", input.license === "extended" ? "extended" : "standard");
  if (input.use === "logo") {
    return {
      verdict: "verify",
      headline:
        "Verify: no published Adobe Stock tier grants logo or trademark use — the route is written permission checked with Adobe before the mark ships.",
      conditions: [
        c("Adobe's stock terms exclude logo and trademark use; a custom agreement in writing is the only covered path."),
      ],
      missing: ["Written permission from Adobe naming the mark"],
      citations: base,
    };
  }
  if (input.use === "merch" || input.use === "template") {
    if (input.license !== "extended") {
      return {
        verdict: "replace",
        headline: `Replace: the Adobe Stock Standard license does not cover ${USE_WORD[input.use]} — the Extended license does.`,
        conditions: [
          c("The Extended license covers products for resale whose main value lies in the asset itself — keep the invoice naming it."),
        ],
        missing: ["The Extended license, or an image licensed for resale"],
        citations: [cite("adobe", "extended")[0]],
      };
    }
    return {
      verdict: "proceed",
      headline: `Proceed: the Adobe Stock Extended license covers ${USE_WORD[input.use]} where the product's main value lies in the asset — keep the invoice with the image ID.`,
      conditions: [
        c("The Extended license does not allow distributing the stand-alone file; the asset ships inside your product only."),
      ],
      missing: ["The invoice naming the Extended license"],
      citations: base,
    };
  }
  if (input.license === "extended") {
    return {
      verdict: "proceed",
      headline: `Proceed: the Adobe Stock Extended license covers ${USE_WORD[input.use]} with the 500,000 copy and viewer caps lifted.`,
      conditions: [INVOICE],
      missing: [],
      citations: base,
    };
  }
  const capNote =
    input.use === "print"
      ? c("The Standard license covers a print run up to 500,000 copies — keep the total run at or under the cap.")
      : input.use === "ads"
        ? c("Email marketing, mobile advertising and broadcast need the expected viewers under 500,000 — larger buys take the Extended license.")
        : c("Web and social distribution carry no view limit under the Standard license.");
  return {
    verdict: "proceed",
    headline: `Proceed: the Adobe Stock Standard license covers ${USE_WORD[input.use]}.`,
    conditions: [capNote, INVOICE],
    missing: [],
    citations: base,
  };
}

// ---- iStock (Getty Images): standard and extended tiers
// (istockphoto.com/legal/license-agreement).
export function istockBranch(input: CheckInput): Branch {
  const base = cite("istock", input.license === "extended" ? "extended" : "standard");
  if (input.use === "logo") {
    return {
      verdict: "verify",
      headline:
        "Verify: the iStock agreement excludes logo or trademark use in every tier unless a custom license is bought — check the custom route with iStock before the mark ships.",
      conditions: [
        c("A custom license naming the mark is the only covered path; extended licenses do not lift this restriction."),
      ],
      missing: ["A custom iStock license naming the mark"],
      citations: base,
    };
  }
  if (input.use === "merch" || input.use === "template") {
    if (input.license !== "extended") {
      return {
        verdict: "replace",
        headline: `Replace: the iStock standard license does not cover ${USE_WORD[input.use]} — the Extended license does.`,
        conditions: [
          c("The Extended license caps resale items by type: 100,000 cards and stationery, 10,000 posters and mugs, 2,000 apparel or toy items; electronic products and templates are unlimited."),
        ],
        missing: ["The Extended license, or an image licensed for resale"],
        citations: [cite("istock", "extended")[0]],
      };
    }
    return {
      verdict: "proceed",
      headline: `Proceed: the iStock Extended license covers ${USE_WORD[input.use]} — keep the run inside the agreement's per-type resale caps.`,
      conditions: [
        c("Resale caps run per product type: 100,000 cards and stationery, 10,000 posters and mugs, 2,000 apparel, toys and framed art; electronic products and templates are unlimited."),
      ],
      missing: ["The invoice naming the Extended license"],
      citations: base,
    };
  }
  if (input.license === "extended") {
    return {
      verdict: "proceed",
      headline: `Proceed: the iStock Extended license covers ${USE_WORD[input.use]} with the print-run cap lifted.`,
      conditions: [INVOICE],
      missing: [],
      citations: base,
    };
  }
  const capNote =
    input.use === "print"
      ? c("The standard license covers a print run up to 500,000 physical copies — keep the total run at or under the cap.")
      : input.use === "ads"
        ? c("Advertising is covered under the standard license; iStock's 500,000 cap applies to print runs, not digital distribution.")
        : c("Web and social projects are unlimited under the standard license.");
  return {
    verdict: "proceed",
    headline: `Proceed: the iStock standard license covers ${USE_WORD[input.use]}.`,
    conditions: [capNote, INVOICE],
    missing: [],
    citations: base,
  };
}

// ---- Providers this checker has not verified: never a proceed. The published
// structure still rules out clear exclusions, and the honest answer for the
// rest is "verify against the provider's own terms" (owner decision, 2026-12-11).
export function uncoveredBranch(input: CheckInput): Branch {
  const info = PROVIDERS[input.provider];
  const name = info ? info.name : "The provider";
  const base = cite(input.provider, input.license === "extended" ? "extended" : "standard");
  const guard = c(
    `${pos(name)} verdict here rests on its published structure, not a verified clause — this site re-checks Adobe Stock and iStock on a 30-day cycle.`,
  );
  if (input.use === "logo") {
    return {
      verdict: "replace",
      headline: `Replace: ${pos(name)} published terms exclude logo and trademark use — build the mark from original work or a custom license.`,
      conditions: [guard],
      missing: ["Original mark artwork, or a custom license naming the mark"],
      citations: base,
    };
  }
  if (input.use === "merch" || input.use === "template") {
    if (input.provider === "unsplash") {
      return {
        verdict: "replace",
        headline:
          "Replace: the Unsplash license does not cover merchandise for sale — photos cannot be sold without significant modification, so license a stock image whose terms name merchandise.",
        conditions: [guard],
        missing: ["A licensed image whose terms cover resale items"],
        citations: base,
      };
    }
    return {
      verdict: "replace",
      headline: `Replace: ${name}'s standard license does not cover ${USE_WORD[input.use]} — the provider's extended tier does, and its exact clauses are not verified here.`,
      conditions: [guard],
      missing: ["The provider's extended license, or an image licensed for resale"],
      citations: base,
    };
  }
  return {
    verdict: "verify",
    headline: `Verify: ${pos(name)} published structure likely covers ${USE_WORD[input.use]}, but this checker maintains verified rules for Adobe Stock and iStock only — read the current terms before relying on them.`,
    conditions: [guard],
    missing: [`The current ${name} terms for ${USE_WORD[input.use]}`],
    citations: base,
  };
}
