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
    formLabel: "The image and its planned use",
    fields: {
      provider: "Stock provider",
      license: "License on the image",
      editorial: "Editorial status of asset",
      use: "Planned use",
      notes: "Known conditions or notes",
    },
    primaryReady: "Check compliance",
    primaryWorking: "Matching official terms…",
    primaryNotReady: "Pick the planned use",
    reset: "Reset",
    freeLine: "Checks are free — Studio is what keeps the record.",
    resultLabel: "The verdict",
    resultEmpty: "Run a check and the verdict lands here: the call, the clause behind it, and what to confirm next.",
    verdictProceed: "Proceed",
    verdictVerify: "Verify",
    verdictReplace: "Replace",
    verdictUncovered: "Not covered",
    conditionsHeading: "Conditions that apply",
    missingHeading: "Still to confirm",
    citationsHeading: "The clause this rests on",
    reviewedLine: "Rules reviewed {date} against the providers' official terms. A check is a reading of published terms, not legal advice.",
    copy: "Copy summary",
    copied: "Summary copied",
    copyLabel: "Copy the check summary as text",
    download: "Download summary (.md)",
    downloadLabel: "Download the check summary as a markdown file",
    notesToggle: "Add notes (optional)",
    notesPlaceholder: "Anything known: releases, client authority, print run, AI or NFT plans…",
    errorGeneric: "Something went wrong rendering this result. Adjust the inputs and check again.",
    exampleLabel: "Try a worked example",
    exampleNotes: "Client asked for a 200-unit mug run; no model release on file.",
    exampleCredit: "Worked example: an iStock photo on mugs for resale.",
    moreOptions: "More options",
    offerTitle: "Keep this check as a dated record",
    offerBullets: [
      "50 saved license records with their citations",
      "PDF credentials you can hand to the client",
      "An alert when the terms behind a saved check change",
    ],
    offerButton: "Get Studio — $6 for the first month",
    offerTerms: "$6 for the first month, then $12 a month. Cancel any time.",
    offerSecondary: "The verdict stays free; Studio is what saves it for the client handoff.",
  },
  home: {
    faqHeading: "Questions people ask first",
    backToTool: "Check compliance",
    rulesUpdated: "Rules last updated",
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
    feature: "Allowance",
    displays: {
      free: { figure: "$0", period: "forever" },
      studio: {
        monthly: { figure: "$6", period: "first month", struck: "$12", note: "Then $12/month. First purchase only.", button: "Start Studio for $6" },
        annual: { figure: "$10", period: "/month", note: "$120 billed annually. Save $24/year at regular rates.", button: "Buy Studio for $120" },
      },
      team: {
        monthly: { figure: "$24", period: "/month", button: "Choose Team" },
        annual: { figure: "$20", period: "/month", note: "$240 billed annually. Save $48/year.", button: "Buy Team for $240" },
      },
      agency: {
        monthly: { figure: "$100", period: "/month", button: "Choose Agency" },
        annual: { figure: "$83.25", period: "/month", note: "$999 billed annually. Save $201/year.", button: "Buy Agency for $999" },
      },
      enterprise: {
        monthly: { figure: "$300", period: "/month", button: "Choose Enterprise" },
        annual: { figure: "$249.92", period: "/month", note: "$2,999 billed annually. Save $601/year.", button: "Buy Enterprise for $2,999" },
      },
    },
    freeCta: "Use the free checker",
    pricesUpdated: "Prices last reviewed",
    toggleMonthly: "Monthly",
    toggleAnnual: "Annual",
    toggleSave: "save 17%",
    trustLead: "Checkout is hosted by Stripe. Cancel before the renewal date to stop the next charge; refunds follow the ",
    refundLink: "refund policy",
    trustTail: ".",
    manageTitle: "Already on a paid plan?",
    manageLabel: "Manage your plan",
    manageLine: "Change billing details or cancel with Stripe, any time. Cancelling stops the next renewal; the plan stays active to the end of the period already paid for.",
  },
  doc: {
    onThisPage: "On this page",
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
