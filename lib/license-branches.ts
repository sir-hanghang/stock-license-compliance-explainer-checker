// The rule set's branches: one per covered provider, plus the editorial mark
// that outranks every other answer. Each branch returns the headline, how far
// the call is raised, the conditions, what is still to confirm, and the cited
// clause — written from the providers' published license documents.

import {
  CLAUSES,
  editorialClauseFor,
  type CheckInput,
  type Citation,
  type Condition,
} from "./license-docs";

export type Branch = {
  headline: string;
  /** 0 keeps proceed; 1 raises to verify; 2 raises to replace. */
  rank: 0 | 1 | 2;
  conditions: Condition[];
  missing: string[];
  citations: Citation[];
};

function base(): { conditions: Condition[]; missing: string[]; citations: Citation[] } {
  return { conditions: [], missing: [], citations: [] };
}

/** The editorial mark: it can never back a commercial use, whatever the tier. */
export function editorialBranch(input: CheckInput, providerName: string, providerDoc: string, providerUrl: string): Branch {
  const out = base();
  out.citations.push({
    label: `${providerDoc} — Editorial Use Only`,
    clause: editorialClauseFor(input.provider) || "Content marked Editorial Use Only may be used only for newsworthy purposes and never commercially.",
    url: providerUrl,
  });
  const plannedUse = input["planned-use"];
  if (plannedUse === "blog" || plannedUse === "social-media") {
    return {
      ...out,
      rank: 1,
      headline: "Verify before publication: an editorial-only mark clears a blog or social post only when the post itself is editorial — describing, not promoting.",
      conditions: [
        ...out.conditions,
        {
          text: "If the post promotes a product, a service or the site itself, the use is commercial and the image cannot back it — swap in a commercially cleared image.",
        },
      ],
      missing: ["Written consent from the provider if any commercial use of the editorial image must stand."],
    };
  }
  return {
    ...out,
    rank: 2,
    headline:
      "Replace this image: it is marked editorial use only, and that restriction cannot back the commercial use described — buying a higher license tier does not lift the mark without the provider's consent.",
    conditions: [
      ...out.conditions,
      {
        text: "Editorial-only images run only in a newsworthy or public-interest context, with the credit line intact and minor edits only.",
      },
    ],
    missing: ["Written consent from the provider if any commercial use of the editorial image must stand."],
  };
}

