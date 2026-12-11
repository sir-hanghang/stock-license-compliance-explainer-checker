// The privacy policy: a document sheet with an on-this-page index on desktop
// (six sections).

import { DocPage } from "./DocPage";
import type { NativeRouteProps } from "./registry";

export default function PrivacyPage(props: NativeRouteProps) {
  return <DocPage {...props} withAside />;
}
