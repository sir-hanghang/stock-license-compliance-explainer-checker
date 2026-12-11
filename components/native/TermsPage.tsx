// The terms of service: a document sheet with an on-this-page index on
// desktop (nine sections).

import { DocPage } from "./DocPage";
import type { NativeRouteProps } from "./registry";

export default function TermsPage(props: NativeRouteProps) {
  return <DocPage {...props} withAside />;
}
