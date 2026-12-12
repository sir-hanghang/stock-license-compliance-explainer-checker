"use client";

// Contact: the working form is the page's action and sits where the eye
// lands, with what to write about beside it and what cannot be helped below.
// The site's own Worker stores the message (POST /api/_site/contact) and the
// status line reports what happened; filled content and the receipt both stay
// on the page. Every section of the approved copy renders in order, each with
// its own id, so the page's anchors match the frozen copy.

import { useState } from "react";
import type { FormEvent } from "react";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Markdown } from "./Markdown";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type SendState = "idle" | "sending" | "ok" | "invalid" | "rate" | "network";

export default function ContactPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const s = strings.contact;
  const [state, setState] = useState<SendState>("idle");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      path: "/contact/",
    };
    setState("sending");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        setState("ok");
        form.reset();
        return;
      }
      setState(response.status === 429 ? "rate" : "invalid");
    } catch {
      setState("network");
    }
  }

  const statusText =
    state === "ok"
      ? s.ok
      : state === "invalid"
        ? s.errorInvalid
        : state === "rate"
          ? s.errorRate
          : state === "network"
            ? s.errorNetwork
            : "";
  const statusClass =
    state === "ok" ? " is-ok" : state === "invalid" || state === "rate" || state === "network" ? " is-error" : "";

  const form = (
    <form className="contact-form item" data-shipsite-contact onSubmit={send} aria-label={s.formLabel}>
      <div className="field">
        <label htmlFor="contact-message">{s.messageLabel}</label>
        <textarea
          id="contact-message"
          name="message"
          rows={7}
          maxLength={5000}
          required
          placeholder={s.messagePlaceholder}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-name">{s.nameLabel}</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder={s.namePlaceholder}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-email">{s.emailLabel}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={s.emailPlaceholder}
        />
      </div>
      <button className="primary-action" type="submit" aria-busy={state === "sending"}>
        {state === "sending" ? s.sending : s.submit}
      </button>
      <p className={`contact-status${statusClass}`} data-shipsite-status role="status" aria-live="polite">
        {statusText}
      </p>
    </form>
  );

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
          {content.heroText ? (
            <div className="section-head lede-band">
              <Markdown text={content.heroText} className="lede" />
            </div>
          ) : null}
          {(content.sections ?? []).map((section) =>
            section.id === "write-about" ? (
              <section key={section.id} id={section.id} className="doc-section contact-block">
                <div className="section-head">
                  <h2>{section.title}</h2>
                  <div className="prose">
                    <Markdown text={section.body} />
                  </div>
                </div>
                <div className="contact-grid">
                  {form}
                  <ul className="contact-items">
                    {(section.items ?? []).map((entry) => (
                      <li className="item contact-item" key={entry.title}>
                        <h3>{entry.title}</h3>
                        <div className="prose">
                          <Markdown text={entry.body} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : (
              <section key={section.id} id={section.id} className="doc-section provider-band">
                <div className="section-head">
                  <h2>{section.title}</h2>
                  <div className="prose">
                    <Markdown text={section.body} />
                  </div>
                </div>
              </section>
            ),
          )}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
