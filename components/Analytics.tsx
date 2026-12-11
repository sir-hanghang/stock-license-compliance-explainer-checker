"use client";
// The owner's analytics tags, from lib/site-config.json's analyticsTags (the
// one record of them: an id change there needs no code change here). Mounted
// once in app/layout.tsx; renders nothing and, on the production build only
// (NEXT_PUBLIC_BUILD_ENV=production — never a preview), appends each vendor's
// tag to document.head in one pass on first load. Each tag loads only when its
// key is present in the config. Every URL written here is one of the five
// vendors' own; Plausible's src is read from the config, never written. The
// ids are public identifiers (they sit in lib/site-config.json). Hosts these
// scripts may load from and report to are already allowed by the Worker's
// Content-Security-Policy (withMeasurementHosts in worker.mjs and
// scripts/csp-script-hosts.mjs at build).
import { useEffect } from "react";
import { siteConfig, type AnalyticsTags } from "../lib/site-config";

function appendScript(src: string, attrs: Record<string, string> = {}): void {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

export default function Analytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags: AnalyticsTags | undefined = siteConfig.analyticsTags;
    if (!tags) return;
    const w = window as unknown as Record<string, any>;
    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () {
        w.dataLayer.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }
    if (tags.clarity) {
      w.clarity =
        w.clarity ||
        function () {
          (w.clarity.q = w.clarity.q || []).push(arguments);
        };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }
    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }
    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
    if (tags.plausible?.src) {
      appendScript(tags.plausible.src, { "data-domain": tags.plausible.domain ?? "" });
    }
  }, []);
  return null;
}
