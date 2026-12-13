"use client";
import { track } from "@/lib/shipsite-events";

// The checker: the pale permit card on the dark ground. Inputs on the left
// half; the verdict lands on the right half as the design drew it — stamp
// first, then the headline, the clauses it rests on, what to confirm next and
// the date the rules were reviewed. Everything runs in this browser; the five
// answers never leave the page.

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { LimitCard, OfferCard, type PaywallOffer } from "../Paywall";
import {
  checkLicense,
  type CheckInput,
  type CheckResult,
} from "../../lib/license-rules";
import type { UiStrings } from "../../lib/ui-strings";

const PROVIDER_OPTIONS = [
  {
    "value": "adobe-stock",
    "label": "Adobe Stock"
  },
  {
    "value": "istock",
    "label": "iStock"
  }
];
const EDITORIAL_OPTIONS = [
  {
    "value": "commercial",
    "label": "Commercial-use asset"
  },
  {
    "value": "editorial",
    "label": "Editorial-use only"
  }
];
const USE_OPTIONS = [
  {
    "value": "web-social",
    "label": "Website / social media"
  },
  {
    "value": "paid-ads",
    "label": "Paid advertising"
  },
  {
    "value": "print-500k",
    "label": "Print run under 500,000 copies"
  },
  {
    "value": "merch",
    "label": "Merchandise / resale item"
  },
  {
    "value": "logo",
    "label": "Logo or trademark use"
  },
  {
    "value": "template",
    "label": "Template for resale"
  }
];
const SELECT_FIELDS = ["provider", "editorial", "use"] as const;
type SelectField = (typeof SELECT_FIELDS)[number];

const OPTIONS: Record<SelectField, { value: string; label: string }[]> = {
  provider: PROVIDER_OPTIONS,
  editorial: EDITORIAL_OPTIONS,
  use: USE_OPTIONS,
};

const DEFAULTS: Record<SelectField, string> & { notes: string } = {
  provider: "adobe-stock",
  editorial: "commercial",
  use: "web-social",
  notes: "",
};

function verdictWordFor(result: CheckResult, s: UiStrings): string {
  return result.verdict === "proceed"
    ? s.tool.verdictProceed
    : result.verdict === "verify"
      ? s.tool.verdictVerify
      : result.verdict === "replace"
        ? s.tool.verdictReplace
        : s.tool.verdictUncovered;
}

// data-tool-output carries the whole readable verdict — the stamp word first
// (the acceptance samples match on it), then the headline, the conditions,
// what to confirm, the cited clauses and the date the rules were reviewed.
// It is also the copied and downloaded summary.
function buildResultText(result: CheckResult, s: UiStrings): string {
  const lines: string[] = [verdictWordFor(result, s), "", result.headline];
  if (result.conditions?.length) {
    lines.push("", s.tool.conditionsHeading);
    result.conditions.forEach((condition, index) => lines.push(`${index + 1}. ${condition.text}`));
  }
  if (result.missing?.length) {
    lines.push("", s.tool.missingHeading);
    result.missing.forEach((line) => lines.push(`- ${line}`));
  }
  if (result.citations?.length) {
    lines.push("", s.tool.citationsHeading);
    result.citations.forEach((c) => lines.push(`- ${c.label}: ${c.clause} (${c.url})`));
  }
  lines.push("", s.tool.reviewedLine.replace("{date}", result.reviewed));
  return lines.join("\n");
}

