'use client';

import { useState } from 'react';
import { loadSample } from '../lib/sample.ts';
import { encodeSnapshot } from '../lib/share.ts';
import { track } from '../lib/trial.ts';

/** "What they get" — a small, real-looking phone showing the caregiver's guide.
 *
 *  A new parent cannot picture a "household guide" from a sentence. This shows
 *  the three things that make it worth doing (allergies first, today's plan, they
 *  can ask) and opens the full example exactly as a babysitter would see it,
 *  without adding anything to the parent's own households.
 */
export function GuidePreview() {
  const [opening, setOpening] = useState(false);

  async function openExample() {
    setOpening(true);
    try {
      const { household, handover } = loadSample();
      const payload = await encodeSnapshot({ v: 1, household, handover, trip: null });
      track('sample');
      window.location.href = `/c#${payload}`;
    } catch {
      setOpening(false);
    }
  }

  return (
    <button type="button" className="preview-card" onClick={openExample} disabled={opening}>
      <span className="preview-copy">
        <span className="preview-kicker">What they get</span>
        <span className="preview-title">One link. Everything in it.</span>
        <span className="preview-points">
          <span>
            <i aria-hidden="true">✓</i> Allergies first
          </span>
          <span>
            <i aria-hidden="true">✓</i> The day, hour by hour
          </span>
          <span>
            <i aria-hidden="true">✓</i> They can ask it questions
          </span>
        </span>
        <span className="preview-open">{opening ? 'Opening…' : 'Open the example →'}</span>
      </span>

      <span className="preview-phone" aria-hidden="true">
        <span className="pp-screen">
          <span className="pp-chip">Weekend</span>
          <span className="pp-hello">Hello Margaret.</span>
          <span className="pp-safety">⚠ Léa: kiwi allergy</span>
          <span className="pp-row">
            <b>12:30</b> Lunch
          </span>
          <span className="pp-row pp-now">
            <b>13:15</b> Nap
          </span>
          <span className="pp-row">
            <b>18:00</b> Walk Pomme
          </span>
          <span className="pp-row">
            <b>19:15</b> Bedtime
          </span>
          <span className="pp-ask">Where are the spare nappies?</span>
        </span>
      </span>
    </button>
  );
}
