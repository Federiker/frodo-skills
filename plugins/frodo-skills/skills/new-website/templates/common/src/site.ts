import type { MessageKey } from "./strings";

/** The site's public address; SITE_URL in the environment replaces it (a preview, say). */
export const SITE_URL = "%%url%%";

/** A link of the header or the footer: the page's path, without its language, and its label. */
export interface SiteLink {
  path: string;
  label: MessageKey;
}

/** The header's links, in order. */
export const NAVIGATION: SiteLink[] = [
@@if about
  { path: "/about/", label: "common.about" },
@@end
@@if guide
  { path: "/guide/", label: "common.guide" },
@@end
@@if blog
  { path: "/blog/", label: "common.blog" },
@@end
@@if faq
  { path: "/faq/", label: "common.faq" },
@@end
@@if contact
  { path: "/contact/", label: "common.contact" },
@@end
];

/** The footer's links, in order. */
export const FOOTER: SiteLink[] = [
@@if faq
  { path: "/faq/", label: "common.faq" },
@@end
@@if contact
  { path: "/contact/", label: "common.contact" },
@@end
  { path: "/privacy/", label: "common.privacy" },
  { path: "/credits/", label: "common.credits" },
];

/** The site's one button in the header, or nothing. */
export const HEADER_ACTION: SiteLink | undefined = undefined;
@@if contact

/** Where visitors write; empty, the contact page shows no address. It is public: only one meant to be published. */
export const CONTACT_EMAIL: string = "%%contactEmail%%";
@@end
