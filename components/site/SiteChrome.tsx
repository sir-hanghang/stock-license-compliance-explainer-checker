"use client";

// The site's shared chrome: header strip and footer. The header renders
// config.nav as the visible strip (one row on desktop, a menu drawer on a
// phone), paints config.brandLogo, and marks the current page with
// aria-current. The footer renders config.footerGroups so every policy and
// support page stays linkable. Account controls sit after the grouped navigation.

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";

type ChromeProps = {
  config: SiteConfig;
  /** Set by a page that knows its route server-side; usePathname otherwise. */
  currentPath?: string;
};

function isCurrent(path: string, href: string): boolean {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(href);
}

import { AccountArea, useAccount } from "@/components/AccountArea";
import { SiteEvents } from "../SiteEvents";
// The buyer's key event is reported once by the selling funnel kit
// (lib/shipsite-funnel.js): a press of any buy control (data-shipsite-checkout)
// reports cta_click with the offer's moment, plan and offer id from the
// control's own marks. The site adds no second listener of its own — a
// duplicate event would count one press twice and lose the source tags.

export function SiteHeader({ config, currentPath }: ChromeProps) {
  const pathname = usePathname();
  const path = currentPath ?? pathname ?? "/";
  const strings = uiStringsFor(config.language);
  const account = useAccount();
  const [menuOpen, setMenuOpen] = useState(false);
  const [guidesOpen, setGuidesOpen] = useState(false);

  // The Guides menu closes on any outside press or Escape; the button's own
  // press stops propagation so it can still toggle.
  useEffect(() => {
    if (!guidesOpen) return;
    const close = () => setGuidesOpen(false);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGuidesOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", key);
    };
  }, [guidesOpen]);

  return (
    <header className="site-header">
      <SiteEvents />
      <a className="skip-link" href="#main">
        {strings.chrome.skip}
      </a>
      <div className="header-inner">
        <a className="brand" href="/" aria-label={config.brandName}>
          {config.brandLogo ? (
            <img src={config.brandLogo} className="brand-logo" alt="" width={34} height={34} />
          ) : null}
          <span className="brand-name">{config.brandName}</span>
        </a>
        <nav className="site-nav" aria-label={strings.chrome.navPrimary}>
          {config.nav.slice(0, 3).map((link) => (
            <a key={link.href} href={link.href} aria-current={isCurrent(path, link.href) ? "page" : undefined}>
              {link.label}
            </a>
          ))}
          {config.nav.length > 3 ? (
            <div className={guidesOpen ? "nav-guides open" : "nav-guides"}>
              <button
                type="button"
                className="nav-guides-button"
                aria-expanded={guidesOpen}
                aria-haspopup="true"
                onClick={(event) => {
                  event.stopPropagation();
                  setGuidesOpen((open) => !open);
                }}
              >
                {strings.chrome.guides}
              </button>
              <div className="nav-guides-panel" hidden={!guidesOpen}>
                {config.nav.slice(3).map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    aria-current={isCurrent(path, link.href) ? "page" : undefined}
                    onClick={() => setGuidesOpen(false)}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </nav>
        <div className="desktop-account"><AccountArea /></div>
        <button
          type="button"
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? strings.chrome.menuClose : strings.chrome.menuOpen}
        </button>
      </div>
      {menuOpen ? (
        <nav id="site-menu" className="mobile-menu" aria-label={strings.chrome.navPrimary}>
          {config.nav.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={isCurrent(path, link.href) ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          {/* Signed out, the header's Sign in (always visible) is the one
              account control, so it never appears twice (P5). Signed in, the
              drawer repeats the account actions at a comfortable touch
              target. */}
          {account.status === "signed-in" ? <AccountArea layout="list" /> : null}
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter({ config }: ChromeProps) {
  const strings = uiStringsFor(config.language);
  const note = config.footerNote ?? strings.chrome.footerNote;
  const groups = config.footerGroups ?? [];

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          {config.brandLogo ? (
            <img src={config.brandLogo} className="brand-logo" alt="" width={34} height={34} />
          ) : null}
          <span className="brand-name">{config.brandName}</span>
        </div>
        {groups.map((group) => (
          <section className="footer-group" key={group.title}>
            <h2>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} {...(link.portal ? { "data-shipsite-billing-portal": "true" } : null)}>{link.label}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="footer-smallprint">{note}</p>
    </footer>
  );
}
