"use client";

// The checker: the white card on the mist ground. Inputs on the left half;
// the verdict lands on the right half as the design drew it — stamp first,
// then the headline, the clauses it rests on, what to confirm next and the
// date the rules were reviewed. Everything runs in this browser; the five
// answers never leave the page.

import { useEffect, useRef, useState } from "react";

import { OfferCard, type PaywallOffer } from "../Paywall";
import { track } from "../../lib/shipsite-events";
import { checkLicense, type CheckResult } from "../../lib/license-rules";
import type { UiStrings } from "../../lib/ui-strings";

// The frozen tool spec (tool-specs.json): five selects, their values and
// labels exactly as the spec lists them. The defaults are the first
// acceptance sample's answers; the worked example is the second's.
const OPTIONS = {
  provider: [
    { value: "adobe", label: "Adobe Stock" },
    { value: "istock", label: "iStock" },
    { value: "shutterstock", label: "Shutterstock" },
    { value: "getty", label: "Getty Images" },
    { value: "unsplash", label: "Unsplash" },
  ],
  license: [
    { value: "standard", label: "Standard license" },
    { value: "extended", label: "Extended / enhanced license" },
    { value: "editorial", label: "Editorial use only" },
  ],
  use: [
    { value: "web", label: "Blog / website content" },
    { value: "social", label: "Social media post" },
    { value: "ads", label: "Paid advertising" },
    { value: "print", label: "Print run (flyers, brochures)" },
    { value: "merch", label: "Physical product / merchandise for sale" },
    { value: "logo", label: "Logo or trademark" },
    { value: "template", label: "Template for resale" },
  ],
  conditions: [
    { value: "none", label: "None" },
    { value: "sensitive", label: "Sensitive subject (health, political, model implied endorsement)" },
    { value: "large", label: "Large distribution (over 500,000 prints / views)" },
    { value: "people", label: "Identifiable people or property" },
  ],
  editorial: [
    { value: "no", label: "No — regular license" },
    { value: "yes", label: "Yes — flagged editorial use only" },
  ],
} as const;

const SELECT_FIELDS = ["provider", "license", "use", "conditions", "editorial"] as const;
type SelectField = (typeof SELECT_FIELDS)[number];

const DEFAULTS: Record<SelectField, string> = {
  provider: "adobe",
  license: "standard",
  use: "social",
  conditions: "none",
  editorial: "no",
};

const EXAMPLE: Record<SelectField, string> = {
  provider: "istock",
  license: "standard",
  use: "merch",
  conditions: "none",
  editorial: "no",
};

type Phase = "idle" | "working" | "done" | "failed";

