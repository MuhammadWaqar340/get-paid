/**
 * Where people reach Get Paid outside the app: the support email and the website.
 *
 * Settings links here, the privacy policy uses the email, and
 * scripts/site/build-site.mjs builds the website in site/ from the same values.
 * No React Native imports here, so Node can load it.
 */

/** The company that makes Get Paid. */
export const COMPANY_NAME = 'WackiSpace';
export const COMPANY_URL = 'https://wackispace.com';

/** The WackiSpace YouTube channel. */
export const YOUTUBE_URL = 'https://www.youtube.com/@WackiSpace';

/** Where people write for help, privacy questions or account deletion. */
export const SUPPORT_EMAIL = 'support@wackispace.com';

/** The Get Paid website (Cloudflare Pages, served from site/ on main). */
export const SITE_HOST = 'getpaid.wackispace.com';
export const SITE_URL = `https://${SITE_HOST}`;

export const SITE_PAGES = {
  home: `${SITE_URL}/`,
  help: `${SITE_URL}/help/`,
  privacy: `${SITE_URL}/privacy/`,
  terms: `${SITE_URL}/terms/`,
  deleteData: `${SITE_URL}/delete-data/`,
} as const;

/** A mailto: link to support that already says which app it is about. */
export function supportMailto(details?: string): string {
  const subject = 'Get Paid help';
  const body = details ? `\n\n\n---\n${details}` : '';
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
}
