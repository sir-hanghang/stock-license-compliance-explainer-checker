// The checker's public engine: read the five answers, pick the branch that
// matches the described case, and return the verdict with the clauses it
// rests on and the date the rules were reviewed. Client-side and in-browser:
// nothing here sends the inputs anywhere (the notes sharpen the result on
// screen and stay in the tab).

import {
  PROVIDERS,
  RULE_REVIEWED,
  type CheckInput,
  type CheckResult,
  type ProviderInfo,
} from "./license-docs";
import {
  adobeBranch,
  editorialBranch,
  freeBranch,
  istockBranch,
  type Branch,
} from "./license-branches";

export type { CheckInput, CheckResult } from "./license-docs";
export { PROVIDERS, RULE_REVIEWED } from "./license-docs";

const VERDICTS: Record<Branch["rank"], CheckResult["verdict"]> = {
  0: "proceed",
  1: "verify",
  2: "replace",
};

function finish(branch: Branch): CheckResult {
  return {
    verdict: VERDICTS[branch.rank],
    headline: branch.headline,
    conditions: branch.conditions,
    missing: branch.missing,
    citations: branch.citations,
    reviewed: RULE_REVIEWED,
    stale: false,
  };
}

/** Providers whose published terms this checker has not verified line by
 * line: no call is stated from this page — the provider's own terms are the
 * document to read. This branch can never answer with a proceed. */
function uncoveredResult(provider: ProviderInfo, input: CheckInput): CheckResult {
  return {
    verdict: "uncovered",
    headline: `${provider.name} is not covered by this checker: its license terms are not among the published documents this site has verified line by line, so no call can be stated here.`,
    conditions: [
      {
        text: "This checker states calls only for providers whose terms it has verified line by line: Adobe Stock, iStock (Getty Images), Unsplash and Pexels.",
      },
      {
        text: "A mark, a resale plan or an editorial file makes the provider's own current terms — not any summary, including this site's — the document to read before the use ships.",
      },
    ],
    missing: [
      `The current text of the ${provider.doc}, read against this exact use on ${provider.name}'s own page.`,
    ],
    citations: provider.url
      ? [
          {
            label: provider.doc,
            clause: `Read the license that covers your download directly on ${provider.name}'s site: only the provider's current terms decide a use this checker has not verified.`,
            url: provider.url,
          },
        ]
      : [],
    reviewed: RULE_REVIEWED,
    stale: false,
  };
}

/** Notes mention generative or token use: no standard license shown here
 * grants it, so a proceed raises to verify with the permission to fetch. */
const GENERATIVE_NOTE = /\b(ai|a\.i\.|nft)s?\b/i;

export function checkLicense(input: CheckInput, socialAds = false): CheckResult {
  const provider: ProviderInfo | undefined = PROVIDERS[input.provider];
  if (!provider || !provider.covered) {
    const fallback: ProviderInfo = provider ?? {
      name: input.provider,
      doc: "the provider's license terms",
      url: "",
      covered: false,
    };
    return uncoveredResult(fallback, input);
  }

  let result: CheckResult;
  if (input.editorial === "yes" || input.license === "editorial-only") {
    // The editorial mark outranks every tier answer, and so does an
    // editorial-only license: neither can back a commercial use, whatever tier.
    result = finish(editorialBranch(input, provider.name, provider.doc, provider.url));
  } else if (input.provider === "adobe-stock") {
    result = finish(adobeBranch(input, socialAds));
  } else if (input.provider === "istock") {
    result = finish(istockBranch(input));
  } else {
    result = finish(freeBranch(input, provider.name, provider.doc, provider.url));
  }

  if (result.verdict === "proceed" && GENERATIVE_NOTE.test(input.notes ?? "")) {
    result = {
      ...result,
      verdict: "verify",
      headline: result.headline.replace(/^Proceed:/, "Verify one more thing:"),
      conditions: [
        ...result.conditions,
        {
          text: "The notes mention AI or NFT use: no standard stock license shown here grants generative training or token minting — that needs the provider's written permission.",
        },
      ],
      missing: [
        ...result.missing,
        "Written permission from the provider for the AI or NFT use named in the notes.",
      ],
    };
  }
  return result;
}
