// The check-license engine: deterministic, in-browser rules over the providers'
// official license terms. Each rule cites the clause it rests on; no rule here is
// a clearance — the tool's whole vocabulary is Proceed with conditions, Verify, Replace.
//
// Sources (reviewed 2026-12-11):
// - Adobe Stock license terms: https://stock.adobe.com/license-terms
//   ("Editorial Use Only": no commercial use such as advertisements or marketing,
//   even under an Extended license, without prior written consent from the copyright
//   holder; credit line required; no modification beyond minor technical adjustments.
//   Standard license: no stand-alone distribution, 500,000-copy limit, no merchandise
//   whose primary value is the asset; web-post views are unlimited.)
// - iStock (Getty Images) license agreement: https://www.istockphoto.com/legal/license-agreement
//   (Section 4, "Who, besides me, can use the licensed content?": an employer or client
//   may use content the licensee bought only if the licensee had full legal authority
//   to bind them at purchase. Restricted uses include "No Use in Trademark or Logo"
//   outside a custom license; editorial-only content carries no releases and may not
//   be used commercially. iStock credit: "iStock.com/[artist member name]".)
// - Unsplash license: https://unsplash.com/license (commercial and personal use free;
//   no selling of unaltered copies without significant modification; no compiling into
//   a Unsplash-like service).
// - Pexels license: https://www.pexels.com/license/ (commercial and personal use free;
//   no selling of unaltered copies; no implying endorsement by people or brands shown;
//   identifiable people may not appear in a bad light).
// - Pixabay content license summary: https://pixabay.com/service/license-summary/
//   (free to use commercially; no selling unaltered copies; no implying endorsement;
//   no redistributing on other stock platforms).

export const RULE_REVIEWED = "2026-12-11";

export type ProviderId = "adobe" | "istock" | "unsplash" | "pexels" | "pixabay" | "other";
export type LicenseId = "standard" | "extended" | "unsplash" | "plus" | "pexels" | "pixabay" | "unknown";
export type EditorialId = "no" | "yes" | "unknown";
export type UseId = "article" | "ad" | "web" | "client" | "sale" | "stock" | "logo" | "other";
export type RightsId = "unknown" | "none" | "covered" | "absent";
export type ModificationId = "unknown" | "minor" | "major";
export type CompetitionId = "unknown" | "similar" | "different";
export type AuthorityId = "unknown" | "yes" | "no";
export type VersionId = "unknown" | "confirmed";
export type Verdict = "proceed" | "verify" | "replace";

export type CheckInput = {
  provider: ProviderId;
  license: LicenseId;
  editorial: EditorialId;
  use: UseId;
  rights: RightsId;
  modification: ModificationId;
  competition: CompetitionId;
  authority: AuthorityId;
  version: VersionId;
};

export type Citation = { label: string; url: string; clause: string };
export type Condition = { text: string; cite?: number };
export type CheckResult = {
  verdict: Verdict;
  headline: string;
  conditions: Condition[];
  missing: string[];
  citations: Citation[];
  reviewed: string;
  stale: boolean;
};

export type ProviderMeta = {
  id: ProviderId;
  name: string;
  licensePage: string;
  rulesLicense: LicenseId[];
  paid: boolean;
};

export const PROVIDERS: Record<Exclude<ProviderId, "other">, ProviderMeta> = {
  adobe: { id: "adobe", name: "Adobe Stock", licensePage: "https://stock.adobe.com/license-terms", rulesLicense: ["standard", "extended"], paid: true },
  istock: { id: "istock", name: "iStock", licensePage: "https://www.istockphoto.com/legal/license-agreement", rulesLicense: ["standard", "extended"], paid: true },
  unsplash: { id: "unsplash", name: "Unsplash", licensePage: "https://unsplash.com/license", rulesLicense: ["unsplash"], paid: false },
  pexels: { id: "pexels", name: "Pexels", licensePage: "https://www.pexels.com/license/", rulesLicense: ["pexels"], paid: false },
  pixabay: { id: "pixabay", name: "Pixabay", licensePage: "https://pixabay.com/service/license-summary/", rulesLicense: ["pixabay"], paid: false },
};

