"use client";

// Contact: the working message form is the page's action, with what to include
// beside it and the provider-help note under it. The site's own Worker stores
// the message (POST /api/_site/contact) and the status line reports what
// happened; filled content and the receipt both stay on the page.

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
  const messagesSection = content.sections?.find((section) => section.id === "messages");
  const providerSection = content.sections?.find((section) => section.id === "provider-help");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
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

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="title-band">
            <h1>{content.h1}</h1>
          </div>
          <div className="section-head lede-band">
            <Markdown text={content.heroText} className="lede" />
          </div>
          <section id="messages" className="contact-block">
            <div className="section-head">
              <h2>{messagesSection?.title}</h2>
              <div className="prose">
                <Markdown text={messagesSection?.body ?? ""} />
              </div>
            </div>
            <div className="contact-grid">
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
              <ul className="contact-items">
                {(messagesSection?.items ?? []).map((entry) => (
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
          {providerSection ? (
            <section id="provider-help" className="doc-section provider-band">
              <div className="section-head">
                <h2>{providerSection.title}</h2>
                <div className="prose">
                  <Markdown text={providerSection.body} />
                </div>
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
