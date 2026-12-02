'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  type CareSubject,
  type ChromeCopy,
  type GuideBlock,
  type Handover,
  type PackItem,
  type RoutineItem,
  type Trip,
  UnsafeGuideError,
  buildVerifiedGuide,
  chromeFor,
  localizeExpectation,
  localizeGuideHeading,
  matchCareLanguage,
  mergeRoutineRows,
  normalizeHandover,
  packingProgress,
  recapLines,
  routineItemLabel,
  subjectsFor,
} from '@mml/core';
import { LanguageToggle } from '../../components/LanguageToggle.tsx';
import { MediaThumb } from '../../components/MediaField.tsx';
import { PrintSheet } from '../../components/PrintSheet.tsx';
import { identityPair } from '../../lib/identity.ts';
import {
  loadCaregiverShareId,
  loadCaregiverSnapshot,
  persistCaregiverSnapshot,
} from '../../lib/caregiver-session.ts';
import { decodeSnapshot, installSnapshotMedia, type GuideSnapshot } from '../../lib/share.ts';
import { useActions } from '../../lib/store.ts';
import { linkifyPhones, telHref } from '../../lib/tel.ts';
import { track } from '../../lib/trial.ts';

/** Caregiver view — a hotel desk card, not a form.
 *
 *  Greeting, one safety line, a live timeline, photo notes, ask bar.
 *  Spec: DOMELA-VISUAL-SPEC §2.
 */