/** Adobe Stock: standard tier limits, Extended for resale, custom license for marks. */
export function adobeBranch(input: CheckInput, socialAds = false): Branch {
  const out = base();
  const plannedUse = input["planned-use"];
  const standardClause = CLAUSES["adobe-stock"].standard;
  const recordLine =
    "Keep the purchase record with the asset page — it is your proof of a verified license if the use is ever questioned.";
  if (socialAds && plannedUse === "digital-ads" && (input.license === "standard" || input.license === "enhanced")) {
    const standard = input.license === "standard";
    return {
      ...out,
      rank: 1,
      headline: standard ? "Verify the ad placement under Standard before boosting." : "Verify whether your order names Enhanced or Extended before publishing.",
      conditions: [
        ...out.conditions,
        { text: standard
          ? "Social media website posts have no view limit. For mobile advertising and other audience-limited channels, check that the expected audience does not exceed 500,000 viewers."
          : "Enhanced and Extended both remove the Standard audience limit. They differ on resale rights. Match the exact license to the asset ID." },
        { text: "If the placement is unclear, ask Adobe how it classifies the delivery. Boosting alone does not mean you need a different license." },
        { text: recordLine },
      ],
      missing: [standard ? "Placement category and expected audience where applicable" : "Exact license on the order and covered ad placement"],
      citations: [{ label: "Adobe Stock license terms", clause: standard ? standardClause : "Enhanced and Extended licenses", url: "https://stock.adobe.com/license-terms" }],
    };
  }
  if (plannedUse === "logo-use") {
    out.citations.push({ label: `${providerDoc("Adobe Stock")} — restricted uses`, clause: standardClause, url: "https://stock.adobe.com/license-terms" });
    return {
      ...out,
      rank: 1,
      headline: "Verify before any brand use: Adobe Stock's terms do not cover logo or trademark use — this needs its own agreement with the provider.",
      conditions: [
        ...out.conditions,
        {
          text: "Ask Adobe Stock for a custom or indemnified license before the mark is filed or published; no standard tier clears it.",
        },
      ],
      missing: ["A written custom license, or a cleared alternative for the mark."],
    };
  }
  if (plannedUse === "merchandise" || plannedUse === "template-resale") {
    out.citations.push({ label: `${providerDoc("Adobe Stock")} — Extended license`, clause: standardClause, url: "https://stock.adobe.com/license-terms" });
    if (input.license === "enhanced") {
      return {
        ...out,
        rank: 0,
        headline: "Proceed: the Extended license covers merchandise and templates for resale.",
        conditions: [...out.conditions, { text: "Keep the receipt naming the Extended license with the product or template file." }],
        missing: [],
      };
    }
    return {
      ...out,
      rank: 1,
      headline:
        "Verify the license tier: merchandise and templates for resale sit outside Adobe Stock's Standard and Enhanced licenses — they need the Extended license.",
      conditions: [
        ...out.conditions,
        {
          text: "Confirm the receipt names the Extended license, or buy it before the product goes on sale; the answer here assumes the tier is confirmed.",
        },
      ],
      missing: ["Which license tier the purchase actually names (receipt or license certificate)."],
    };
  }
  if (plannedUse === "digital-ads") {
    out.citations.push({ label: `${providerDoc("Adobe Stock")} — Standard license`, clause: standardClause, url: "https://stock.adobe.com/license-terms" });
    return {
      ...out,
      rank: 0,
      headline: "Proceed: paid digital advertising sits inside Adobe Stock's standard license while the audience stays under the cap.",
      conditions: [
        ...out.conditions,
        {
          text: "Standard covers email and mobile advertising up to 500,000 expected viewers; the Enhanced license lifts the cap — confirm the expected audience before the campaign ships.",
        },
        { text: recordLine },
      ],
      missing: [],
    };
  }
  if (plannedUse === "print-ads") {
    out.citations.push({ label: `${providerDoc("Adobe Stock")} — Standard license`, clause: standardClause, url: "https://stock.adobe.com/license-terms" });
    return {
      ...out,
      rank: 0,
      headline: "Proceed: print advertising sits inside Adobe Stock's standard license while the print run stays under the cap.",
      conditions: [
        ...out.conditions,
        {
          text: "Standard covers physical reproduction up to 500,000 copies; the Enhanced license lifts the cap — confirm the print run before it goes to press.",
        },
        { text: recordLine },
      ],
      missing: [],
    };
  }
  out.citations.push({ label: `${providerDoc("Adobe Stock")} — Standard license`, clause: standardClause, url: "https://stock.adobe.com/license-terms" });
  return {
    ...out,
    rank: 0,
    headline: "Proceed: the use as described sits inside Adobe Stock's standard license.",
    conditions: [
      ...out.conditions,
      {
        text: "The standard license covers websites and social media posts with no view limit, verified against Adobe Stock's published license terms.",
      },
      { text: recordLine },
      {
        text: "The license reaches your employer or one named client through the transfer clause — deliver from an account that purchased the image.",
      },
    ],
    missing: [],
  };
}

function providerDoc(name: string): string {
  return name === "Adobe Stock" ? "Adobe Stock license terms" : name === "iStock" ? "iStock Content License Agreement" : `${name} license`;
}

