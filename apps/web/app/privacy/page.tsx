import Link from 'next/link';
import { TopBar } from '../../components/Chrome.tsx';

// Who is responsible for the data (UK GDPR art. 13). Set both in Vercel → Settings → Environment Variables.
const CONTROLLER = process.env.DOMELA_CONTROLLER_NAME ?? '';
const CONTACT = process.env.DOMELA_CONTACT_EMAIL ?? '';

export const metadata = {
  title: 'Privacy — Domela',
  description: 'What Domela stores, what it does not, and what never leaves your device.',
};

export default function PrivacyPage() {
  return (
    <main className="shell read">
      <TopBar title="Privacy" back="/" />

      <h1 className="display" style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-4)' }}>
        Your household stays on your device
      </h1>

      <p className="lede">
        Domela is built so the knowledge of your house — including anything about
        children, pets, keys, and routines — is not uploaded to us by default.
      </p>

      <section className="stack" style={{ marginTop: 'var(--space-6)' }}>
        <h2>What stays on this phone or computer</h2>
        <ul className="plain-list">
          <li>Household names, people, pets, and places</li>
          <li>Guide entries, photos, and routines</li>
          <li>Safety notes</li>
        </ul>
        <p>
          These live in your browser’s local storage and, for photos, IndexedDB.
          Clearing site data for this site deletes them. We do not receive a copy.
        </p>
      </section>

      <section className="stack" style={{ marginTop: 'var(--space-6)' }}>
        <h2>What we never collect from your guide</h2>
        <ul className="plain-list">
          <li>No account. No email required to use the app.</li>
          <li>No sale of data. No advertising profiles.</li>
          <li>
            We count anonymous usage so we know the app works: which screens are opened and when a
            guide is created or sent. Each browser gets a random number instead of a name. We never
            send names, guide text, photos or questions with these counts. We also note, as one
            word, where this browser first came from (for example Instagram, a search engine or
            typed in), so we know which posts help people find Domela.
          </li>
          <li>
            We use Vercel Web Analytics to count visits: which page, which website or app sent you,
            your country and type of device. It uses no cookies, does not keep your IP address and
            does not build a profile of you. Links to your guides are counted without their private
            id. You can stop all counting by blocking or clearing site data for this site.
          </li>
          <li>No uploading of photos or guide text to Domela servers in ordinary use.</li>
          <li>
            Short caregiver links expire after 14 days. The guide for that
            visit is stored temporarily so the babysitter gets a link that fits in WhatsApp. After
            it expires, the short link stops working. If a short link cannot be made, the app offers a longer link containing the guide itself. That link has no automatic expiry. Photos are included only if you tick “Include photos
            in this link” — anyone with the link can then see them.
          </li>
          <li>
            App updates keep what you already saved on this device. A backup copy of your
            household is kept locally so a bad upgrade does not wipe guides, trips, or notes.
          </li>
        </ul>
      </section>

      <section className="stack" style={{ marginTop: 'var(--space-6)' }}>
        <h2>Health details</h2>
        <p>
          You may write health details into a guide, such as a child’s allergies, medicines or an
          inhaler. That is sensitive information, so treat it with care:
        </p>
        <ul className="plain-list">
          <li>It stays on your device unless you send a caregiver link.</li>
          <li>
            A caregiver link includes the health details you chose to share so the
            person looking after them can read it. Only send it to that person.
          </li>
          <li>Ask never sends safety notes to the AI provider.</li>
          <li>Write only what the caregiver needs to know.</li>
        </ul>
      </section>

      <section className="stack" style={{ marginTop: 'var(--space-6)' }}>
        <h2>Ask (optional)</h2>
        <p>
          If you use <strong>Ask</strong>, the question and the selected guide
          snippets needed to answer it are sent to our AI provider, Anthropic, so an
          answer can be written. Answers come only from what is in the guide. Safety
          fields are excluded from that request. If Ask is not configured, nothing is
          sent and the app still works offline for reading the guide.
        </p>
      </section>

      <section className="stack" style={{ marginTop: 'var(--space-6)' }}>
        <h2>Trial usage (anonymous)</h2>
        <p>
          During early trials we record only coarse, anonymous events:{' '}
          <em>app opened</em>, <em>guide opened</em>, <em>Ask used</em>. These
          events do not include names, addresses, guide text, photos, or questions.
          An optional trial code from your invite link may be included so we can
          see whether that household opened the app more than once — still without
          reading what is inside it.
        </p>
      </section>

      <section className="stack" style={{ marginTop: 'var(--space-6)' }}>
        <h2>Who runs Domela</h2>
        <p>
          {CONTROLLER ? `Domela is run by ${CONTROLLER}, who is responsible for this data.` : 'Domela is run by its founder, who is responsible for this data.'}{' '}
          {CONTACT ? (
            <>
              Questions, or want something deleted? Email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
            </>
          ) : null}{' '}
          You can also complain to the Information Commissioner’s Office (ico.org.uk).
        </p>
      </section>

      <section className="stack disclaimer" style={{ marginTop: 'var(--space-6)' }}>
        <h2>Disclaimer</h2>
        <p>
          Domela is a household reference tool. It is not medical advice, not a
          monitoring or surveillance product, and not a substitute for clear
          conversation between adults. You are responsible for what you write in
          your guide and for who you share a device or link with.
        </p>
        <p>
          Domela does not store your household content on its servers in ordinary
          use, and does not share that content with third parties for advertising
          or profiling. See also <Link href="/data">Your data</Link>.
        </p>
      </section>
    </main>
  );
}