export default function CaregiverPage() {
  const [snapshot, setSnapshot] = useState<GuideSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState('en');
  const [focus, setFocus] = useState<'all' | string>('all');
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(() => minutesNow());
  /** When the parent approved bullet recaps, caregiver picks bullets or full notes. */
  const [notesMode, setNotesMode] = useState<'recap' | 'full'>('recap');
  const actions = useActions();

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');

    const open = async (decoded: GuideSnapshot, installMedia: boolean) => {
      if (installMedia) {
        try {
          await installSnapshotMedia(decoded);
        } catch {
          // Text still shows.
        }
      }
      setSnapshot(decoded);
      setLanguage(matchCareLanguage(decoded.handover.language || 'en').tag);
      track('caregiver_open', { ref: decoded.handover.id });
      persistCaregiverSnapshot(
        {
          ...decoded,
          handover: { ...decoded.handover, language: decoded.handover.language },
        },
        loadCaregiverShareId(),
      );
    };

    if (hash) {
      void decodeSnapshot(hash).then(async (decoded) => {
        if (!decoded) {
          setError('This link could not be read. Ask them to send it again.');
          return;
        }
        await open(decoded, true);
      });
      return;
    }

    const parsed = loadCaregiverSnapshot();
    if (parsed) {
      void open(parsed, false);
      return;
    }
    setError('This link has no guide in it.');
  }, []);

  useEffect(() => {
    if (!snapshot) return;
    persistCaregiverSnapshot(
      {
        ...snapshot,
        handover: { ...snapshot.handover, language },
      },
      loadCaregiverShareId(),
    );
  }, [language, snapshot]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMinutes(minutesNow()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const result = useMemo(() => {
    if (!snapshot) return null;
    try {
      const handover = normalizeHandover({ ...snapshot.handover, language });
      return {
        guide: buildVerifiedGuide(snapshot.household, handover),
        handover,
        household: snapshot.household,
        error: null as string | null,
      };
    } catch (err) {
      return {
        guide: null,
        handover: normalizeHandover({ ...snapshot.handover, language }),
        household: snapshot.household,
        error:
          err instanceof UnsafeGuideError ? err.message : 'This guide could not be built safely.',
      };
    }
  }, [snapshot, language]);

  const chrome = chromeFor(language);

  if (error) {
    return (
      <main className="shell hotel">
        <p className="muted">{error}</p>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="shell hotel">
        <p className="muted">{chrome.openingGuide}</p>
      </main>
    );
  }

  if (result.error || !result.guide) {
    return (
      <main className="shell hotel">
        <div className="critical stack-tight">
          <p>{result.error}</p>
        </div>
      </main>
    );
  }

  const { guide, handover, household } = result;
  const subjects = subjectsFor(household, handover);
  const critical = guide.blocks.filter((b) => b.critical);
  const inFocus = (b: GuideBlock) =>
    focus === 'all' || b.subjectId === focus || b.subjectId === undefined;
  const notes = guide.blocks.filter((b) => !b.critical && inFocus(b) && (b.body || b.media.length));
  const hasRecaps = notes.some((b) => Boolean(b.recap?.trim()));
  const routine = guide.routine.filter(
    (r) => focus === 'all' || r.appliesTo === focus || r.appliesTo === 'all',
  );
  const primary = subjects.find((s) => s.kind === 'child') ?? subjects[0];
  const tint = primary ? identityPair(primary.identity.colourToken).tint : '--id-dusk';
  const spine = spineForScenario(handover.scenario);
  const trip = snapshot?.trip ?? null;

  function togglePacked(itemId: string, packed: boolean) {
    if (!snapshot?.trip) return;
    const nextTrip: Trip = {
      ...snapshot.trip,
      updatedAt: new Date().toISOString(),
      items: snapshot.trip.items.map((item) =>
        item.id === itemId ? { ...item, packed } : item,
      ),
    };
    setSnapshot({ ...snapshot, trip: nextTrip });
    actions.setPackItemPacked(nextTrip.id, itemId, packed);
  }

  return (
    <main className="shell hotel" lang={language}>
      <PrintSheet
        guide={guide}
        household={household}
        handover={{ ...handover, language }}
        subjects={subjects}
        chrome={chrome}
      />
      <header className="hotel-top">
        <ScenarioChip chrome={chrome} handover={handover} tint={tint} />
        <LanguageToggle value={language} onChange={setLanguage} compact />
      </header>

      <Greeting chrome={chrome} handover={handover} />

      {critical.length > 0 && (
        <SafetyLine
          chrome={chrome}
          blocks={critical}
          open={safetyOpen}
          onToggle={() => setSafetyOpen((v) => !v)}
        />
      )}

      {subjects.length > 1 && spine !== 'bag' && (
        <div className="hotel-focus">
          <button
            type="button"
            className="hotel-focus-chip"
            aria-pressed={focus === 'all'}
            onClick={() => setFocus('all')}
          >
            {chrome.everyone}
          </button>
          {subjects.map((subject: CareSubject) => {
            const pair = identityPair(subject.identity.colourToken);
            return (
              <button
                key={subject.id}
                type="button"
                className="hotel-focus-chip"
                aria-pressed={focus === subject.id}
                onClick={() => setFocus(subject.id)}
                style={
                  focus === subject.id
                    ? { background: `var(${pair.tint})`, color: `var(${pair.ink})` }
                    : undefined
                }
              >
                <span aria-hidden="true">{subject.identity.symbol}</span> {subject.name}
              </button>
            );
          })}
        </div>
      )}

      {spine === 'bag' && trip ? (
        <PackingPanel trip={trip} onToggle={togglePacked} />
      ) : spine === 'bag' ? (
        <p className="muted">No packing list was attached to this guide.</p>
      ) : null}

      {spine !== 'bag' && routine.length > 0 && (
        <Timeline
          chrome={chrome}
          items={routine}
          parentOrder={household.routine}
          subjects={subjects}
          focus={focus}
          nowMinutes={nowMinutes}
          spine={spine}
        />
      )}

      {notes.length > 0 && (
        <section className="topics">
          <div className="topics-head">
            <h2>{chrome.goodToKnow ?? 'Good to know'}</h2>
            <p className="muted">{chrome.tapATopic ?? 'Tap a topic when you need it.'}</p>
          </div>
          {hasRecaps ? (
            <div className="hotel-notes-mode" role="group" aria-label="Notes display">
              <button
                type="button"
                className="chip"
                aria-pressed={notesMode === 'recap'}
                onClick={() => setNotesMode('recap')}
              >
                {chrome.notesAsBullets}
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={notesMode === 'full'}
                onClick={() => setNotesMode('full')}
              >
                {chrome.notesAsFull}
              </button>
            </div>
          ) : null}
          {[...subjects, null].map((subject) => {
            const mine = notes.filter((b) =>
              subject ? b.subjectId === subject.id : !b.subjectId,
            );
            if (mine.length === 0) return null;
            const pair = subject ? identityPair(subject.identity.colourToken) : null;
            return (
              <div key={subject?.id ?? 'other'} className="topic-group">
                {subject && pair ? (
                  <div className="topic-person">
                    <span
                      className="topic-badge"
                      style={{ background: `var(${pair.tint})`, color: `var(${pair.ink})` }}
                      aria-hidden="true"
                    >
                      {subject.identity.symbol}
                    </span>
                    <strong>{subject.name}</strong>
                    {subject.descriptor ? (
                      <span className="muted">{subject.descriptor}</span>
                    ) : null}
                  </div>
                ) : null}
                <div className="card rows">
                  {mine.map((block) => {
                    const full = localizeGuideHeading(block.heading, chrome);
                    const title = block.subjectId
                      ? full.split(' — ').slice(1).join(' — ') || full
                      : full;
                    const preview = (block.recap?.trim() || block.body || '')
                      .replace(/\s+/g, ' ')
                      .slice(0, 60);
                    return (
                      <details key={block.id} className="topic rows-item">
                        <summary>
                          <span className="grow">
                            <strong>{title}</strong>
                            {preview ? (
                              <span className="topic-preview">
                                {preview}
                                {preview.length >= 60 ? '…' : ''}
                              </span>
                            ) : null}
                          </span>
                          <span className="topic-chevron" aria-hidden="true">
                            ⌄
                          </span>
                        </summary>
                        <div className="topic-body">
                          <NoteBody block={block} mode={hasRecaps ? notesMode : 'full'} />
                          {block.media.map((m) => (
                            <MediaThumb key={m.id} media={m} />
                          ))}
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {routine.length === 0 && notes.length === 0 && (
        <p className="muted">{chrome.nothingWritten}</p>
      )}

      {handover.signOff ? <p className="hotel-signoff">{handover.signOff}</p> : null}

      <div className="hotel-ask-spacer" aria-hidden="true" />
      <div className="hotel-dock no-print">
        {(() => {
          const contact = household.contacts.find((c) => c.phone.trim());
          if (!contact) return null;
          const href = telHref(contact.phone);
          if (!href) return null;
          return (
            <a href={href} className="hotel-call">
              {chrome.callName(contact.name)}
            </a>
          );
        })()}
        <Link href="/c/ask" className="hotel-ask">
          <span className="hotel-ask-icon" aria-hidden="true">
            ✉
          </span>
          <span>
            {handover.scenario === 'evening'
              ? chrome.askPlaceholderTonight
              : chrome.askPlaceholder}
          </span>
        </Link>
      </div>
    </main>
  );
}

function NoteBody({
  block,
  mode,
}: {
  block: GuideBlock;
  mode: 'recap' | 'full';
}) {
  const preferRecap = mode === 'recap' && block.recap?.trim();
  if (preferRecap) {
    const lines = recapLines(block.recap!);
    if (lines.length > 0) {
      return (
        <ul className="note-bullets">
          {lines.map((line) => (
            <li key={line}>{linkifyPhones(line)}</li>
          ))}
        </ul>
      );
    }
  }
  if (!block.body) return null;
  return <p>{linkifyPhones(block.body)}</p>;
}

function minutesNow(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function parseTime(time: string | null): number | null {
  if (!time) return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function ScenarioChip({
  chrome,
  handover,
  tint,
}: {
  chrome: ChromeCopy;
  handover: Handover;
  tint: string;
}) {
  const label =
    handover.scenario === 'evening'
      ? chrome.scenarioEvening
      : handover.scenario === 'fullday'
        ? chrome.scenarioFullDay
        : handover.scenario === 'cleaner'
          ? chrome.scenarioCleaner
          : handover.scenario === 'petsitter'
            ? chrome.scenarioPetSitter
            : handover.scenario === 'houseguest'
              ? chrome.scenarioHouseGuest
              : handover.scenario === 'goingtoyours'
              ? chrome.scenarioGoingToYours
              : chrome.scenarioWeekend;
  return (
    <span className="hotel-scenario" style={{ background: `var(${tint})` }}>
      {label}
    </span>
  );
}

function Greeting({
  chrome,
  handover,
}: {
  chrome: ChromeCopy;
  handover: Handover;
}) {
  return (
    <div className="hotel-greeting">
      <h1>{chrome.helloName(handover.caregiverName || 'there')}</h1>
      <p className="hotel-shape">{localizeExpectation(handover.expectation, chrome)}</p>
    </div>
  );
}

function SafetyLine({
  chrome,
  blocks,
  open,
  onToggle,
}: {
  chrome: ChromeCopy;
  blocks: readonly GuideBlock[];
  open: boolean;
  onToggle: () => void;
}) {
  const allergies = blocks.filter((b) => b.id.startsWith('allergy:'));
  const summary =
    allergies.length > 0
      ? allergies
          .map((b) =>
            safetySummary(localizeGuideHeading(b.heading, chrome), b.body),
          )
          .join(' ')
      : (() => {
          const first =
            blocks.find((b) => b.id === 'local-emergency') ?? blocks[0];
          return first
            ? safetySummary(localizeGuideHeading(first.heading, chrome), first.body)
            : chrome.readThisFirst;
        })();

  return (
    <section className="hotel-safety">
      <button
        type="button"
        className="hotel-safety-line"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="hotel-safety-body"
      >
        <span className="hotel-safety-icon" aria-hidden="true">
          ⚠
        </span>
        <span className="hotel-safety-text">{open ? chrome.hideAgain : summary}</span>
        {!open && (
          <span className="hotel-safety-more">
            {chrome.safetyExpand}
            <span aria-hidden="true"> →</span>
          </span>
        )}
      </button>
      {!open && allergies.length > 0 ? (
        <p className="hotel-safety-as-written">{chrome.factsAsWritten}</p>
      ) : null}
      <div id="hotel-safety-body" className="hotel-safety-body" hidden={!open}>
        {blocks.map((block) => (
          <article key={block.id}>
            <strong>{localizeGuideHeading(block.heading, chrome)}</strong>
            <p>{linkifyPhones(block.body)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/** Two real sentences for the collapsed safety line — never a middle-dot chain. */
function safetySummary(heading: string, body: string): string {
  const lead = heading.replace(/\s*—\s*/, ': ').replace(/\.\s*$/, '');
  const first = body.split(/[.\n]/)[0]?.trim() ?? '';
  if (!first) return `${lead}.`;
  return `${lead}. ${first.replace(/\.\s*$/, '')}.`;
}

function spineForScenario(scenario: Handover['scenario']): 'time' | 'room' | 'bag' {
  if (scenario === 'cleaner') return 'room';
  if (scenario === 'goingtoyours') return 'bag';
  return 'time';
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function PackingPanel({
  trip,
  onToggle,
}: {
  trip: Trip;
  onToggle: (itemId: string, packed: boolean) => void;
}) {
  const returnReady = Boolean(trip.returnsOn && todayISO() >= trip.returnsOn);
  const [returnList, setReturnList] = useState(returnReady);

  useEffect(() => {
    setReturnList(returnReady);
  }, [returnReady, trip.id]);

  const visible = returnList
    ? trip.items.filter((item) => item.comesHome)
    : trip.items.filter((item) => item.leg !== 'return' || item.comesHome);
  const progress = packingProgress(visible);
  const bags: string[] = [];
  const byBag = new Map<string, PackItem[]>();
  for (const item of visible) {
    const bag = item.bag?.trim() || 'Shared';
    if (!byBag.has(bag)) {
      bags.push(bag);
      byBag.set(bag, []);
    }
    byBag.get(bag)!.push(item);
  }
  const fill = progress.total === 0 ? 0 : (progress.packed / progress.total) * 100;

  return (
    <section className="hotel-packing" aria-label={returnList ? 'Before they leave' : 'Packing'}>
      <div className="hotel-pack-progress">
        <p className="hotel-pack-count">
          {progress.packed} of {progress.total} packed
        </p>
        <div className="hotel-pack-track" aria-hidden="true">
          <div className="hotel-pack-fill" style={{ width: `${fill}%` }} />
        </div>
      </div>

      <button
        type="button"
        className="btn btn-quiet btn-inline"
        style={{ marginBottom: 'var(--space-4)', textDecoration: 'underline' }}
        onClick={() => setReturnList((v) => !v)}
      >
        {returnList ? 'Show full list' : 'Before they leave'}
      </button>

      {returnList ? <h2 className="eyebrow">Before they leave</h2> : null}

      {bags.map((bag) => (
        <div key={bag} className="hotel-pack-bag">
          <h3 className="hotel-room-heading">{bag}</h3>
          <ul className="hotel-pack-list">
            {(byBag.get(bag) ?? []).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`hotel-pack-item${item.packed ? ' is-packed' : ''}`}
                  onClick={() => onToggle(item.id, !item.packed)}
                  aria-pressed={item.packed}
                >
                  <span className="hotel-pack-mark" aria-hidden="true">
                    {item.packed ? '✓' : '○'}
                  </span>
                  <span className="grow">
                    <strong>
                      {item.qty > 1 ? `${item.qty}× ` : ''}
                      {item.label}
                    </strong>
                    {item.comesHome && !returnList ? (
                      <span className="hotel-pack-tag">comes home</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Timeline({
  chrome,
  items,
  parentOrder,
  subjects,
  focus,
  nowMinutes,
  spine,
}: {
  chrome: ChromeCopy;
  items: readonly RoutineItem[];
  parentOrder: readonly RoutineItem[];
  subjects: readonly CareSubject[];
  focus: string;
  nowMinutes: number;
  spine: 'time' | 'room' | 'bag';
}) {
  // Packing spine is rendered by PackingPanel, not this timeline.
  if (spine === 'bag') {
    return null;
  }

  if (spine === 'room') {
    const ordered = [...items].sort((a, b) => {
      const ia = parentOrder.findIndex((r) => r.id === a.id);
      const ib = parentOrder.findIndex((r) => r.id === b.id);
      return (ia < 0 ? 9999 : ia) - (ib < 0 ? 9999 : ib);
    });
    const groups: { section: string; items: RoutineItem[] }[] = [];
    const index = new Map<string, number>();
    for (const item of ordered) {
      const section = item.section?.trim() ?? '';
      let at = index.get(section);
      if (at === undefined) {
        at = groups.length;
        index.set(section, at);
        groups.push({ section, items: [] });
      }
      groups[at]!.items.push(item);
    }

    return (
      <section className="hotel-timeline" aria-label={chrome.aTypicalDay}>
        {groups.map((group) => (
          <div key={group.section || 'ungrouped'} className="hotel-room-group">
            {group.section ? <h3 className="hotel-room-heading">{group.section}</h3> : null}
            {group.items.map((item) => {
              const who = subjects.find((s) => s.id === item.appliesTo);
              return (
                <div key={item.id} className="hotel-row hotel-row-future">
                  <span className="hotel-time">
                    {item.priority === 'nice'
                      ? chrome.nice
                      : item.priority === 'must'
                        ? chrome.must
                        : '—'}
                  </span>
                  <div className="hotel-row-body">
                    <strong>{routineItemLabel(item, chrome.routineKinds)}</strong>
                    {who && focus === 'all' && (
                      <span className="hotel-detail">{chrome.forName(who.name)}</span>
                    )}
                    {item.product && (
                      <span className="hotel-detail">{chrome.useProduct(item.product)}</span>
                    )}
                    {item.notes && <span className="hotel-detail">{item.notes}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </section>
    );
  }

  const rows = mergeRoutineRows(items).map((row) => ({ ...row, mins: parseTime(row.item.time) }));
  // One-off jobs (bins on Tuesday, plants on Saturday) have no clock time. In the
  // hour-by-hour list they showed as "—" and read like a missing time, so they
  // get their own short list under the day, the same as on the printed sheet.
  const timed = rows.filter((r) => r.mins !== null).sort((a, b) => a.mins! - b.mins!);
  const untimed = rows.filter((r) => r.mins === null);

  // Highlight every row at the current clock slot — two 10:00 snacks (before merge)
  // or two different kinds at the same minute must both read as "now", not only the
  // last one in the list. Different bedtimes still take turns as the clock moves.
  let nowMins: number | null = null;
  for (const row of timed) {
    if (row.mins === null) continue;
    if (row.mins <= nowMinutes) nowMins = row.mins;
  }
  if (nowMins === null) {
    nowMins = timed.find((t) => t.mins !== null)?.mins ?? null;
  }

  return (
    <section className="hotel-timeline" aria-label={chrome.aTypicalDay}>
      {timed.map(({ item, mins, appliesToIds }) => {
        const names =
          focus === 'all' && !appliesToIds.includes('all')
            ? appliesToIds
                .map((id) => subjects.find((s) => s.id === id)?.name)
                .filter((n): n is string => Boolean(n))
            : [];
        const state =
          mins === null
            ? 'future'
            : nowMins !== null && mins < nowMins
              ? 'past'
              : nowMins !== null && mins === nowMins
                ? 'now'
                : 'future';
        const showDetail = state === 'now' || Boolean(item.notes) || Boolean(item.product);
        return (
          <div key={appliesToIds.join('-') + ':' + item.id} className={`hotel-row hotel-row-${state}`}>
            <span className="hotel-time">
              {item.time ??
                (item.priority === 'nice' ? chrome.nice : item.priority === 'must' ? chrome.must : '—')}
            </span>
            <div className="hotel-row-body">
              <strong>{routineItemLabel(item, chrome.routineKinds)}</strong>
              {names.length > 0 && (
                <span className="hotel-detail">{chrome.forNames(names)}</span>
              )}
              {showDetail && item.product && (
                <span className="hotel-detail">{chrome.useProduct(item.product)}</span>
              )}
              {showDetail && item.notes && <span className="hotel-detail">{item.notes}</span>}
            </div>
          </div>
        );
      })}
      {untimed.length > 0 && (
        <OnceList chrome={chrome} rows={untimed} subjects={subjects} focus={focus} />
      )}
    </section>
  );
}

/** Jobs without a time, as a tick list. Ticks stay on this phone for the stay. */
function OnceList({
  chrome,
  rows,
  subjects,
  focus,
}: {
  chrome: ChromeCopy;
  rows: readonly { item: RoutineItem; appliesToIds: readonly string[] }[];
  subjects: readonly CareSubject[];
  focus: string;
}) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('domela.once-done');
      if (raw) setDone(JSON.parse(raw) as Record<string, boolean>);
    } catch {
      // Ticks are a convenience; the list still works without them.
    }
  }, []);

  function toggle(id: string) {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem('domela.once-done', JSON.stringify(next));
      } catch {
        // Ignore: private mode or storage full.
      }
      return next;
    });
  }

  return (
    <div className="once-list">
      <h3>{chrome.onceOrWhenNeeded ?? 'Once, or when needed'}</h3>
      <div className="card rows">
        {rows.map(({ item, appliesToIds }) => {
          const key = appliesToIds.join('-') + ':' + item.id;
          const names =
            focus === 'all' && !appliesToIds.includes('all')
              ? appliesToIds
                  .map((id) => subjects.find((s) => s.id === id)?.name)
                  .filter((n): n is string => Boolean(n))
              : [];
          return (
            <label key={key} className="rows-item once-item">
              <input type="checkbox" checked={Boolean(done[key])} onChange={() => toggle(key)} />
              <span className="grow">
                <strong>{routineItemLabel(item, chrome.routineKinds)}</strong>
                {names.length > 0 && (
                  <span className="hotel-detail">{chrome.forNames(names)}</span>
                )}
                {item.product && (
                  <span className="hotel-detail">{chrome.useProduct(item.product)}</span>
                )}
                {item.notes && <span className="hotel-detail">{item.notes}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
