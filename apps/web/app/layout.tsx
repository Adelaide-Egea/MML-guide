import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/figtree';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import './globals.css';
import { SkipToContent } from '../components/Chrome.tsx';
import { SiteFooter } from '../components/SiteFooter.tsx';
import { TrialBeacon } from '../components/TrialBeacon.tsx';
import { WebAnalytics } from '../components/WebAnalytics.tsx';

export const metadata: Metadata = {
  metadataBase: new URL('https://domela.app'),
  title: 'Domela — the household guide',
  description: 'Everything they need while you are not there.',
  openGraph: {
    title: 'Domela — the household guide',
    description: 'Everything you need while they are away.',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f1e9' },
    { media: '(prefers-color-scheme: dark)', color: '#1a201d' },
  ],
  /* So env(safe-area-inset-*) is real on iPhone, not 0. */
  viewportFit: 'cover',
};

const THEME_SCRIPT = `
try {
  var stored = localStorage.getItem('theme');
  var dark = stored ? stored === 'dark'
    : window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (dark) document.documentElement.setAttribute('data-theme', 'dark');
} catch (e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <style>{`:root{
          --font-display: "Fraunces Variable", Georgia, serif;
          --font-ui: "Figtree Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }`}</style>
      </head>
      <body>
        <SkipToContent />
        <TrialBeacon />
        <div id="content" tabIndex={-1}>{children}</div>
        <SiteFooter />
        <WebAnalytics />
      </body>
    </html>
  );
}
