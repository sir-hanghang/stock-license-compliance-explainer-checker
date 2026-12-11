"use client";

// The site's shared chrome: header strip and footer. The header renders
// config.nav as the visible strip (one row on desktop, a menu drawer on a
// phone), paints config.brandLogo, and marks the current page with
// aria-current. The footer renders config.footerGroups so every policy and
// support page stays linkable. The header hosts the Sign in with Google
// control (AccountArea); the checkout controls live on the pricing page's
// plan cards.

import { usePathname } from "next/navigation";
import { useState } from "react";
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

import { SiteEvents } from "../SiteEvents";
import { AccountArea } from "../AccountArea";

export function SiteHeader({ config, currentPath }: ChromeProps) {
  const pathname = usePathname();
  const path = currentPath ?? pathname ?? "/";
  const strings = uiStringsFor(config.language);
  const [menuOpen, setMenuOpen] = useState(false);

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
          {config.nav.map((link) => (
            <a key={link.href} href={link.href} aria-current={isCurrent(path, link.href) ? "page" : undefined}>
              {link.label}
            </a>
          ))}
        </nav>
        <AccountArea />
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
          <AccountArea layout="list" />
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
                  <a href={link.href}>{link.label}</a>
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
