"use client";

// The site's chrome: header (brand, nav, account, phone menu) and footer
// (brand note, link groups, smallprint). Config comes in as props from the
// page; every word the chrome writes itself comes from lib/ui-strings.ts.

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { AccountArea } from "../AccountArea";
import { uiStringsFor } from "../../lib/ui-strings";

type NavLink = { label?: string; href: string };
type FooterGroup = { heading?: string; links?: NavLink[] };
type BrandLogo = string | { src?: string; alt?: string } | undefined;

function navOf(config: SiteConfig): NavLink[] {
  const raw = (config as unknown as { nav?: NavLink[] }).nav;
  return Array.isArray(raw) ? raw : [];
}
function groupsOf(config: SiteConfig): FooterGroup[] {
  const raw = (config as unknown as { footerGroups?: FooterGroup[] }).footerGroups;
  return Array.isArray(raw) ? raw : [];
}
function logoSrc(config: SiteConfig): string | undefined {
  const logo = (config as unknown as { brandLogo?: BrandLogo }).brandLogo;
  if (!logo) return undefined;
  return typeof logo === "string" ? logo : logo.src;
}
export function planName(planId: string): string {
  if (planId === "free") return "Free";
  if (planId.startsWith("pro")) return "Pro";
  if (planId.startsWith("studio")) return "Studio";
  return planId.charAt(0).toUpperCase() + planId.slice(1);
}

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  const here = pathname.endsWith("/") && pathname !== "/" ? pathname : `${pathname}/`;
  const there = href.endsWith("/") && href !== "/" ? href : `${href}/`;
  if (href.startsWith("/#")) return false;
  return here === there || (href !== "/" && here.startsWith(there));
}

export function SiteHeader({ config }: { config: SiteConfig }) {
  const strings = uiStringsFor(config.language);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // The sign-in control renders only when Google credentials are connected
  // (GET /api/auth/config). Until then the site launches free-first: no
  // sign-in control anywhere, not even a disabled "coming soon" one.
  const [signInReady, setSignInReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/config", { headers: { accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { sign_in_ready?: boolean } | null) => {
        if (!cancelled && data?.sign_in_ready) setSignInReady(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const nav = navOf(config);
  const logo = logoSrc(config);
  const brandName = (config as unknown as { brandName?: string }).brandName ?? config.title;
  const links = nav.map((item) => {
    const current = isActive(pathname, item.href);
    return (
      <a key={item.href} href={item.href} aria-current={current ? "page" : undefined}>
        {item.label ?? item.href}
      </a>
    );
  });
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">{strings.chrome.skip}</a>
      <div className="header-inner">
        <a className="brand" href="/" aria-label={brandName}>
          {logo ? <img src={logo} alt="" width={34} height={34} /> : null}
          <span className="brand-name">{brandName}</span>
        </a>
        <nav className="site-nav" aria-label={strings.chrome.navPrimary}>
          {links}
        </nav>
        <span className="header-spacer" />
        {signInReady ? (
          <AccountArea className="header-account" planName={planName} pricingHref="/pricing/" />
        ) : null}
        <button
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <svg aria-hidden="true" width="18" height="14" viewBox="0 0 18 14" fill="none">
            {open ? (
              <path d="M2 2l14 10M16 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M1 2h16M1 7h16M1 12h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
          {open ? strings.chrome.menuClose : strings.chrome.menuOpen}
        </button>
      </div>
      {open ? (
        <div id="site-menu" className="mobile-menu">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label ?? item.href}
            </a>
          ))}
          {signInReady ? (
            <AccountArea layout="list" planName={planName} pricingHref="/pricing/" />
          ) : null}
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const strings = uiStringsFor(config.language);
  const logo = logoSrc(config);
  const brandName = (config as unknown as { brandName?: string }).brandName ?? config.title;
  const footerNote = (config as unknown as { footerNote?: string }).footerNote ?? strings.chrome.footerNote;
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          {logo ? <img src={logo} alt="" width={34} height={34} /> : null}
          <span className="brand-name">{brandName}</span>
          <p className="footer-note">{footerNote}</p>
        </div>
        {groupsOf(config).map((group, index) => (
          <nav className="footer-group" key={group.heading ?? index} aria-label={group.heading}>
            <h2>{group.heading}</h2>
            <ul>
              {(group.links ?? []).map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label ?? link.href}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="footer-smallprint">© {new Date().getFullYear()} {brandName}</p>
    </footer>
  );
}

export default SiteHeader;
