// The rule set's source material: the providers the checker covers, the
// planned uses it knows, and the clauses its answers cite. Written from the
// providers' published license documents, verified 2026-12-11; nothing here
// is legal advice.

export type CheckInput = {
  provider: string;
  license: string;
  editorial: string;
  "planned-use": string;
  notes?: string;
};

export type Call = "proceed" | "verify" | "replace" | "uncovered";

export type Citation = { label: string; clause: string; url: string };

export type Condition = { text: string };

export type CheckResult = {
  verdict: Call;
  headline: string;
  conditions: Condition[];
  missing: string[];
  citations: Citation[];
  reviewed: string;
  stale: boolean;
};

export const RULE_REVIEWED = "2026-12-11";

export type ProviderInfo = { name: string; doc: string; url: string; covered: boolean };

export const PROVIDERS: Record<string, ProviderInfo> = {
  "adobe-stock": {
    name: "Adobe Stock",
    doc: "Adobe Stock license terms",
    url: "https://stock.adobe.com/license-terms",
    covered: true,
  },
  istock: {
    name: "iStock",
    doc: "iStock Content License Agreement",
    url: "https://www.istockphoto.com/legal/license-agreement",
    covered: true,
  },
  unsplash: {
    name: "Unsplash",
    doc: "Unsplash license",
    url: "https://unsplash.com/license",
    covered: true,
  },
  pexels: {
    name: "Pexels",
    doc: "Pexels license",
    url: "https://www.pexels.com/license/",
    covered: true,
  },
  shutterstock: {
    name: "Shutterstock",
    doc: "Shutterstock license terms",
    url: "https://www.shutterstock.com/license",
    covered: false,
  },
  alamy: {
    name: "Alamy",
    doc: "Alamy license terms",
    url: "https://www.alamy.com/",
    covered: false,
  },
  dreamstime: {
    name: "Dreamstime",
    doc: "Dreamstime license terms",
    url: "https://www.dreamstime.com/licenses",
    covered: false,
  },
};

export const USE_LABELS: Record<string, string> = {
  blog: "a blog or editorial article",
  "social-media": "a social media post",
  "company-website": "a company website or marketing site",
  "digital-ads": "paid digital advertising",
  "print-ads": "print advertising",
  merchandise: "merchandise or a product for resale",
  "logo-use": "a logo or trademark use",
  "template-resale": "a template for resale",
};

export const CLAUSES: Record<string, { standard: string; editorial: string }> = {
  "adobe-stock": {
    standard:
      "The Standard license covers web and social media posting with no view limit, email marketing and mobile advertising while expected viewers stay under 500,000, and physical reproductions up to 500,000 copies. Merchandise and templates for resale require the Extended license, and no standard tier covers logo or trademark use without a separate agreement.",
    editorial:
      "Content marked Editorial Use Only may be used only in newsworthy or public-interest contexts and never in connection with a commercial purpose; only minor modifications are allowed, and a credit line is required. No license tier lifts this restriction without Adobe Stock's written consent.",
  },
  istock: {
    standard:
      "The standard license covers advertising, marketing, websites and social media, with physical prints limited to 500,000 unless an extended license is purchased; items for resale and electronic templates require the extended license, and trademark or logo use is restricted.",
    editorial:
      "Content marked Editorial Use Only may be used only for newsworthy or public-interest purposes and never for any commercial purpose; no license tier lifts this restriction without iStock's consent.",
  },
  unsplash: {
    standard:
      "Photos may be used commercially, for free, without attribution; you cannot sell unaltered copies of a photo, use photos without significant modification as the substance of a product, or claim trademark rights over them.",
    editorial: "",
  },
  pexels: {
    standard:
      "Photos are free for commercial use without attribution; you cannot sell unaltered copies of a photo or use identifiable people in a bad or offensive light.",
    editorial: "",
  },
};

export function editorialClauseFor(provider: string): string {
  return CLAUSES[provider]?.editorial ?? "";
}
