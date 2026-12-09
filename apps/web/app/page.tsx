'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  DEFAULT_EXPECTATION,
  durationFromScenario,
  guideCoverage,
  type Handover,
  type SubjectKind,
  subjectLabel,
} from '@mml/core';
import { Badge } from '../components/Chrome.tsx';
import { Mark } from '../components/Mark.tsx';
import { ART_BG, ChildArt, HomeArt, PetArt, PhoneArt, SuitcaseArt } from '../components/Art.tsx';
import { GuidePreview } from '../components/GuidePreview.tsx';
import { KIND_HINT, KIND_LABEL, useActions, useAppState } from '../lib/store.ts';
import { loadSample } from '../lib/sample.ts';
import { track } from '../lib/trial.ts';

const KINDS: readonly SubjectKind[] = ['child', 'pet', 'place'];

/** Friendly tiles for the first question. A drawing plus a word, never colour alone. */
const KIND_TILE: Record<
  SubjectKind,
  { Art: (p: { size?: number }) => React.JSX.Element; label: string; bg: string }
> = {
  child: { Art: ChildArt, label: 'A child', bg: ART_BG.blush },
  pet: { Art: PetArt, label: 'A pet', bg: ART_BG.blue },
  place: { Art: HomeArt, label: 'The home', bg: ART_BG.sage },
};

/** The readiness gaps come from core as short codes; parents see plain words. */
function gapLabel(gap: string): string {
  if (gap === 'No emergency number') return 'Add an emergency contact';
  if (gap === 'Country blank') return 'Pick your country (for 999 / 112)';
  if (gap === 'Bedtime blank') return 'Add bedtime';
  if (gap === 'Caregiver name blank') return 'Say who it is for';
  const [name, rest] = gap.split(':').map((part) => part.trim());
  if (rest === 'allergies blank') return `${name}: allergies (or “none”)`;
  if (rest === 'emergency blank') return `${name}: what to do in an emergency`;
  return gap;
}

