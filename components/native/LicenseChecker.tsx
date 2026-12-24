"use client";

// The checker: the pale permit card on the dark ground. Inputs on the left
// half; the verdict lands on the right half as the design drew it — stamp
// first, then the headline, the clauses it rests on, what to confirm next and
// the date the rules were reviewed. Everything runs in this browser; the five
// answers never leave the page.

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { OfferCard, type PaywallOffer } from "../Paywall";
import { track } from "../../lib/shipsite-events";
import {
  checkLicense,
  type CheckInput,
  type CheckResult,
} from "../../lib/license-rules";
import type { UiStrings } from "../../lib/ui-strings";

// The frozen tool spec (tool-specs.json): four selects plus an optional notes
// textarea. The defaults are the first acceptance sample's answers.
const PROVIDER_OPTIONS = [
  { value: "adobe-stock", label: "Adobe Stock" },
  { value: "istock", label: "Getty Images / iStock" },
  { value: "shutterstock", label: "Shutterstock" },
  { value: "alamy", label: "Alamy" },
  { value: "dreamstime", label: "Dreamstime" },
  { value: "unsplash", label: "Unsplash" },
  { value: "pexels", label: "Pexels" },
];
const LICENSE_OPTIONS = [
  { value: "standard", label: "Standard / royalty-free" },
  { value: "enhanced", label: "Enhanced / extended" },
  { value: "editorial-only", label: "Editorial-only" },
  { value: "free", label: "Free license (Unsplash/Pexels style)" },
  { value: "subscription", label: "Subscription (standard)" },
];
const EDITORIAL_OPTIONS = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
];
const USE_OPTIONS = [
  { value: "blog", label: "Blog / editorial article" },
  { value: "social-media", label: "Social media post" },
  { value: "company-website", label: "Company website / marketing" },
  { value: "digital-ads", label: "Paid advertising (digital)" },
  { value: "print-ads", label: "Print advertising" },
  { value: "merchandise", label: "Merchandise / product for resale" },
  { value: "logo-use", label: "Logo or trademark use" },
  { value: "template-resale", label: "Template for resale" },
];

const SELECT_FIELDS = ["provider", "license", "editorial", "planned-use"] as const;
type SelectField = (typeof SELECT_FIELDS)[number];

const OPTIONS: Record<SelectField, { value: string; label: string }[]> = {
  provider: PROVIDER_OPTIONS,
  license: LICENSE_OPTIONS,
  editorial: EDITORIAL_OPTIONS,
  "planned-use": USE_OPTIONS,
};

const DEFAULTS: Record<SelectField, string> & { notes: string } = {
  provider: "adobe-stock",
  license: "standard",
  editorial: "no",
  "planned-use": "social-media",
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

// A landing variant can carry its own worked example: the values the example
// button loads and the words it shows. The default stays the home page's
// iStock merchandise scenario.
export type CheckerExample = {
  values: Pick<Record<SelectField, string>, "provider" | "license" | "editorial" | "planned-use">;
  notes: string;
  credit: string;
};

export default function LicenseChecker({
  strings: s,
  preset,
  socialAds = false,
  example: passedExample,
}: {
  strings: UiStrings;
  // A landing variant pre-fills the four answers for its own case; the
  // visitor can still change every field. The home page passes nothing.
  preset?: CheckerPreset;
  example?: CheckerExample;
  socialAds?: boolean;
}) {
  const [values, setValues] = useState(() =>
    preset ? { ...DEFAULTS, ...preset, notes: preset.notes ?? "" } : DEFAULTS,
  );
  const [phase, setPhase] = useState<"idle" | "working" | "done" | "failed">("idle");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);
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
  const ready = values["planned-use"] !== "";
  const resultText = useMemo(() => (result ? buildResultText(result, s) : ""), [result, s]);
  const downloadHref = useMemo(() => {
    if (!resultText || typeof document === "undefined") return undefined;
    return URL.createObjectURL(new Blob([resultText], { type: "text/markdown" }));
  }, [resultText]);

  const offer: PaywallOffer | null = payReady
    ? {
        id: "result-pro-record",
        tierId: "pro",
        button: s.tool.offerButton,
        terms: s.tool.offerTerms,
        href: "/api/pay/checkout?plan=pro",
      }
    : null;

  const verdictWord = result ? verdictWordFor(result, s) : "";

  const stateWord = phase === "done" ? "success" : phase === "failed" ? "error" : phase;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    if (!ready) {
      document.getElementById("check-planned-use")?.focus();
      return;
    }
    track("task_start", { tool: "license-check" });
    setPhase("working");
  }

  // The match itself is instant and runs in this browser; the working stage
  // shows itself just long enough to read.
  useEffect(() => {
    if (phase !== "working") return;
    const timer = window.setTimeout(() => {
      try {
        const checked = checkLicense(valuesRef.current as unknown as CheckInput, socialAds);
        setResult(checked);
        track("task_complete", { tool: "license-check", verdict: checked.verdict });
      } catch {
        setResult(null);
        setPhase("failed");
        track("task_error", { tool: "license-check", reason: "check_failed" });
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
  // scenario and runs it, so a first-time visitor sees a verdict land before
  // composing their own case. A landing variant passes its own scenario; the
  // default stays the home page's iStock merchandise example.
  const example: CheckerExample = passedExample ?? {
    values: { provider: "istock", license: "standard", editorial: "no", "planned-use": "merchandise" },
    notes: s.tool.exampleNotes,
    credit: s.tool.exampleCredit,
  };

  function loadExample() {
    if (working) return;
    setValues({
      ...example.values,
      notes: example.notes,
    });
    track("task_start", { tool: "license-check", example: true });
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
        <details className="notes-fold more-options">
          <summary>{s.tool.moreOptions}</summary>
          <label className="notes-label" htmlFor="check-notes">{s.tool.notesToggle}</label>
          <textarea
            id="check-notes"
            data-tool-input="notes"
            rows={3}
            value={values.notes}
            placeholder={s.tool.notesPlaceholder}
            onChange={(event) => setValues((current) => ({ ...current, notes: event.target.value }))}
          />
          <p className="reset-line">
            <button type="button" className="quiet-action" onClick={reset}>{s.tool.reset}</button>
          </p>
        </details>
        <p className="example-line">
          <button type="button" className="quiet-action" data-shipsite-example data-shipsite-sample="true" onClick={loadExample}>
            {s.tool.exampleLabel}
          </button>
        </p>
        <p className="example-credit" data-shipsite-example-credit>{example.credit}</p>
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
            </div>
          </div>
          {offer ? (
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
          <p className="result-waiting" role="status">{s.tool.primaryWorking}</p>
        ) : (
          <p className="result-empty">{s.tool.resultEmpty}</p>
        )}
      </div>
    </div>
  );
}
