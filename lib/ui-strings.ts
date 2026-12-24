// Every word the site's own code writes for a visitor: tool labels, states, errors,
// aria-labels, the chrome's words. Pages pass uiStringsFor(language) to client tools
// as props; a client component never imports lib/site-config.

const en = {
  chunkError: "Part of this page couldn’t load. Check your connection, then retry. Your entries are still here.",
  retry: "Retry",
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
    guides: "Guides",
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
      editorial: "Marked editorial use only?",
      "planned-use": "Planned use",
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
    socialAdsExampleNotes: "Same café photo named Standard on the order; it goes into paid social feed placements, so the paid placement is what gets checked — not an organic post.",
    socialAdsExampleCredit: "Worked example: an Adobe Stock café photo on Standard, running in paid social feed ads.",
    moreOptions: "More options",
    offerTitle: "Keep this check as a dated record",
    offerBullets: [
      "50 saved license records with their citations",
      "PDF credentials you can hand to the client",
      "An alert when the terms behind a saved check change",
    ],
    offerButton: "Save records with Pro — $5/mo",
    offerTerms: "$5 a month. Cancel any time.",
    offerSecondary: "The verdict stays free; Pro is what saves it for the client handoff.",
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
    freeCta: "Use the free checker",
      toggleMonthly: "Monthly",
    toggleAnnual: "Annual",
    toggleSave: "save up to 25%",
    trustLead: "Checkout is hosted by Stripe. Cancel before the renewal date to stop the next charge; refunds follow the ",
    refundLink: "refund policy",
    trustTail: ".",
    manageTitle: "Already on a paid plan?",
    manageLabel: "Manage your plan",
    manageLine: "Change billing details or cancel with Stripe, any time. Cancelling stops the next renewal; the plan stays active to the end of the period already paid for.",
    billingCaption: "Billing facts",
    billingColumns: ["Question", "Answer"],
    billingRows: [
      ["Where is the payment taken?", "On Stripe's own hosted checkout page."],
      ["What ends the charges?", "Cancel in the billing portal before the renewal date."],
      ["What cancelling changes?", "The plan stays active to the end of the period already paid for."],
    ],
    lastUpdated: "Prices last updated",
  },
  rulesUpdated: "Rules last updated",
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
