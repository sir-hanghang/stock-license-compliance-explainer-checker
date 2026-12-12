// The checker's data: the providers the tool knows, the documents their
// verdicts cite, and the clause summaries each branch quotes. The rules
// engine (license-rules.ts) reads only from here; re-checking a provider
// means updating its clauses and the RULE_REVIEWED date, nothing else.
// Clauses below are close paraphrases of each provider's published terms,
// reviewed 2026-12-12 against the pages cited per provider.

export type Verdict = "proceed" | "verify" | "replace";

export interface CheckInput {
  provider: string;
  license: string;
  use: string;
  conditions: string;
  editorial: string;
}

export interface Citation {
  label: string;
  clause: string;
  url: string;
}

export interface Condition {
  text: string;
}

export interface CheckResult {
  verdict: Verdict;
  headline: string;
  conditions: Condition[];
  missing: string[];
  citations: Citation[];
  reviewed: string;
  stale: boolean;
}

export interface ProviderInfo {
  name: string;
  doc: string;
  url: string;
  /** Covered providers are re-read on the site's 30-day cycle; their verdicts cite verified clauses. */
  covered: boolean;
}

export const RULE_REVIEWED = "2026-12-12";

export const PROVIDERS: Record<string, ProviderInfo> = {
  adobe: {
    name: "Adobe Stock",
    doc: "Adobe Stock license information",
    url: "https://stock.adobe.com/license-terms",
    covered: true,
  },
  istock: {
    name: "iStock",
    doc: "iStock Content License Agreement",
    url: "https://www.istockphoto.com/legal/license-agreement",
    covered: true,
  },
  shutterstock: {
    name: "Shutterstock",
    doc: "Shutterstock license terms",
    url: "https://www.shutterstock.com/license",
    covered: false,
  },
  getty: {
    name: "Getty Images",
    doc: "Getty Images Content license information",
    url: "https://www.gettyimages.com/licenses",
    covered: false,
  },
  unsplash: {
    name: "Unsplash",
    doc: "Unsplash license",
    url: "https://unsplash.com/license",
    covered: false,
  },
};

// Clause summaries, quoted closely from each provider's published terms.
export const CLAUSES: Record<string, Record<string, Citation>> = {
  adobe: {
    standard: {
      label: "Adobe Stock license information — Standard license",
      clause:
        "Reproduce up to 500,000 copies in all media; include the asset in email marketing, mobile advertising or a broadcast program when the expected number of viewers stays under 500,000; post to a website or social media site with no limit on views; merchandise, templates and other products for resale are excluded.",
      url: "https://stock.adobe.com/license-terms",
    },
    extended: {
      label: "Adobe Stock license information — Extended license",
      clause:
        "Reproduce the asset beyond the 500,000 copy and viewer restriction, and create merchandise or products for resale where the main value of the product lies in the asset itself — a coffee mug, a t-shirt; distributing the stand-alone file is still excluded.",
      url: "https://stock.adobe.com/license-terms",
    },
    editorial: {
      label: "Adobe Stock license information — Editorial Use Only",
      clause:
        "Editorial assets may be used only in relation to events or topics that are newsworthy or of public interest; advertisements, promotions, endorsements, advertorials, commercial blogs and merchandise are excluded even with an Extended license, unless Adobe gives written consent; the credit line on the file is required.",
      url: "https://stock.adobe.com/license-terms",
    },
    releases: {
      label: "Adobe Stock license information — Releases",
      clause:
        "Releases are obtained where the asset page marks them; uses must stay free of defamatory or sensitive treatment, and a disclaimer accompanies sensitive uses.",
      url: "https://stock.adobe.com/license-terms",
    },
  },
  istock: {
    standard: {
      label: "iStock Content License Agreement — Standard license",
      clause:
        "Unlimited projects in any media and print runs up to 500,000 physical copies; products for resale, electronic templates for resale and logo or trademark use are excluded unless a custom license is bought; sensitive uses require an “illustrative purposes only, person depicted is a model” disclaimer.",
      url: "https://www.istockphoto.com/legal/license-agreement",
    },
    extended: {
      label: "iStock Content License Agreement — Extended license",
      clause:
        "Unlimited print runs; products for resale up to 100,000 cards, stationery and stickers, 10,000 posters, calendars, mugs and mousepads, and 2,000 apparel, toy, game, CD or framed-art items; electronic products and templates unlimited; logo or trademark use still needs a custom license.",
      url: "https://www.istockphoto.com/legal/license-agreement",
    },
    editorial: {
      label: "iStock Content License Agreement — Editorial content",
      clause:
        "Content marked “editorial use only” may not be used for any commercial, promotional, advertising or merchandising purpose, and editorial content is not model or property released.",
      url: "https://www.istockphoto.com/legal/license-agreement",
    },
    releases: {
      label: "iStock Content License Agreement — Releases",
      clause:
        "Model releases are included where the asset page shows one; property releases are not obtained by iStock, and the agreement asks the user to confirm release status before a people-centred or sensitive use ships.",
      url: "https://www.istockphoto.com/legal/license-agreement",
    },
  },
  shutterstock: {
    standard: {
      label: "Shutterstock license terms",
      clause:
        "Shutterstock's published structure covers web, social and print uses up to 500,000 copies under its standard license; items for resale need its extended license. This checker has not verified the exact clauses — read the current terms before relying on them.",
      url: "https://www.shutterstock.com/license",
    },
  },
  getty: {
    standard: {
      label: "Getty Images Content license information",
      clause:
        "Getty Images' published structure covers web, social and print uses up to 500,000 copies under its standard license; items for resale need its extended license. This checker has not verified the exact clauses — read the current terms before relying on them.",
      url: "https://www.gettyimages.com/licenses",
    },
  },
  unsplash: {
    standard: {
      label: "Unsplash license",
      clause:
        "Photos are free for commercial and personal projects; selling copies of a photo without first significantly modifying it, or using photos as the substance of a competing service, is not allowed.",
      url: "https://unsplash.com/license",
    },
  },
};
