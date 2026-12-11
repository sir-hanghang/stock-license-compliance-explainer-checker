"use client";

// The check-license tool. The visitor describes a planned use with nine
// selects; the engine in lib/license-rules.ts matches it against the
// providers' official license terms in this browser, and the extract below
// carries the decision with the clause it rests on. The free count
// (25 checks a month) lives in localStorage; saving a project record is the
// paid moment and uses the site's standard paywall cards.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  checkLicense,
  RULE_REVIEWED,
  type CheckInput,
  type CheckResult,
} from "../../lib/license-rules";
import { LimitCard, OfferCard, type PaywallOffer } from "../Paywall";
import type { UiStrings } from "../../lib/ui-strings";

const FREE_LIMIT = 25;
const PAID_LIMIT = 100;
const STORE_KEY = "slcc.free-checks";

type FieldId =
  | "provider" | "license" | "editorial" | "use" | "rights"
  | "modification" | "competition" | "authority" | "version";

type Option = { value: string; label: string };

const CORE_FIELDS: FieldId[] = ["provider", "license", "editorial", "use", "rights"];
const MORE_FIELDS: FieldId[] = ["modification", "competition", "authority", "version"];

const DEFAULTS: Record<FieldId, string> = {
  provider: "adobe",
  license: "extended",
  editorial: "yes",
  use: "ad",
  rights: "absent",
  modification: "unknown",
  competition: "unknown",
  authority: "unknown",
  version: "confirmed",
};

const OPTIONS: Record<FieldId, Option[]> = {
  provider: [
    { value: "adobe", label: "Adobe Stock" },
    { value: "istock", label: "iStock / Getty Images" },
    { value: "unsplash", label: "Unsplash" },
    { value: "pexels", label: "Pexels" },
    { value: "pixabay", label: "Pixabay" },
    { value: "other", label: "Another provider" },
  ],
  license: [
    { value: "standard", label: "Standard license" },
    { value: "extended", label: "Extended license" },
  ],
  editorial: [
    { value: "yes", label: "Editorial use only" },
    { value: "no", label: "Commercial" },
  ],
  use: [
    { value: "ad", label: "Print or digital ad campaign" },
    { value: "sale", label: "Sell the image, video, or a product featuring it" },
    { value: "stock", label: "Redistribute through a stock or wallpaper service" },
    { value: "logo", label: "Logo, trademark, or brand mark" },
    { value: "client", label: "Client work — deliver the image to a client" },
    { value: "personal", label: "Personal project" },
  ],
  rights: [
    { value: "unknown", label: "Not sure" },
    { value: "covered", label: "Model or property releases confirmed" },
    { value: "absent", label: "No releases — editorial image or no release note" },
    { value: "none", label: "No identifiable people or private property" },
  ],
  modification: [
    { value: "unknown", label: "Not sure yet" },
    { value: "none", label: "Use the image as delivered" },
    { value: "light", label: "Light edits — crop, color, overlay text" },
    { value: "heavy", label: "Heavy edits — composited into new artwork" },
  ],
  competition: [
    { value: "unknown", label: "Not sure" },
    { value: "no", label: "Nothing stock-related" },
    { value: "similar", label: "A stock-like or media service" },
  ],
  authority: [
    { value: "unknown", label: "Not established" },
    { value: "yes", label: "Bought on the client's behalf, with authority" },
    { value: "no", label: "Bought on my own account" },
  ],
  version: [
    { value: "confirmed", label: "Confirmed — read the current agreement" },
    { value: "unknown", label: "Not checked" },
    { value: "stale", label: "Read from an older agreement" },
  ],
};

function monthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}`;
}
function readUsed(): number {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? "null") as { month?: string; used?: number } | null;
    if (raw && raw.month === monthKey()) return Math.max(0, Math.min(FREE_LIMIT, Number(raw.used) || 0));
  } catch { /* no storage */ }
  return 0;
}
function saveUsed(used: number): void {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ month: monthKey(), used }));
  } catch { /* no storage */ }
}
function nextReset(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
function isoReset(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 10);
}

function buildResultText(result: CheckResult, strings: UiStrings): string {
  const lines: string[] = [result.headline];
  if (result.conditions?.length) {
    lines.push("", strings.tool.conditionsHeading);
    result.conditions.forEach((condition, index) => lines.push(`${index + 1}. ${condition.text}`));
  }
  if (result.missing?.length) {
    lines.push("", strings.tool.missingHeading);
    result.missing.forEach((line) => lines.push(`- ${line}`));
  }
  if (result.citations?.length) {
    lines.push("", strings.tool.citationsHeading);
    result.citations.forEach((c) => lines.push(`- ${c.label}: ${c.clause} (${c.url})`));
  }
  lines.push("", strings.tool.reviewedLine.replace("{date}", RULE_REVIEWED));
  if (result.stale) lines.push(strings.tool.staleLine.replace("{date}", RULE_REVIEWED));
  return lines.join("\n");
}

function Field({ id, value, label, hint, onChange }: {
  id: FieldId;
  value: string;
  label: string;
  hint?: string;
  onChange: (id: FieldId, value: string) => void;
}) {
  const selectId = `check-${id}`;
  return (
    <div className="field">
      <label htmlFor={selectId}>{label}</label>
      {hint ? <p className="field-hint" id={`${selectId}-hint`}>{hint}</p> : null}
      <select
        id={selectId}
        data-tool-input={id}
        value={value}
        aria-describedby={hint ? `${selectId}-hint` : undefined}
        onChange={(event) => onChange(id, event.target.value)}
      >
        {OPTIONS[id].map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

export default function LicenseChecker({ strings: s }: { strings: UiStrings }) {
  const [values, setValues] = useState<Record<FieldId, string>>(DEFAULTS);
  const [used, setUsed] = useState(0);
  const [phase, setPhase] = useState<"idle" | "working" | "done" | "limit" | "failed">("idle");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  // The paywall cards sell only when the payment platform is connected
  // (GET /api/pay/status). While it is not (the free-first launch), no
  // checkout control renders anywhere; the free limit shows its reset note.
  const [payReady, setPayReady] = useState(false);
  useEffect(() => {
    setUsed(readUsed());
  }, []);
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

  const input = values as unknown as CheckInput;
  const resultText = useMemo(
    () => (result ? buildResultText(result, s) : ""),
    [result, s],
  );
  const downloadHref = useMemo(() => {
    if (!resultText || typeof document === "undefined") return undefined;
    return URL.createObjectURL(new Blob([resultText], { type: "text/markdown" }));
  }, [resultText]);

  const offer: PaywallOffer | null = payReady ? {
    id: "result-save-record",
    tierId: "pro",
    button: s.tool.offerButton,
    terms: s.tool.offerTerms,
    href: "/api/pay/checkout?plan=pro",
  } : null;
  const limitOffer: PaywallOffer | null = payReady ? {
    id: "limit-pro",
    tierId: "pro",
    button: s.tool.limitButton,
    terms: s.tool.limitTerms,
    href: "/api/pay/checkout?plan=pro",
  } : null;

  const verdictWord = result
    ? result.verdict === "proceed"
      ? s.tool.verdictProceed
      : result.verdict === "verify"
        ? s.tool.verdictVerify
        : s.tool.verdictReplace
    : "";

  // The tool contract reads data-state on this root: idle before a run,
  // success once the extract is shown, error when the free month is spent
  // and the check refuses.
  const stateWord = phase === "done" ? "success" : (phase === "limit" || phase === "failed") ? "error" : phase === "working" ? "working" : "idle";

  function run() {
    if (used >= FREE_LIMIT) {
      setPhase("limit");
      return;
    }
    // The run passes through the working stage so the measurement kit sees
    // task_start (tool used) and task_complete (result produced): the funnel
    // steps a visitor takes. The match itself runs in this browser and is
    // fast, so the stage is brief.
    setPhase("working");
  }

  // Finishes the run started above: match the described use against the
  // providers' rules, count the check, then show the extract.
  useEffect(() => {
    if (phase !== "working") return;
    const timer = window.setTimeout(() => {
      try {
        setResult(checkLicense(input));
      } catch {
        setResult(null);
        setPhase("failed");
        return;
      }
      setUsed((current) => {
        const next = Math.min(FREE_LIMIT, current + 1);
        saveUsed(next);
        return next;
      });
      setPhase("done");
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (phase === "done") resultRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [phase]);

  function copySummary() {
    if (!resultText) return;
    navigator.clipboard?.writeText(resultText).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }).catch(() => { /* clipboard unavailable */ });
  }

  const renderField = (id: FieldId) => (
    <Field
      key={id}
      id={id}
      value={values[id]}
      label={s.tool.fields[id]}
      hint={s.tool.fieldHints[id as keyof UiStrings["tool"]["fieldHints"]]}
      onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
    />
  );

  return (
    <div className="tool ss-tool" role="region" data-capability="check-license" data-operation="tool-spec" data-state={stateWord} data-error={phase === "limit" ? "free_limit" : phase === "failed" ? "check_failed" : undefined} aria-label={s.tool.regionLabel}>
      <form
        className="tool-form"
        aria-label={s.tool.formLabel}
        onSubmit={(event) => { event.preventDefault(); run(); }}
      >
        <div className="fields-grid">{CORE_FIELDS.map(renderField)}</div>
        <details className="more-options">
          <summary>{s.tool.moreOptions}</summary>
          <div className="fields-grid">{MORE_FIELDS.map(renderField)}</div>
        </details>
        <button
          type="submit"
          className="primary-action"
          data-jtbd-action="check"
        >
          {s.tool.primaryReady}
        </button>
        <p className="free-counter">{used} {s.tool.freeOf}</p>
        {phase === "failed" && <p role="alert">No result was produced. Please try the check again.</p>}
        {phase === "limit" ? (
          <div className="limit-wrap">
            {limitOffer ? (
            <LimitCard
              offer={limitOffer}
              title={s.tool.limitTitle}
              limit={{ free: FREE_LIMIT, paid: PAID_LIMIT, unit: s.tool.limitUnit }}
              freeLabel={s.tool.limitFreeLabel}
              paidLabel={s.tool.limitPaidLabel}
              workaround={s.tool.limitWorkaround}
            />
            ) : null}
            <p className="free-counter">
              {s.tool.freeResetNote} <time dateTime={isoReset()}>{nextReset()}</time>
            </p>
          </div>
        ) : null}
      </form>
      {result && phase === "done" ? (
        <div
          ref={resultRef}
          className="extract"
          data-result
          role="region"
          aria-label={s.tool.resultLabel}
          data-tool-output={resultText}
          data-state="success"
        >
          <p className={`verdict verdict-${result.verdict}`}>{verdictWord}</p>
          <h3 className="extract-headline">{result.headline}</h3>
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
                    <a href={citation.url}>{citation.label}</a>
                    <blockquote className="clause">{citation.clause}</blockquote>
                  </li>
                ))}
              </ol>
            </>
          ) : null}
          <p className="reviewed-line">{s.tool.reviewedLine.replace("{date}", RULE_REVIEWED)}</p>
          {result.stale ? (
            <p className="stale-line">{s.tool.staleLine.replace("{date}", RULE_REVIEWED)}</p>
          ) : null}
          <div className="result-actions">
            <button
              type="button"
              className="secondary-action"
              onClick={copySummary}
              aria-label={s.tool.copyLabel}
            >
              {copied ? s.tool.copied : s.tool.copy}
            </button>
            {downloadHref ? (
              <a className="download-link" href={downloadHref} download="license-check-summary.md">
                {s.tool.download}
              </a>
            ) : null}
          </div>
          {offer ? (
          <OfferCard
            moment="result"
            offer={offer}
            title={s.tool.offerTitle}
            bullets={s.tool.offerBullets}
            workaround={s.tool.offerSecondary}
          />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
