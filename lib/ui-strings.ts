// Every word the site's own code writes for a visitor: tool labels, states, errors,
// aria-labels, the chrome's words. Pages pass uiStringsFor(language) to client tools
// as props; a client component never imports lib/site-config.

const en = {
  chrome: {
    skip: "Skip to content",
    skipTarget: "Main content",
    menuOpen: "Menu",
    menuClose: "Close",
    menuOpenLabel: "Open menu",
    menuCloseLabel: "Close menu",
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
    formLabel: "The image and its planned use",
    fields: {
      provider: "Image provider",
      license: "License held",
      use: "Planned use",
      conditions: "Known conditions",
      editorial: "Is the image itself flagged editorial use only?",
    },
    primaryReady: "Check license",
    primaryWorking: "Checking…",
    primaryNotReady: "Pick the planned use",
    reset: "Reset",
    freeLine: "Checks are free — Studio is what keeps the record.",
    resultEmpty: "Your verdict appears here: proceed, replace, or verify first — with the clause it rests on.",
    resultWaiting: "Matching your use against the published license terms…",
    resultFailed: "The check could not complete. Adjust the inputs and run it again.",
    verdictProceed: "Proceed",
    verdictVerify: "Verify",
    verdictReplace: "Replace",
    conditionsHeading: "Conditions that apply",
    missingHeading: "Still to confirm",
    citationsHeading: "The clause this rests on",
    reviewedLine: "Rules reviewed {date} against the providers' official terms. A check is a reading of published terms, not legal advice.",
    copy: "Copy summary",
    copied: "Summary copied",
    download: "Download summary (.md)",
    exampleLabel: "Try a worked example",
    exampleNotes: "Client asked for a 200-unit mug run; no model release on file.",
    exampleCredit: "Worked example: an iStock standard-license photo printed on mugs for resale.",
    offerTitle: "Keep this check as a dated record",
    offerBullets: [
      "Save each check as a dated project record",
      "Export client-ready PDF handoff records",
      "Alerts when a provider's terms change",
    ],
    offerButton: "Get Studio — $9 a month",
    offerTerms: "$9 a month, cancel any time; full refund within 14 days of a first purchase.",
    offerSecondary: "The verdict stays free; Studio is what saves it for the client handoff.",
  },
  home: {
    backToTool: "Run another check",
    faqHeading: "Questions people ask first",
  },
  contact: {
    nameLabel: "Your name",
    namePlaceholder: "Alex Doe",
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
    freeCta: "Use the free checker",
    toggleMonthly: "Monthly",
    toggleAnnual: "Annual",
    toggleSave: "2 months free",
    trustLead: "Checkout is hosted by Stripe. Cancel before the renewal date to stop the next charge; refunds follow the ",
    refundLink: "refund policy",
    trustTail: ".",
    manageTitle: "Already on a paid plan?",
    manageLabel: "Manage your plan",
    manageLine: "Change billing details or cancel with Stripe, any time. Cancelling stops the next renewal; the plan stays active to the end of the period already paid for.",
  },
  doc: {
    onThisPage: "On this page",
    faqLabel: "Questions about the check",
  },
  methodPage: {
    closeLine: "Run these rules yourself on the image you are about to license.",
  },
};

export type UiStrings = typeof en;

const languages: Record<string, UiStrings> = { en };

export function uiStringsFor(language: string | undefined): UiStrings {
  return languages[language ?? "en"] ?? en;
}

export default uiStringsFor;
