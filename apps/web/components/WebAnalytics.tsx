'use client';

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

/** Vercel Web Analytics: page visits, where visitors came from, country, device.
 *  Cookieless. Before anything is sent:
 *  - the private /admin page is not counted;
 *  - ids in links (guides, trips, caregiver links) become ":id", so no guide id leaves the app;
 *  - the query string is dropped except utm_* (keeps "came from Instagram", drops tester codes).
 */
export function WebAnalytics() {
  return <Analytics beforeSend={cleanEvent} />;
}

const ID_ROUTES: readonly RegExp[] = [
  /^\/(guide|away|subjects)\/(?!new(?:\/|$))[^/]+/,
  /^\/c\/s\/[^/]+/,
];

export function cleanEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  let url: URL;
  try {
    url = new URL(event.url);
  } catch {
    return null;
  }
  if (url.pathname.startsWith('/admin')) return null;

  let path = url.pathname;
  for (const pattern of ID_ROUTES) {
    path = path.replace(pattern, (match) => match.replace(/\/[^/]+$/, '/:id'));
  }
  const kept = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    if (key.startsWith('utm_')) kept.set(key, value.slice(0, 64));
  }
  const query = kept.toString();
  return { ...event, url: `${url.origin}${path}${query ? `?${query}` : ''}` };
}