export default function Home() {
  const { household, handovers, trips, sampleId } = useAppState();
  const actions = useActions();
  const [adding, setAdding] = useState<SubjectKind | null>(null);
  const [name, setName] = useState('');
  const [switching, setSwitching] = useState(false);

  const empty = household.subjects.length === 0;
  const guides = handovers.filter((h) => h.householdId === household.id);
  const awayTrips = trips.filter((t) => t.householdId === household.id);
  const isSample = household.id === sampleId;

  function add(event: React.FormEvent) {
    event.preventDefault();
    if (!adding || !name.trim()) return;
    actions.addSubject(adding, name.trim());
    setName('');
    setAdding(null);
  }

  function showExample() {
    const { household: sample, handover, presets, trips: sampleTrips } = loadSample();
    actions.addSample(sample, handover, presets, sampleTrips);
    track('sample');
  }

  /** Leave the example in one tap: new blank household, sample gone from the list. */
  function startYourOwn() {
    actions.addHousehold('');
    setSwitching(false);
  }

  const addForm =
    adding === null ? null : (
      <form className="card stack" onSubmit={add} style={{ marginTop: 'var(--space-3)' }}>
        <div className="field">
          <label htmlFor="new-name">
            {adding === 'place' ? 'What do you call it?' : 'Their name'}
          </label>
          <span className="hint">{KIND_HINT[adding]}</span>
          <input
            id="new-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={adding === 'place' ? 'The flat' : adding === 'pet' ? 'Pomme' : 'Léa'}
            autoFocus
          />
        </div>
        <div className="row">
          <button type="submit" className="btn" disabled={!name.trim()}>
            Add
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              setAdding(null);
              setName('');
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    );

  const tiles = (compact: boolean) => (
    <div className={compact ? 'kind-tiles compact' : 'kind-tiles'}>
      {KINDS.map((kind) => (
        <button
          key={kind}
          type="button"
          className="kind-tile"
          aria-pressed={adding === kind}
          onClick={() => setAdding(kind)}
        >
          <span className="kind-tile-icon" style={{ background: KIND_TILE[kind].bg }} aria-hidden="true">
            {(() => {
              const Art = KIND_TILE[kind].Art;
              return <Art size={compact ? 26 : 50} />;
            })()}
          </span>
          {compact ? `+ ${KIND_LABEL[kind]}` : KIND_TILE[kind].label}
        </button>
      ))}
    </div>
  );

  return (
    <main className={empty ? "shell handover-start" : "shell"}>
      <div className="crown no-print">
        <span className="handover-brand"><Mark size={30} />Domela</span>
        {/* Always here, even with one household. It is how you find out you can have
            a second, and it is the only way back into the sample once you have left
            it. */}
        <button
          type="button"
          className="house-switch"
          onClick={() => setSwitching((open) => !open)}
          aria-expanded={switching}
          aria-haspopup="listbox"
          aria-label={`Household: ${household.name || 'My home'}. Change household.`}
        >
          <span>{household.name || 'My home'}</span>
          <span aria-hidden="true">⌄</span>
        </button>
      </div>

      {switching && (
        <HouseSwitcher
          onDone={() => setSwitching(false)}
          onSample={() => {
            showExample();
            setSwitching(false);
          }}
        />
      )}

      {isSample && (
        <div className="example-note">
          <p>
            <strong>You are looking at an example.</strong> Tap around, nothing here is yours.
          </p>
          <div className="row-wrap">
            <button type="button" className="btn" onClick={startYourOwn}>
              Start my own
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => actions.removeSample()}
            >
              Remove example
            </button>
          </div>
        </div>
      )}

      {empty ? (
        <div className="handover-intro">
          <section className="welcome" style={{ paddingBottom: 'var(--space-5)' }}>
            <h1 className="display welcome-title">Leave the house without the long text message.</h1>
            <p>
              Write the routines once. Send one link to the babysitter, grandparent or pet
              sitter. No account needed.
            </p>
          </section>


          <section className="handover-start-actions">
            <p className="step-label">Step 1 of 3</p>
            <h2 className="eyebrow" style={{ marginBottom: 'var(--space-3)' }}>
              Who are you leaving notes about?
            </h2>
            {tiles(false)}
            {addForm}
          </section>

          {!sampleId && <GuidePreview />}

          {!sampleId && adding === null && (
            <p style={{ marginTop: 'var(--space-5)', textAlign: 'center' }}>
              <button type="button" className="btn btn-quiet" onClick={showExample}>
                Or look around an example household
              </button>
            </p>
          )}
        </div>
      ) : (
        <>
          <Readiness />

          <section className="stack home-section">
            <h2 className="eyebrow">Who you are leaving</h2>
            <div className="card rows">
              {household.subjects.map((subject) => (
                <Link
                  key={subject.id}
                  href={`/subjects/${subject.id}`}
                  className="rows-item row card-link"
                >
                  <Badge subject={subject} />
                  <span className="grow">
                    <strong>{subjectLabel(subject)}</strong>
                    <span className="muted" style={{ display: 'block' }}>
                      {subject.entries.length === 0
                        ? 'Tap to add notes'
                        : `${subject.entries.length} ${subject.entries.length === 1 ? 'note' : 'notes'}`}
                    </span>
                  </span>
                  <span aria-hidden="true" className="muted">
                    →
                  </span>
                </Link>
              ))}
            </div>
            {tiles(true)}
            {addForm}
          </section>

          <section className="stack home-section">
            <div className="spread">
              <h2 className="eyebrow">Your guides</h2>
              {guides.length > 0 && <Link className="btn btn-secondary btn-inline" href="/guide/new">New guide</Link>}
            </div>
            {guides.length > 0 ? (
              <div className="card rows">
                {guides.map((handover) => (
                  <Link
                    key={handover.id}
                    href={`/guide/${handover.id}`}
                    className="rows-item row card-link"
                  >
                    <span className="grow">
                      <strong>{handover.caregiverName || 'Untitled guide'}</strong>
                      <span className="muted" style={{ display: 'block' }}>
                        {handover.caregiverRelationship || 'Caregiver'}
                      </span>
                    </span>
                    <span aria-hidden="true" className="muted">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="muted">None yet. Your first one takes about two minutes.</p>
            )}
          </section>

          <section className="stack home-section">
            <h2 className="eyebrow">More</h2>
            <div className="card rows">
              <Link href="/household" className="rows-item row card-link">
                <span className="kind-tile-icon more-icon" style={{ background: ART_BG.blue }} aria-hidden="true">
                  <PhoneArt size={30} />
                </span>
                <span className="grow">
                  <strong>Contacts and daily routine</strong>
                  <span className="muted" style={{ display: 'block' }}>
                    Numbers, meals, naps, bedtime
                  </span>
                </span>
                <span aria-hidden="true" className="muted">→</span>
              </Link>
              <Link href={awayTrips.length > 0 ? `/away/${awayTrips[0]!.id}` : '/away/new'} className="rows-item row card-link">
                <span className="kind-tile-icon more-icon" style={{ background: ART_BG.sage }} aria-hidden="true">
                  <SuitcaseArt size={30} />
                </span>
                <span className="grow">
                  <strong>Plan a trip</strong>
                  <span className="muted" style={{ display: 'block' }}>
                    {awayTrips.length > 0
                      ? `${awayTrips[0]!.title}${awayTrips.length > 1 ? ` + ${awayTrips.length - 1} more` : ''}`
                      : 'A packing list for everyone'}
                  </span>
                </span>
                <span aria-hidden="true" className="muted">→</span>
              </Link>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

/** One clear next step: a progress bar, plain-words to-dos, one main button. */
function Readiness() {
  const { household, handovers } = useAppState();
  const guides = handovers.filter((h) => h.householdId === household.id);
  const latest = guides[0] ?? null;

  const draft: Handover = useMemo(
    () => ({
      id: 'draft',
      householdId: household.id,
      caregiverName: '',
      caregiverRelationship: '',
      scenario: 'weekend',
      duration: durationFromScenario('weekend'),
      expectation: DEFAULT_EXPECTATION.weekend,
      language: 'en',
      subjectIds: [],
      importantNotes: [],
      extra: '',
      signOff: '',
      tripId: null,
      entryRecaps: {},
    }),
    [household.id],
  );

  const coverage = guideCoverage(household, latest ?? draft);
  const sendHref = latest ? `/guide/${latest.id}` : '/guide/new';

  function gapHref(gap: string): string {
    if (gap === 'No emergency number') return '/household#contacts';
    if (gap === 'Country blank') return '/household#details';
    if (gap === 'Bedtime blank') return '/household#routine';
    if (gap === 'Caregiver name blank') return sendHref;
    const name = gap.split(':')[0]?.trim();
    const subject = household.subjects.find((s) => s.name === name);
    return subject ? `/subjects/${subject.id}#safety` : '/household';
  }

  if (coverage.total === 0) {
    return (
      <section className="welcome readiness">
        <h1 className="display">Ready when you are</h1>
        <Link href={sendHref} className="btn" style={{ marginTop: 'var(--space-4)' }}>
          Create a guide to send
        </Link>
      </section>
    );
  }

  // "Who it is for" is answered inside the send flow, so it is not a chore here.
  const todos = coverage.gaps.filter((g) => g !== 'Caregiver name blank');
  const total = coverage.total - 1; // the caregiver-name tick is always one of them
  const done = Math.max(0, total - todos.length);
  const pct = total > 0 ? Math.round((done / total) * 100) : 100;

  return (
    <section className="welcome readiness" style={{ paddingBottom: 'var(--space-4)' }}>
      <p className="step-label">{todos.length > 0 ? 'Step 2 of 3' : 'Step 3 of 3'}</p>
      <h1 className="display">
        {todos.length === 0
          ? 'Ready to send'
          : todos.length === 1
            ? 'One thing left'
            : `${todos.length} quick things left`}
      </h1>
      <div
        className="progress"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${done} of ${total} done`}
      >
        <span style={{ width: `${pct}%` }} />
      </div>

      {todos.length > 0 && (
        <div className="card todo-list" style={{ marginBottom: 'var(--space-4)' }}>
          {todos.map((gap, index) => (
            <Link key={`${index}-${gap}`} href={gapHref(gap)} className="todo-item">
              <span className="todo-circle" aria-hidden="true" />
              <span className="grow">{gapLabel(gap)}</span>
              <span aria-hidden="true" className="muted">
                →
              </span>
            </Link>
          ))}
        </div>
      )}

      <Link href={sendHref} className={todos.length > 0 ? 'btn btn-secondary' : 'btn'}>
        {latest ? `Send ${latest.caregiverName ? `to ${latest.caregiverName}` : 'the guide'}` : 'Send to someone'}
      </Link>
      {todos.length > 0 && (
        <p className="muted" style={{ marginTop: 'var(--space-2)', textAlign: 'center' }}>
          You can send now and fill these in later.
        </p>
      )}
    </section>
  );
}

function HouseSwitcher({
  onDone,
  onSample,
}: {
  onDone: () => void;
  onSample: () => void;
}) {
  const { households, household, sampleId } = useAppState();
  const actions = useActions();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');

  const realHouseholds = households.filter((h) => h.id !== sampleId);
  const sample = sampleId ? households.find((h) => h.id === sampleId) : undefined;

  return (
    <div
      className="card rows"
      style={{ marginBottom: 'var(--space-5)' }}
      role="listbox"
      aria-label="Households"
    >
      {realHouseholds.map((h) => (
        <button
          key={h.id}
          type="button"
          className="rows-item row house-option"
          role="option"
          aria-selected={h.id === household.id}
          onClick={() => {
            actions.selectHousehold(h.id);
            onDone();
          }}
        >
          <span className="grow">
            <strong>{h.name || 'Unnamed household'}</strong>
            <span className="muted" style={{ display: 'block' }}>
              {`${h.subjects.length} to look after`}
            </span>
          </span>
          {h.id === household.id && <span aria-hidden="true">✓</span>}
        </button>
      ))}

      {sample && (
        <div className="rows-item stack-tight" style={{ borderTop: '1px solid var(--hairline)' }}>
          <span className="hint">Example — not one of your households</span>
          <div className="row">
            <button
              type="button"
              className="btn btn-quiet grow"
              onClick={() => {
                actions.selectHousehold(sample.id);
                onDone();
              }}
              style={{ justifyContent: 'flex-start' }}
            >
              {sample.name || 'Example'}
              {household.id === sample.id ? ' ✓' : ''}
            </button>
            <button
              type="button"
              className="btn btn-quiet btn-inline"
              onClick={() => {
                actions.removeSample();
                onDone();
              }}
            >
              Remove
            </button>
          </div>
        </div>
      )}

      <div className="rows-item stack-tight">
        {naming ? (
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              actions.addHousehold(name.trim());
              setName('');
              setNaming(false);
              onDone();
            }}
          >
            <input
              className="input grow"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="The country house"
              aria-label="Household name"
              autoFocus
            />
            <button type="submit" className="btn btn-inline" disabled={!name.trim()}>
              Add
            </button>
          </form>
        ) : (
          <button type="button" className="btn btn-quiet" onClick={() => setNaming(true)}>
            + Another household
          </button>
        )}

        {!sampleId && (
          <button type="button" className="btn btn-quiet" onClick={onSample}>
            See an example
          </button>
        )}
      </div>
    </div>
  );
}
