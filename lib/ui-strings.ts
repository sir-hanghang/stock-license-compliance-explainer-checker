// Every word the site's own code writes for a visitor: tool labels, states, errors,
// aria-labels, the chrome's words. Pages pass uiStringsFor(language) to client tools
// as props; a client component never imports lib/site-config.

const en = {
  chrome: {
    skip: "Skip to content",
    skipTarget: "Main content",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    navHome: "Home",
    navMethodology: "How checks work",
    navPricing: "Pricing",
    navAbout: "About",
    navContact: "Contact",
    navPrimary: "Main",
    cta: "Run a license check",
    footerTitle: "Stock License Compliance Explainer Checker",
    footerNote: "An independent reference for stock-photo license questions. Not legal advice; not affiliated with any stock provider.",
    footerGroups: {
      tool: {
        heading: "Tool",
        links: [
          { label: "Run a license check", href: "/#checker" },
          { label: "How checks work", href: "/methodology/" },
          { label: "Pricing", href: "/pricing/" },
        ],
      },
      site: {
        heading: "Site",
        links: [
          { label: "About", href: "/about/" },
          { label: "Contact", href: "/contact/" },
        ],
      },
      legal: {
        heading: "Legal",
        links: [
          { label: "Privacy policy", href: "/privacy/" },
          { label: "Terms of use", href: "/terms/" },
          { label: "Cookie policy", href: "/cookies/" },
          { label: "Refund policy", href: "/refund/" },
        ],
      },
    },
  },
  tool: {
    regionLabel: "License check",
    formLabel: "Describe this image and its planned use",
    fields: {
      provider: "Stock provider",
      license: "License tier",
      editorial: "Editorial label on the image",
      use: "Planned use",
      rights: "Permissions for people and places in the image",
      modification: "Changes you plan to make",
      competition: "What the service around it is",
      authority: "Client purchase authority",
      version: "Applicable agreement confirmed",
    },
    fieldHints: {
      provider: "Take the provider from the purchase record, not the file name.",
      license: "Use what the record says, not what the subscription is called.",
    },
    primaryReady: "Check this use",
    primaryWorking: "Checking…",
    primaryNotReady: "Choose the stock provider",
    reset: "Start over",
    freeOf: "of 25 free checks used this month",
    freeResetNote: "The count resets at the start of each month.",
    resultLabel: "Your next step",
    verdictProceed: "Proceed with the conditions",
    verdictVerify: "Verify before you rely on this",
    verdictReplace: "Replace this image",
    conditionsHeading: "Conditions that apply",
    missingHeading: "What is still missing",
    citationsHeading: "The clause this rests on",
    reviewedLine: "Rule reviewed {date} against the provider's official terms.",
    staleLine: "The provider may have changed its terms since {date}. Verify on the official page before you rely on this.",
    copy: "Copy summary",
    copied: "Summary copied",
    copyLabel: "Copy the check summary as text",
    download: "Download summary (.md)",
    downloadLabel: "Download the check summary as a markdown file",
    moreOptions: "More conditions",
    errorGeneric: "Something went wrong rendering this result. Adjust the inputs and check again.",
    offerTitle: "Keep the basis for this check",
    offerBullets: [
      "Save 100 project records a month with the inputs, result and cited clause together",
      "Export each record as a PDF for the client handoff",
      "100 checks a month instead of 25",
    ],
    offerButton: "Save a project record — Pro $19/month",
    offerTerms: "Cancel anytime in your account.",
    offerSecondary: "The summary above stays free; this only adds the saved record.",
    limitTitle: "This month's 25 free checks are used up",
    limitFreeLabel: "Free plan",
    limitPaidLabel: "Pro",
    limitUnit: "checks a month",
    limitWorkaround: "The result you already have can still be copied as text.",
    limitButton: "Get Pro — $19/month",
    limitTerms: "100 checks a month. Cancel anytime.",
  },
  contact: {
    formLabel: "Send a message to the operator",
    messageLabel: "Your message",
    messagePlaceholder: "Describe the check, the charge or the data involved.",
    emailLabel: "Reply address",
    emailPlaceholder: "you@example.com",
    submit: "Send message",
    sending: "Sending…",
    ok: "Message received. It is stored, and the operator will reply to your address.",
    errorInvalid: "Check the reply address and the message, then send again.",
    errorRate: "This form has been used several times recently. Try again in a little while.",
    errorNetwork: "The message could not be sent. Check your connection and try again.",
  },
  pricing: {
    recommended: "Recommended",
    comingSoon: "Not open for purchase yet",
    comingSoonLine: "Checkout opens here when subscriptions begin.",
  },
  doc: {
    onThisPage: "On this page",
  },
};

export type UiStrings = typeof en;

const languages: Record<string, UiStrings> = { en };

export function uiStringsFor(language: string | undefined): UiStrings {
  return languages[language ?? "en"] ?? en;
}

export default uiStringsFor;