const ADOBE = "https://stock.adobe.com/license-terms";
const ISTOCK = "https://www.istockphoto.com/legal/license-agreement";
const UNSPLASH = "https://unsplash.com/license";
const PEXELS = "https://www.pexels.com/license/";
const PIXABAY = "https://pixabay.com/service/license-summary/";

function daysSince(date: string): number {
  const then = new Date(`${date}T00:00:00Z`).getTime();
  if (Number.isNaN(then)) return Infinity;
  return Math.floor((Date.now() - then) / 86_400_000);
}

const rank: Record<Verdict, number> = { proceed: 0, verify: 1, replace: 2 };

function cite(list: Citation[], found: Citation): number {
  const index = list.findIndex((c) => c.url === found.url && c.clause === found.clause);
  if (index >= 0) return index;
  list.push(found);
  return list.length - 1;
}

/** The ordered rules; the final verdict is the strongest one that fires. */
export function checkLicense(input: CheckInput, today: Date = new Date()): CheckResult {
  const citations: Citation[] = [];
  const conditions: Condition[] = [];
  const missing: string[] = [];
  // The strongest verdict that fires, kept as a rank number: a `let` verdict captured by `raise`
  // would stay narrowed to "proceed" at the reads below (TypeScript does not widen captured lets).
  let verdictRank = 0;
  const raise = (next: Verdict) => { if (rank[next] > verdictRank) verdictRank = rank[next]; };

  const stale = daysSince(RULE_REVIEWED) > 90;
  const providerMeta = input.provider !== "other" ? PROVIDERS[input.provider] : undefined;
  const paid = providerMeta?.paid ?? false;
  const freeProvider = input.provider === "unsplash" || input.provider === "pexels" || input.provider === "pixabay";
  const editorialUse = input.use === "ad" || input.use === "sale" || input.use === "stock" || input.use === "logo";

  // Rule 0 — a provider this rule set does not cover, or a license tier never named in the record.
  if (input.provider === "other") {
    raise("verify");
    missing.push("The provider's own license terms — this checker has no rule for that provider, so check its license page directly.");
  }
  if (input.license === "unknown") {
    raise("verify");
    missing.push("The license tier named in the purchase record — do not assume it from the subscription name.");
  }

  // Rule 1 — editorial-use-only content may never carry a commercial use.
  if (input.editorial === "yes") {
    if (input.provider === "adobe") {
      const adobeEditorial = { label: "Adobe Stock license terms — Editorial Use Only", url: ADOBE, clause: "Editorial-use-only content may not be used for commercial purposes such as advertisements, marketing or promotions — even under an Extended license — without prior written consent from the copyright holder." };
      if (editorialUse) {
        if (input.rights === "covered") {
          conditions.push({ text: "Keep the copyright holder's written consent with the project: it is the only thing that lifts the editorial-use restriction.", cite: cite(citations, adobeEditorial) });
        } else {
          raise("replace");
          missing.push("Prior written consent from the copyright holder — the one thing that allows commercial use of this image.");
        }
        conditions.push({ text: "Every use must carry the credit line shown on the asset page.", cite: cite(citations, adobeEditorial) });
        if (input.modification === "major") {
          raise("replace");
          conditions.push({ text: "Editorial content may not be modified beyond minor adjustments for technical quality — undo the planned changes or pick a different asset.", cite: cite(citations, adobeEditorial) });
        }
      } else {
        raise("verify");
        conditions.push({ text: "Keep the image editorial: no advertisement, marketing or promotion unless you hold written consent from the copyright holder.", cite: cite(citations, adobeEditorial) });
        conditions.push({ text: "Every use must carry the credit line shown on the asset page.", cite: cite(citations, adobeEditorial) });
        if (input.modification === "major") raise("replace");
      }
    } else if (input.provider === "istock") {
      const istockEditorial = { label: "iStock license agreement — Editorial-use-only content", url: ISTOCK, clause: "Editorial-use-only content may not be used for commercial purposes; it carries no model, property or trademark releases, and uses must credit \"iStock.com\" and the contributing artist." };
      if (editorialUse) {
        if (input.rights === "covered") {
          conditions.push({ text: "Keep the written permission on file with the project record; the editorial label alone never permits advertising.", cite: cite(citations, istockEditorial) });
        } else {
          raise("replace");
          missing.push("Written permission from the rights holder — editorial content carries no releases, so an advertising use needs permission of its own.");
        }
        conditions.push({ text: "Credit the image as \"iStock.com\" plus the artist's member name, exactly as the asset page shows.", cite: cite(citations, istockEditorial) });
      } else {
        raise("verify");
        conditions.push({ text: "Keep the image editorial: no commercial purpose, and no way to identify people, products or places without your own clearance.", cite: cite(citations, istockEditorial) });
        conditions.push({ text: "Credit the image as \"iStock.com\" plus the artist's member name, exactly as the asset page shows.", cite: cite(citations, istockEditorial) });
      }
    } else if (freeProvider) {
      const freePage = providerMeta!.licensePage;
      const freeEditorial = { label: `${providerMeta!.name} license — releases and endorsement`, url: freePage, clause: "The free license grants the copyright rights only; it does not provide model or property releases, and it does not permit implying endorsement by the people or brands shown." };
      if (editorialUse) {
        raise("verify");
        missing.push("Model or property releases for the people and places shown — free-license images come with none, and an advertising use normally needs them.");
      } else {
        raise("verify");
        conditions.push({ text: "Avoid depicting identifiable people or brands in a bad or misleading way; the license never covers that.", cite: cite(citations, freeEditorial) });
      }
    }
  } else if (input.editorial === "unknown") {
    raise("verify");
    missing.push("Whether the image carries an \"editorial use only\" label on its asset page — it changes everything about a commercial use.");
  }

  // Rule 2 — nothing may be redistributed as stock or sold as a stand-alone file.
  if (input.use === "stock") {
    raise("replace");
    const clause: Citation =
      input.provider === "adobe" ? { label: "Adobe Stock license terms — stand-alone files", url: ADOBE, clause: "You may not distribute the asset on its own, as a stock or wallpaper library, or in a way where its primary value is the asset itself." }
      : input.provider === "istock" ? { label: "iStock license agreement — Restricted uses", url: ISTOCK, clause: "Licensed content may not be distributed or made available as a stock or wallpaper service, or sold as a stand-alone file." }
      : { label: `${providerMeta?.name ?? "The provider"} license — redistribution`, url: providerMeta?.licensePage ?? UNSPLASH, clause: "You may not redistribute or sell the images as stock or wallpaper, unaltered or compiled." };
    conditions.push({ text: "The deliverable must be your own work that uses the image — never the image as a file someone downloads.", cite: cite(citations, clause) });
  } else if (input.use === "sale") {
    if (paid && input.license === "standard") {
      raise("replace");
      const clause: Citation = input.provider === "adobe"
        ? { label: "Adobe Stock license terms — Standard license", url: ADOBE, clause: "The Standard license does not cover merchandise or products whose primary value is the asset itself; an Extended license is the tier that considers it." }
        : { label: `${providerMeta!.name} license agreement — Restricted uses`, url: providerMeta!.licensePage, clause: "The standard license does not cover merchandise for resale or products whose primary value is the image; the extended tier is the one to check." };
      conditions.push({ text: "If the product stays and the image's primary value is the image itself, this needs the extended tier — check it on the license page before you quote the job.", cite: cite(citations, clause) });
    } else if (paid && input.license === "extended") {
      raise("verify");
      const clause: Citation = input.provider === "adobe"
        ? { label: "Adobe Stock license terms — Extended license", url: ADOBE, clause: "The Extended license summary is what decides merchandise and resale questions; confirm the planned product against it before delivery." }
        : { label: `${providerMeta!.name} license agreement — Extended license`, url: providerMeta!.licensePage, clause: "Confirm the planned resale product against the extended-license rights on the license page before delivery." };
      conditions.push({ text: "Match the physical product against the extended-license rights list on the license page, and keep a copy with the project record.", cite: cite(citations, clause) });
    } else if (freeProvider) {
      raise("replace");
      const clause: Citation = { label: `${providerMeta!.name} license — selling`, url: providerMeta!.licensePage, clause: "You may not sell unaltered copies of the images, or license them onward; the license covers work you build on, not the image as a product." };
      conditions.push({ text: "Your product must add your own substantial work on top of the image — the free license never licenses the image itself onward.", cite: cite(citations, clause) });
    }
  }

  // Rule 3 — no stock license makes the image a brand mark.
  if (input.use === "logo") {
    if (input.provider === "istock") {
      raise("replace");
      const clause: Citation = { label: "iStock license agreement — Restricted uses: No Use in Trademark or Logo", url: ISTOCK, clause: "Content may not be used in a logo, trademark or service mark outside a custom license purchased for that purpose." };
      conditions.push({ text: "Either drop the plan, or ask iStock for a custom license that names the brand use.", cite: cite(citations, clause) });
    } else if (input.provider === "adobe") {
      raise("verify");
      const clause: Citation = { label: "Adobe Stock license terms — trademark and logo restrictions", url: ADOBE, clause: "Adobe's license terms restrict using licensed assets in logos and trademarks; the license page and the full terms are what decide it." };
      conditions.push({ text: "Confirm the logo restriction for your tier on the license page before any brand use; most stock licenses do not cover it.", cite: cite(citations, clause) });
    } else if (freeProvider) {
      raise("verify");
      const clause: Citation = { label: `${providerMeta!.name} license — endorsement`, url: providerMeta!.licensePage, clause: "The license does not permit implying endorsement by the people or brands shown, and grants no trademark rights." };
      conditions.push({ text: "A brand mark built on a free-license photo implies endorsement and trademark rights the license never granted.", cite: cite(citations, clause) });
    } else {
      raise("verify");
      missing.push("The provider's written position on logo and trademark use, from its license page.");
    }
  }

  // Rule 4 — who the license actually covers when the work is for a client.
  if (input.use === "client") {
    if (paid) {
      const clause: Citation = input.provider === "istock"
        ? { label: "iStock license agreement — Section 4: Who, besides me, can use the licensed content?", url: ISTOCK, clause: "Your employer or client may use content you bought only if, at the time of purchase, you had full legal authority to bind them (such as being an employee or authorized agent). Otherwise the client must license the content itself." }
        : { label: `${providerMeta!.name} license terms — who the license covers`, url: providerMeta!.licensePage, clause: "The license belongs to the party named at purchase; work delivered to a client rests on that party being licensed, so establish the purchase authority and keep the record." };
      if (input.authority === "unknown") {
        raise("verify");
        conditions.push({ text: "Confirm the purchase authority the clause asks for: the license covers the client only if, at the time of purchase, the buyer had full legal authority to bind them.", cite: cite(citations, clause) });
        missing.push("Proof that the purchase was made on the client's behalf with authority to bind them — the clause asks for it at the time of purchase, not after delivery.");
      } else if (input.authority === "no") {
        raise("verify");
        conditions.push({ text: "Either the client licenses the image under its own account, or you re-purchase under an account that documents the client's authority — the purchase record is the evidence.", cite: cite(citations, clause) });
      } else {
        conditions.push({ text: "Keep the purchase record that names the purchasing party; it is the document the clause rests on.", cite: cite(citations, clause) });
      }
    } else if (freeProvider && input.competition === "similar") {
      raise("replace");
      const clause: Citation = input.provider === "unsplash"
        ? { label: "Unsplash license — competing services", url: UNSPLASH, clause: "You may not compile photos from Unsplash to replicate a service or product similar to Unsplash, or use its leading content in a competing service without significant modification of your own." }
        : { label: `${providerMeta!.name} license — redistribution and competing services`, url: providerMeta!.licensePage, clause: "You may not redistribute the images as stock, or compile them into a service similar to the provider's own." };
      conditions.push({ text: "A client service that serves this provider's own photos back to people competes with the provider and sits outside the license.", cite: cite(citations, clause) });
    }
  } else if (freeProvider && input.competition === "similar" && input.use !== "stock") {
    if (input.provider === "unsplash") {
      raise("verify");
      const clause: Citation = { label: "Unsplash license — competing services", url: UNSPLASH, clause: "You may not compile Unsplash photos to replicate a similar service, or use its leading content in a competing service without significant modification of your own." };
      conditions.push({ text: "Your own substantial modification is what takes the work outside the competing-service restriction.", cite: cite(citations, clause) });
    }
  }

  // Rule 5 — releases for people and places in commercial uses.
  if (input.use === "ad" && input.editorial !== "yes" && paid) {
    if (input.rights === "absent" || input.rights === "none") {
      raise("replace");
      const clause: Citation = input.provider === "adobe"
        ? { label: "Adobe Stock license terms — releases", url: ADOBE, clause: "Some assets carry model or property releases and some do not; the license grants copyright rights only and never the permissions themselves, so an advertising use needs documented releases." }
        : { label: `${providerMeta!.name} license agreement — releases`, url: providerMeta!.licensePage, clause: "The license grants copyright rights only; releases for identifiable people and property are not included, so an advertising use needs documented permissions." };
      conditions.push({ text: "Get the releases or permissions in writing before the campaign runs, or pick an asset that carries them.", cite: cite(citations, clause) });
    } else if (input.rights === "unknown") {
      raise("verify");
      missing.push("Model or property releases for the people, places and products shown — the license grants copyright rights only, never the permissions themselves.");
    } else {
      const clause: Citation = { label: `${providerMeta!.name} license terms`, url: providerMeta!.licensePage, clause: "Keep the releases and permissions with the campaign records; the license itself never grants them." };
      conditions.push({ text: "File the releases with the campaign record so they travel with the asset.", cite: cite(citations, clause) });
    }
  } else if (input.use === "ad" && freeProvider && input.rights !== "covered") {
    raise("verify");
    const clause: Citation = { label: `${providerMeta!.name} license — releases`, url: providerMeta!.licensePage, clause: "Free-license images come without model or property releases; an advertising use normally needs documented permissions for the people and places shown." };
    missing.push("Model or property releases for the people and places shown — free-license images come with none.");
    conditions.push({ text: "Check the asset page for release notes before the campaign depends on the image.", cite: cite(citations, clause) });
  }

  // Rule 6 — the one evidence that this asset is under the agreement the rules describe.
  if (input.version === "unknown" && input.provider !== "other") {
    raise("verify");
    missing.push("Confirmation of which version of the provider's agreement applies to this asset — check the purchase record or the asset page, then set \"Applicable agreement confirmed\".");
  }
  if (stale && input.version === "confirmed") {
    raise("verify");
    conditions.push({ text: `These rules were last reviewed on ${RULE_REVIEWED}; re-read the official terms on the provider's page before relying on them.` });
  }

  // Headline.
  const verdict: Verdict = verdictRank >= rank.replace ? "replace" : verdictRank >= rank.verify ? "verify" : "proceed";
  const name = providerMeta?.name ?? "that provider";
  const headline =
    verdict === "replace" ? `Replace this image before delivery — ${name}'s license does not allow the use as described.`
    : verdict === "verify" ? `Verify the missing facts with ${name} before you rely on this check.`
    : `Proceed with the conditions — nothing in ${name}'s rules blocks the use as described.`;

  if (!conditions.length && !missing.length && verdict === "proceed") {
    conditions.push({ text: "Keep the purchase record and this check's inputs with the deliverable." });
  }

  return { verdict, headline, conditions, missing, citations, reviewed: RULE_REVIEWED, stale };
}

