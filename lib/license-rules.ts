// The dispatcher: walk the input through the branches, then fold in the known
// conditions. A check is a reading of published terms, not legal advice; the
// verdict word says what to do next, the clauses say what it rests on.
//
//   proceed  the published terms cover the use as described
//   verify   covered in principle but gated on something the checker cannot
//            see from here (a release, a disclaimer, unverified terms)
//   replace  the use is excluded — a different license or image is the route

import { CheckInput, CheckResult, PROVIDERS, RULE_REVIEWED } from "./license-docs";
import { adobeBranch, Branch, editorialBranch, istockBranch, uncoveredBranch } from "./license-branches";

export type { CheckInput, CheckResult, Verdict } from "./license-docs";

function toResult(branch: Branch): CheckResult {
  return { ...branch, reviewed: RULE_REVIEWED, stale: false };
}

// Large distribution: the 500,000 caps are hard numbers in the published
// terms, so a standard tier over them is a replace, not a warn.
function applyLarge(result: CheckResult, input: CheckInput): CheckResult {
  if (input.conditions !== "large") return result;
  if (result.verdict === "replace") return result;
  const perTypeResale = (input.use === "merch" || input.use === "template") && input.provider === "istock" && input.license === "extended";
  const cappedStandard =
    input.license === "standard" &&
    (input.use === "print" || (input.use === "ads" && input.provider === "adobe") || (input.use === "template" && input.provider === "adobe"));
  if (perTypeResale || cappedStandard) {
    return {
      ...result,
      verdict: "replace",
      headline: perTypeResale
        ? "Replace: a run this size passes the Extended license's per-type resale caps — the agreement tops out at 100,000 resale items of any one type."
        : "Replace: a distribution this size passes the standard license's 500,000 cap — the Extended license lifts it.",
      conditions: [
        ...result.conditions,
        { text: "The cap is a hard number in the published terms; the larger tier or a different image covers a run past it." },
      ],
      missing: [...result.missing, "The higher license tier, or a smaller run"],
    };
  }
  const printOnlyCap = input.provider === "istock" && input.license === "standard" && (input.use === "ads" || input.use === "web" || input.use === "social");
  if (printOnlyCap) {
    return {
      ...result,
      conditions: [
        ...result.conditions,
        { text: "iStock's 500,000 cap applies to print runs — digital distribution to a large audience stays covered." },
      ],
    };
  }
  return result;
}

// Sensitive subject: gated on the release and the disclaimer — both live on
// the asset page and in the use, not in the license tier.
function applySensitive(result: CheckResult, input: CheckInput): CheckResult {
  if (input.conditions !== "sensitive") return result;
  const note =
    input.provider === "adobe"
      ? { text: "Adobe Stock restricts sensitive uses and includes releases where the asset page marks them — keep the release trail and a disclaimer with the use." }
      : { text: "iStock requires an “illustrative purposes only — person depicted is a model” disclaimer for sensitive use; confirm the model release is on the asset page before publishing." };
  const conditions = [...result.conditions, note];
  if (result.verdict === "proceed") {
    return {
      ...result,
      verdict: "verify",
      headline:
        "Verify: sensitive-subject use turns on the release behind the image — check the model release on the asset page and add the disclaimer the terms require.",
      conditions,
      missing: [...result.missing, "The model release on the asset page"],
    };
  }
  return { ...result, conditions };
}

export function checkLicense(input: CheckInput): CheckResult {
  // Editorial gates everything: the flag outranks the tier that was bought.
  if (input.editorial === "yes" || input.license === "editorial") {
    return toResult(editorialBranch(input));
  }
  const provider = PROVIDERS[input.provider];
  if (!provider) {
    return toResult({
      verdict: "verify",
      headline: "Verify: pick the provider whose terms the image was bought under — the verdict cites that provider's own published terms.",
      conditions: [],
      missing: ["The provider the image was licensed from"],
      citations: [],
    });
  }
  if (!provider.covered) {
    return toResult(uncoveredBranch(input));
  }
  let result = toResult(input.provider === "adobe" ? adobeBranch(input) : istockBranch(input));
  result = applyLarge(result, input);
  result = applySensitive(result, input);
  return result;
}