export default function LicenseChecker({ strings: s }: { strings: UiStrings }) {
  const [values, setValues] = useState<Record<SelectField, string>>(DEFAULTS);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // The working moment reads as work, not a freeze: the stage line plus a bar
  // that advances while the rules engine matches the answers (design contract:
  // role="status" stage row + role="progressbar" while a check runs).
  useEffect(() => {
    if (phase !== "working") return;
    setProgress(8);
    const steps = [34, 62, 84, 96].map((value, index) =>
      window.setTimeout(() => setProgress(value), 80 * (index + 1)),
    );
    return () => steps.forEach((timer) => window.clearTimeout(timer));
  }, [phase]);

  const ready = SELECT_FIELDS.every((field) => values[field]);
  const stateWord = phase === "done" ? "success" : phase === "failed" ? "error" : phase;
  const verdictWord =
    result?.verdict === "proceed" ? s.tool.verdictProceed : result?.verdict === "verify" ? s.tool.verdictVerify : result?.verdict === "replace" ? s.tool.verdictReplace : "";

  const resultText = result
    ? [
        `${verdictWord}: ${result.headline}`,
        "",
        result.conditions.length ? `Before this ships, confirm:\n${result.conditions.map((condition) => `- ${condition.text}`).join("\n")}` : "",
        result.missing.length ? `Still to get in place:\n${result.missing.map((item) => `- ${item}`).join("\n")}` : "",
        "",
        result.citations.length
          ? `The clause this rests on:\n${result.citations.map((citation) => `- ${citation.label} — “${citation.clause}” (${citation.url})`).join("\n")}`
          : "",
        `Rules reviewed ${result.reviewed}. A reading of the published terms, not legal advice.`,
      ]
        .filter((block) => block !== "")
        .join("\n\n")
    : "";

  function run(override?: Record<SelectField, string>) {
    if (phase === "working" || !ready) return;
    const input = override ?? values;
    setPhase("working");
    track("task_start", { tool: "license-check" });
    timerRef.current = window.setTimeout(() => {
      try {
        const checked = checkLicense({
          provider: input.provider,
          license: input.license,
          use: input.use,
          conditions: input.conditions,
          editorial: input.editorial,
        });
        setResult(checked);
        setPhase("done");
        track("task_complete", { tool: "license-check", verdict: checked.verdict });
        panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch {
        setPhase("failed");
        track("task_error", { tool: "license-check", reason: "check_failed" });
      }
    }, 450);
  }

  function loadExample() {
    setValues({ ...EXAMPLE });
    setPhase("idle");
    setResult(null);
    track("task_start", { tool: "license-check", example: true });
    timerRef.current = window.setTimeout(() => run({ ...EXAMPLE }), 50);
  }

  function reset() {
    setValues({ ...DEFAULTS });
    setPhase("idle");
    setResult(null);
    setCopied(false);
  }

  async function copyResult() {
    if (!resultText) return;
    try {
      await navigator.clipboard.writeText(resultText);
      setCopied(true);
      track("export", { format: "copy" });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const downloadHref = resultText
    ? `data:text/markdown;charset=utf-8,${encodeURIComponent(resultText)}`
    : undefined;

  const offer: PaywallOffer = {
    id: "studio-entry",
    tierId: "studio",
    button: s.tool.offerButton,
    terms: s.tool.offerTerms,
    href: "/api/pay/checkout?plan=studio",
  };

  return (
    <>
      <section
        className="tool permit"
        data-capability="license-checker"
        data-operation="tool-spec"
        data-state={stateWord}
        aria-label={s.tool.regionLabel}
      >
        <form className="permit-form" aria-label={s.tool.formLabel} onSubmit={(event) => event.preventDefault()}>
        {SELECT_FIELDS.map((field) => (
          <div className="field" key={field}>
            <label htmlFor={`check-${field}`}>{s.tool.fields[field]}</label>
            <select
              id={`check-${field}`}
              data-tool-input={field}
              value={values[field]}
              onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))}
            >
              {OPTIONS[field].map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ))}
        <button
          className="primary-action"
          type="button"
          onClick={() => run()}
          aria-disabled={!ready || undefined}
          aria-busy={phase === "working" || undefined}
          data-jtbd-action="check"
        >
          {phase === "working" ? s.tool.primaryWorking : ready ? s.tool.primaryReady : s.tool.primaryNotReady}
        </button>
        <div className="reset-row">
          <p className="free-line">{s.tool.freeLine}</p>
          <button type="button" className="quiet-action" onClick={reset}>
            {s.tool.reset}
          </button>
        </div>
      </form>
      <div className="permit-result" ref={panelRef} aria-live="polite" data-tool-output={phase === "done" ? resultText : undefined}>
        {phase === "idle" && <p className="result-empty">{s.tool.resultEmpty}</p>}
        {phase === "working" && (
          <div className="result-waiting" role="status">
            <p>{s.tool.resultWaiting}</p>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={s.tool.resultWaiting}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        {phase === "failed" && (
          <div className="result-error" role="alert" data-error="true" data-task-reason="check_failed">
            <p>{s.tool.resultFailed}</p>
            <button type="button" className="quiet-action" onClick={() => run()}>
              {s.tool.primaryReady}
            </button>
          </div>
        )}
        {phase === "done" && result && (
          <div className={`verdict-block verdict-block--${result.verdict}`}>
            <p className={`verdict verdict--${result.verdict}`} data-verdict={result.verdict}>
              {verdictWord}
            </p>
            {/* The branch headline opens with the verdict word; the stamp
                above already says it, so the sentence keeps its remainder. */}
            <p className="verdict-headline">
              {result.headline.startsWith(`${verdictWord}:`)
                ? result.headline.slice(verdictWord.length + 1).trim()
                : result.headline}
            </p>
            {/* Conditions, what is still missing and the clauses share one
                capped scroll so the whole loop fits the form panel's height. */}
            <div className="verdict-scroll">
            {result.conditions.length > 0 && (
              <div>
                <p className="conditions-title">{s.tool.conditionsHeading}</p>
                <ul className="conditions">
                  {result.conditions.map((condition, index) => (
                    <li key={index}>{condition.text}</li>
                  ))}
                </ul>
              </div>
            )}
            {result.missing.length > 0 && (
              <div>
                <p className="conditions-title">{s.tool.missingHeading}</p>
                <ul className="missing-list">
                  {result.missing.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            {result.citations.length > 0 && (
              <div className="citations">
                <p className="conditions-title">{s.tool.citationsHeading}</p>
                {result.citations.map((citation, index) => (
                  <div className="clause" key={index}>
                    <p className="clause-label">{citation.label}</p>
                    <p className="clause-text">“{citation.clause}”</p>
                    <p>
                      <a href={citation.url} target="_blank" rel="noreferrer">
                        {citation.url.replace(/^https:\/\//, "").replace(/\/$/, "")}
                      </a>
                    </p>
                  </div>
                ))}
              </div>
            )}
            </div>
            <p className="reviewed-line">{s.tool.reviewedLine.replace("{date}", result.reviewed)}</p>
            <div className="result-actions">
              <button type="button" className="quiet-action" onClick={copyResult}>
                {copied ? s.tool.copied : s.tool.copy}
              </button>
              <a
                className="download-link"
                href={downloadHref}
                download="license-check-summary.md"
                onClick={() => track("export", { format: "md" })}
              >
                {s.tool.download}
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
      {phase === "done" && result && (
        <div className="after-tool-offer">
          <OfferCard moment="result" offer={offer} title={s.tool.offerTitle} bullets={s.tool.offerBullets} workaround={s.tool.offerSecondary} />
        </div>
      )}
      {/* The worked example sits below the card: above the tool the comp
          draws only the headline and the card itself. */}
      <div className="tool-head">
        <div className="tool-credits">
          <button type="button" className="quiet-action" data-shipsite-example onClick={loadExample}>
            {s.tool.exampleLabel}
          </button>
          <p className="example-credit">{s.tool.exampleCredit}</p>
        </div>
      </div>
    </>
  );
}
