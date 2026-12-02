/** Where a parent first came from: a coarse bucket, never the full URL.
 *
 *  Used by the anonymous usage counter (lib/usage.ts) and by Vercel Web Analytics
 *  (components/WebAnalytics.tsx). Order of evidence:
 *  1. ?utm_source=… on the link (e.g. the Instagram link in bio)
 *  2. the in-app browser (Instagram and Facebook open links inside their own app)
 *  3. the referring website
 *  Nothing else: no full referrer URL, no search terms.
 */

export const SOURCES = [
  'instagram',
  'facebook',
  'tiktok',
  'whatsapp',
  'search',
  'baby-prep',
  'other',
  'direct',
] as const;

export type Source = (typeof SOURCES)[number];

export const SOURCE_LABELS: Record<Source, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
  search: 'Google and other search',
  'baby-prep': 'Baby Prep (list.domela.app)',
  other: 'Another website',
  direct: 'Typed in or no link info',
};

export function isSource(value: unknown): value is Source {
  return typeof value === 'string' && (SOURCES as readonly string[]).includes(value);
}

const UTM_ALIASES: Record<string, Source> = {
  instagram: 'instagram',
  ig: 'instagram',
  insta: 'instagram',
  facebook: 'facebook',
  fb: 'facebook',
  tiktok: 'tiktok',
  tt: 'tiktok',
  whatsapp: 'whatsapp',
  wa: 'whatsapp',
  google: 'search',
  search: 'search',
  'baby-prep': 'baby-prep',
  babyprep: 'baby-prep',
  list: 'baby-prep',
};

function fromHost(host: string): Source | null {
  const h = host.toLowerCase().replace(/^www\./, '');
  const is = (domain: string) => h === domain || h.endsWith(`.${domain}`);
  if (is('instagram.com')) return 'instagram';
  if (is('facebook.com') || is('fb.com') || is('messenger.com')) return 'facebook';
  if (is('tiktok.com')) return 'tiktok';
  if (is('whatsapp.com') || is('wa.me')) return 'whatsapp';
  if (h === 'list.domela.app') return 'baby-prep';
  if (/(^|\.)google\.[a-z.]+$/.test(h) || is('bing.com') || is('duckduckgo.com') || is('ecosia.org') || is('yahoo.com')) {
    return 'search';
  }
  return null;
}

/** Works out the source of this visit. `ownHosts` are ignored as referrers (moving around the app). */
export function sourceFromVisit(input: {
  search: string;
  referrer: string;
  userAgent: string;
  ownHosts: readonly string[];
}): Source {
  try {
    const utm = new URLSearchParams(input.search).get('utm_source');
    if (utm) return UTM_ALIASES[utm.trim().toLowerCase()] ?? 'other';
  } catch {
    /* ignore a malformed query */
  }

  if (/Instagram/.test(input.userAgent)) return 'instagram';
  if (/FBAN|FBAV|FB_IAB/.test(input.userAgent)) return 'facebook';

  if (!input.referrer) return 'direct';
  let host: string;
  try {
    host = new URL(input.referrer).hostname;
  } catch {
    return 'direct';
  }
  const own = input.ownHosts.map((x) => x.toLowerCase().replace(/^www\./, ''));
  if (own.includes(host.toLowerCase().replace(/^www\./, ''))) return 'direct';
  return fromHost(host) ?? 'other';
}
