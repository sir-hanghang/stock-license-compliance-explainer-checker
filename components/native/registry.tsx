import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AboutPage from "./AboutPage";
import ContactPage from "./ContactPage";
import AdobeStockMerchandisePage from "./AdobeStockMerchandisePage";
import AdobeStockSellingTemplatesPage from "./AdobeStockSellingTemplatesPage";
import AdobeStockSocialMediaAdsPage from "./AdobeStockSocialMediaAdsPage";
import CookiesPage from "./CookiesPage";
import IstocClientWebsitePage from "./IstockClientWebsitePage";
import MethodologyPage from "./MethodologyPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/adobe-stock-license-for-merchandise/": AdobeStockMerchandisePage,
  "/adobe-stock-license-for-selling-templates/": AdobeStockSellingTemplatesPage,
  "/adobe-stock-license-social-media-ads/": AdobeStockSocialMediaAdsPage,
  "/about/": AboutPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/istock-license-client-website/": IstocClientWebsitePage,
  "/methodology/": MethodologyPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
};