/** iStock: the non-transferable rights clause governs client delivery. */
export function istockBranch(input: CheckInput): Branch {
  const out = base();
  const plannedUse = input["planned-use"];
  const url = "https://www.istockphoto.com/legal/license-agreement";
  const standardClause = CLAUSES.istock.standard;
  if (plannedUse === "company-website") {
    out.citations.push({
      label: `${providerDoc("iStock")} — transfer of rights`,
      clause:
        "The license is non-transferable, except that you may transfer the license to your client or employer if, at the time of purchase, you had full legal authority to bind that client or employer; otherwise the client must license the content itself.",
      url,
    });
    return {
      ...out,
      rank: 1,
      headline:
        "Verify the purchase authority before delivery: iStock rights are non-transferable, and the license reaches your client only when the purchase was made on behalf of a client or employer you had legal authority to bind.",
      conditions: [
        ...out.conditions,
        {
          text: "Confirm you bought on behalf of the client — as an employee or authorized agent with authority to bind; if not, the client must license the image itself before launch.",
        },
        { text: "Keep the receipt that names the licensed party with the handoff." },
      ],
      missing: ["Confirmation of the purchase authority (who bought, on whose behalf)."],
    };
  }
  if (plannedUse === "logo-use") {
    out.citations.push({ label: `${providerDoc("iStock")} — restricted uses`, clause: standardClause, url });
    return {
      ...out,
      rank: 1,
      headline: "Verify before any brand use: iStock restricts trademark and logo use — this needs the provider's own custom agreement.",
      conditions: [
        ...out.conditions,
        { text: "Ask iStock for a custom license before the mark is filed or published; no standard tier clears it." },
      ],
      missing: ["A written custom license, or a cleared alternative for the mark."],
    };
  }
  if (plannedUse === "merchandise" || plannedUse === "template-resale") {
    out.citations.push({ label: `${providerDoc("iStock")} — extended license`, clause: standardClause, url });
    if (input.license === "enhanced") {
      return {
        ...out,
        rank: 0,
        headline: "Proceed: the extended license covers items for resale and electronic templates.",
        conditions: [...out.conditions, { text: "Keep the receipt naming the extended license with the product or template file." }],
        missing: [],
      };
    }
    return {
      ...out,
      rank: 1,
      headline: "Verify the license tier: items for resale and electronic templates need iStock's extended license.",
      conditions: [
        ...out.conditions,
        { text: "Confirm the receipt names the extended license, or buy it before the product or template goes on sale." },
      ],
      missing: ["Which license tier the purchase actually names (receipt or license certificate)."],
    };
  }
  if (plannedUse === "print-ads") {
    out.citations.push({ label: `${providerDoc("iStock")} — standard license`, clause: standardClause, url });
    return {
      ...out,
      rank: 0,
      headline: "Proceed: print advertising sits inside iStock's standard license while the print run stays under the cap.",
      conditions: [
        ...out.conditions,
        {
          text: "The standard license covers print runs up to 500,000 physical prints; the extended license lifts the cap — confirm the print run.",
        },
        { text: "Keep the receipt that names the licensed party with the campaign file." },
      ],
      missing: [],
    };
  }
  out.citations.push({ label: `${providerDoc("iStock")} — standard license`, clause: standardClause, url });
  if (plannedUse === "digital-ads") {
    return {
      ...out,
      rank: 0,
      headline: "Proceed: the standard license covers this advertising use as described.",
      conditions: [
        ...out.conditions,
        {
          text: "Verified against the iStock Content License Agreement: the standard license covers advertising, marketing and social campaigns.",
        },
        { text: "Keep the receipt that names the licensed party with the campaign file." },
      ],
      missing: [],
    };
  }
  return {
    ...out,
    rank: 0,
    headline: "Proceed: the standard license covers this use as described.",
    conditions: [
      ...out.conditions,
      {
        text: "Verified against the iStock Content License Agreement: websites, blogs and social media posts are covered with no view limit.",
      },
      {
        text: "The rights are non-transferable: if the work is delivered to a client later, confirm the purchase was made on behalf of the client before delivery.",
      },
    ],
    missing: [],
  };
}

/** Unsplash and Pexels: free licenses with their own hard edges. */
export function freeBranch(input: CheckInput, providerName: string, providerDocName: string, providerUrl: string): Branch {
  const out = base();
  const plannedUse = input["planned-use"];
  const clause = CLAUSES[input.provider]?.standard ?? "";
  if (plannedUse === "merchandise" || plannedUse === "template-resale") {
    out.citations.push({ label: `${providerDocName} — what you cannot do`, clause, url: providerUrl });
    return {
      ...out,
      rank: 2,
      headline: `Replace this image: ${providerName}'s license prohibits selling the photo itself — placed on merchandise, it needs significant modification of your own work, or a paid license that covers resale.`,
      conditions: [
        ...out.conditions,
        {
          text: "A free-license photo can back a product only when your own significant modification is the substance of what is sold; otherwise license a paid asset that allows resale.",
        },
      ],
      missing: [],
    };
  }
  if (plannedUse === "logo-use") {
    out.citations.push({ label: `${providerDocName} — restricted uses`, clause, url: providerUrl });
    return {
      ...out,
      rank: 1,
      headline: "Verify before any brand use: the free license grants no trademark or logo rights — this needs a cleared asset or the provider's written permission.",
      conditions: [
        ...out.conditions,
        {
          text: "Free-license photos cannot be claimed as a trademark; license a cleared asset or ask the provider for permission before the mark is filed.",
        },
      ],
      missing: ["The provider's written permission, or a cleared asset for the mark."],
    };
  }
  if (plannedUse === "digital-ads" || plannedUse === "print-ads") {
    out.citations.push({ label: `${providerDocName} — releases`, clause, url: providerUrl });
    return {
      ...out,
      rank: 1,
      headline:
        "Verify the permissions: free-license photos come with no model or property releases, and advertising normally needs documented permissions for the people and places shown.",
      conditions: [
        ...out.conditions,
        {
          text: "Confirm the releases or the scene's clearance yourself, or swap in a released stock asset; keep the photo's page link with the campaign.",
        },
      ],
      missing: ["A model or property release for the people and places shown."],
    };
  }
  out.citations.push({ label: providerDocName, clause, url: providerUrl });
  return {
    ...out,
    rank: 0,
    headline: "Proceed: the free license covers this use as described.",
    conditions: [
      ...out.conditions,
      {
        text: `Verified against the ${providerDocName}: commercial use on websites, blogs and social posts is allowed, with attribution appreciated but not required.`,
      },
      {
        text: "There are no releases for the people shown: keep uses ordinary and non-sensitive, and keep the photo's page link with the project.",
      },
    ],
    missing: [],
  };
}