function Field({ id, value, label, options, onChange }: {
  id: SelectField;
  value: string;
  label: string;
  options: { value: string; label: string }[];
  onChange: (id: SelectField, value: string) => void;
}) {
  const selectId = `check-${id}`;
  return (
    <div className="field">
      <label htmlFor={selectId}>{label}</label>
      <select
        id={selectId}
        data-tool-input={id}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

export type CheckerPreset = Partial<Record<SelectField, string>> & { notes?: string };

export default function LicenseChecker({
  strings: s,
  preset,
}: {
  strings: UiStrings;
  // A landing variant pre-fills the four answers for its own case; the
  // visitor can still change every field. The home page passes nothing.
  preset?: CheckerPreset;
}) {
  const [values, setValues] = useState(() =>
    preset ? { ...DEFAULTS, ...preset, notes: preset.notes ?? "" } : DEFAULTS,
  );
  const [phase, setPhase] = useState<"idle" | "working" | "done" | "failed">("idle");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);
  // The saved-record flow (paid tiers keep the check as a dated record):
  // POST /api/records maps its own responses to states — 401 sign-in gate,
  // 403 free tier, 429 monthly limit, 201 saved.
  type SaveState =
    | { kind: "saving" }
    | { kind: "saved"; recordId: string; remaining: number }
    | { kind: "gate" }
    | { kind: "free" }
    | { kind: "limit"; tier: string; free: number; paid: number }
    | { kind: "contact" }
    | { kind: "error" };
  const [save, setSave] = useState<SaveState | null>(null);

  async function saveRecord() {
    if (!result) return;
    track("task_start", { operation: "save-record" });
    setSave({ kind: "saving" });
    try {
      const response = await fetch("/api/records", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: values.provider || "adobe",
          license: "standard",
          editorial: values.editorial || "commercial",
          use: values.use || "web-social",
          rights: "standard",
          modification: "unspecified",
          competition: "unspecified",
          authority: "unspecified",
          version: "current",
          decision: { ...result, action: result.verdict },
          notes: values.notes.trim() || "none",
        }),
      });
      if (response.status === 201) {
        const data = (await response.json()) as { id: string; remaining_this_month: number };
        track("task_complete", { operation: "save-record" });
        setSave({ kind: "saved", recordId: data.id, remaining: data.remaining_this_month });
      } else if (response.status === 401) {
        setSave({ kind: "gate" });
      } else if (response.status === 403) {
        setSave({ kind: "free" });
      } else if (response.status === 429) {
        const data = (await response.json().catch(() => null)) as { plan?: string } | null;
        const tier = data?.plan === "team" || data?.plan === "agency" || data?.plan === "enterprise" ? data.plan : "studio";
        if (tier === "enterprise") {
          setSave({ kind: "contact" });
          return;
        }
        // Contract numbers live in /api/pay/plan; these match them as fallback.
        let free = tier === "studio" ? 20 : 200;
        let paid = tier === "studio" ? 200 : 1000;
        try {
          const planResponse = await fetch("/api/pay/plan");
          const body = (await planResponse.json()) as { plans?: Record<string, { limits?: { saved_records?: number } }> };
          const plans = body.plans ?? {};
          const nextId = tier === "studio" ? "team" : "agency";
          free = plans?.[tier]?.limits?.saved_records ?? free;
          paid = plans?.[nextId]?.limits?.saved_records ?? paid;
        } catch {
          // keep the contract constants
        }
        setSave({ kind: "limit", tier, free, paid });
      } else {
        setSave({ kind: "error" });
      }
    } catch {
      track("task_error", { operation: "save-record", reason: "network" });
      setSave({ kind: "error" });
    }
  }
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const resultRef = useRef<HTMLDivElement | null>(null);

  // The paywall card sells only when the payment platform is connected
  // (GET /api/pay/status reports keysBound). Until then the free check stays
  // the whole product and no checkout control renders anywhere.
  const [payReady, setPayReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/pay/status", { headers: { accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { keysBound?: boolean } | null) => {
        if (!cancelled && data?.keysBound) setPayReady(true);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const working = phase === "working";
  const ready = values.use !== "";
  const resultText = useMemo(() => (result ? buildResultText(result, s) : ""), [result, s]);
  const downloadHref = useMemo(() => {
    if (!resultText || typeof document === "undefined") return undefined;
    return URL.createObjectURL(new Blob([resultText], { type: "text/markdown" }));
  }, [resultText]);

  // The limit card's offer: the next tier up for the tier that hit its monthly
  // record cap (Studio → Team, Team → Agency; Enterprise has none and gets the
  // contact line instead).
  const limitOffer: PaywallOffer | null =
    save?.kind === "limit" && save.tier === "studio"
      ? { id: "limit-team-upgrade", tierId: "team", button: s.tool.upTeamButton, terms: s.tool.upTeamTerms, href: "/api/pay/checkout?plan=team" }
      : save?.kind === "limit" && save.tier === "team"
        ? { id: "limit-agency-upgrade", tierId: "agency", button: s.tool.upAgencyButton, terms: s.tool.upAgencyTerms, href: "/api/pay/checkout?plan=agency" }
        : null;
  const tierName = (tier: string) => (tier === "studio" ? s.tool.tierStudio : tier === "team" ? s.tool.tierTeam : s.tool.tierAgency);

  const offer: PaywallOffer | null = payReady
    ? {
        id: "result-studio-record",
        tierId: "studio",
        button: s.tool.offerButton,
        terms: s.tool.offerTerms,
        href: "/api/pay/checkout?plan=studio",
      }
    : null;

  const verdictWord = result ? verdictWordFor(result, s) : "";

  const stateWord = phase === "done" ? "success" : phase === "failed" ? "error" : phase;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    if (!ready) {
      document.getElementById("check-use")?.focus();
      return;
    }
    setPhase("working");
  }

  // The match itself is instant and runs in this browser; the working stage
  // shows itself just long enough to read.
  useEffect(() => {
    if (phase !== "working") return;
    const timer = window.setTimeout(() => {
      try {
        const checked = checkLicense({
          provider: valuesRef.current.provider, editorial: valuesRef.current.editorial === "editorial" ? "yes" : "no",
          license: "standard", notes: valuesRef.current.notes,
          "planned-use": ({"web-social":"company-website","paid-ads":"digital-ads","print-500k":"print-ads", merch:"merchandise",logo:"logo-use",template:"template-resale"} as Record<string,string>)[valuesRef.current.use],
        } as CheckInput);
        setResult(checked);
      } catch {
        setResult(null);
        setPhase("failed");
        return;
      }
      setPhase("done");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "done") resultRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [phase]);

  function reset() {
    setValues(DEFAULTS);
    setResult(null);
    setPhase("idle");
    setCopied(false);
  }

  // The example check: one control that fills every input with a real, common
  // scenario (an iStock standard-license image printed on merchandise) and
  // runs it, so a first-time visitor sees a verdict land before composing
  // their own case.
  function loadExample() {
    if (working) return;
    setValues({
      provider: "istock",
          editorial: "commercial",
      use: "merch",
      notes: s.tool.exampleNotes,
    });
    setPhase("working");
  }

  function copySummary() {
    if (!resultText) return;
    track("export", { format: "copy" });
    const markCopied = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(resultText).then(markCopied).catch(() => copyFallback());
    } else {
      copyFallback();
    }
  }

  // Older browsers and insecure contexts have no async clipboard API: copy
  // through a temporary textarea instead so the answer still lands.
  function copyFallback() {
    const area = document.createElement("textarea");
    area.value = resultText;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    if (copied) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div
      className="tool permit"
      role="region"
      data-capability="license-check"
      data-operation="license-check"
      data-state={stateWord}
      data-error={phase === "failed" ? "check_failed" : undefined}
      aria-label={s.tool.regionLabel}
    >
      <form className="permit-form" aria-label={s.tool.formLabel} onSubmit={submit}>
        {SELECT_FIELDS.map((id) => (
          <Field
            key={id}
            id={id}
            value={values[id]}
            label={s.tool.fields[id]}
            options={OPTIONS[id]}
            onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
          />
        ))}
        <div className="notes-fold">
          <label className="notes-label" htmlFor="check-notes">{s.tool.notesToggle}</label>
          <textarea
            id="check-notes"
            data-tool-input="notes"
            rows={3}
            value={values.notes}
            placeholder={s.tool.notesPlaceholder}
            onChange={(event) => setValues((current) => ({ ...current, notes: event.target.value }))}
          />
        </div>
        <button
          type="submit"
          className={`primary-action${ready && !working ? "" : " is-not-ready"}`}
          aria-disabled={!ready || working || undefined}
          aria-busy={working || undefined}
          data-jtbd-action="check"
        >
          {working ? s.tool.primaryWorking : ready ? s.tool.primaryReady : s.tool.primaryNotReady}
        </button>
        <p className="free-line">{s.tool.freeLine}</p>

        {phase === "failed" ? <p role="alert">{s.tool.errorGeneric}</p> : null}
      </form>
      <div className="permit-result" aria-live="polite">
        {phase === "done" && result ? (
          <>
          <div
            ref={resultRef}
            className="verdict-block"
            data-tool-output={resultText}
            data-state="success"
            role="region"
            aria-label={s.tool.resultLabel}
          >
            <p className={`verdict verdict-${result.verdict}`}>{verdictWord}</p>
            <h3 className="extract-headline">{result.headline}</h3>
            <div className="verdict-scroll">
            {result.conditions?.length ? (
              <>
                <h4>{s.tool.conditionsHeading}</h4>
                <ol className="conditions">
                  {result.conditions.map((condition, index) => (
                    <li key={index}>{condition.text}</li>
                  ))}
                </ol>
              </>
            ) : null}
            {result.missing?.length ? (
              <>
                <h4>{s.tool.missingHeading}</h4>
                <ul className="missing-list">
                  {result.missing.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {result.citations?.length ? (
              <>
                <h4>{s.tool.citationsHeading}</h4>
                <ol className="citations">
                  {result.citations.map((citation, index) => (
                    <li key={index}>
                      <a href={citation.url} target="_blank" rel="noreferrer">{citation.label}</a>
                      <blockquote className="clause">{citation.clause}</blockquote>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
            </div>
            <p className="reviewed-line">{s.tool.reviewedLine.replace("{date}", result.reviewed)}</p>
            <div className="result-actions">
              <button
                type="button"
                className="quiet-action"
                onClick={copySummary}
                aria-label={s.tool.copyLabel}
              >
                {copied ? s.tool.copied : s.tool.copy}
              </button>
              {downloadHref ? (
                <a className="download-link" href={downloadHref} download="license-check-summary.md" onClick={() => track("export", { format: "md" })}>
                  {s.tool.download}
                </a>
              ) : null}
              <button
                type="button"
                className="quiet-action save-action"
                onClick={saveRecord}
                aria-busy={save?.kind === "saving" || undefined}
                data-jtbd-action="save-record"
              >
                {save?.kind === "saving" ? s.tool.saving : s.tool.save}
              </button>
            </div>
            {save?.kind === "saved" ? (
              <p className="save-line" role="status">
                {s.tool.savedLine.replace("{n}", String(save.remaining))}{" "}
                <a href={`/api/records/${save.recordId}/export`} download onClick={() => track("export", { format: "pdf" })}>
                  {s.tool.downloadPdf}
                </a>
              </p>
            ) : null}
            {save?.kind === "gate" ? (
              <p className="save-line">
                {s.tool.saveGateSignedOut}{" "}
                <a href="/api/auth/google/start">{s.tool.signInLink}</a>
              </p>
            ) : null}
            {save?.kind === "free" ? <p className="save-line">{s.tool.saveGateFree}</p> : null}
            {save?.kind === "contact" ? (
              <p className="save-line">
                {s.tool.limitContactLine}{" "}
                <a href="/contact/">{s.tool.contactLink}</a>
              </p>
            ) : null}
            {save?.kind === "error" ? <p className="save-line" role="alert">{s.tool.saveError}</p> : null}
            {save?.kind === "limit" && limitOffer ? (
              <LimitCard
                offer={limitOffer}
                title={s.tool.limitTitle.replace("{tier}", tierName(save.tier))}
                limit={{ free: save.free, paid: save.paid, unit: "record" }}
                freeLabel={tierName(save.tier)}
                paidLabel={tierName(save.tier === "studio" ? "team" : "agency")}
                workaround={s.tool.limitWorkaround}
              />
            ) : null}
          </div>
          {offer && save?.kind !== "limit" ? (
            <OfferCard
              compact
              moment="export"
              offer={offer}
              title={s.tool.offerTitle}
              bullets={s.tool.offerBullets}
              workaround={s.tool.offerSecondary}
            />
          ) : null}
          </>
        ) : working ? (
          <div className="result-waiting" role="status">{s.tool.primaryWorking}<span role="progressbar" aria-label={s.tool.primaryWorking} /></div>
        ) : (
          <p className="result-empty">{s.tool.resultEmpty}</p>
        )}
      </div>
    </div>
  );
}