/** The plain-text summary the tool offers to copy (a local, offline artifact). */
export function summaryText(input: CheckInput, result: CheckResult): string {
  const lines: string[] = [];
  lines.push(`Stock license check — ${new Date().toISOString().slice(0, 10)}`);
  lines.push(`Provider: ${input.provider !== "other" ? PROVIDERS[input.provider].name : "Other"}`);
  lines.push(`License: ${input.license} · Editorial: ${input.editorial} · Use: ${input.use}`);
  lines.push(`Rights: ${input.rights} · Changes: ${input.modification} · Service: ${input.competition} · Client authority: ${input.authority} · Agreement confirmed: ${input.version}`);
  lines.push("");
  lines.push(result.headline);
  if (result.conditions.length) {
    lines.push("");
    lines.push("Conditions that apply:");
    for (const condition of result.conditions) {
      const source = condition.cite !== undefined ? ` [${result.citations[condition.cite]?.label ?? ""}]` : "";
      lines.push(`- ${condition.text}${source}`);
    }
  }
  if (result.missing.length) {
    lines.push("");
    lines.push("Still missing:");
    for (const item of result.missing) lines.push(`- ${item}`);
  }
  if (result.citations.length) {
    lines.push("");
    lines.push("Cited clauses:");
    for (const citation of result.citations) lines.push(`- ${citation.label}: ${citation.url}`);
  }
  lines.push("");
  lines.push(`Rules reviewed ${result.reviewed} against the providers' official terms. Not legal advice.`);
  return lines.join("\n");
}
