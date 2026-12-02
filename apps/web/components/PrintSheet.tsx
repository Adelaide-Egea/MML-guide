import {
  type CareSubject,
  type ChromeCopy,
  type GuideBlock,
  type GuideDocument,
  type Handover,
  type Household,
  localizeGuideHeading,
  localizeExpectation,
  mergeRoutineRows,
  routineItemLabel,
  subjectLabel,
} from '@mml/core';
import { Mark } from './Mark.tsx';

/** The printed / saved-as-PDF guide. One layout for the parent's "Print" and
 *  the caregiver's link, so the fridge copy is the same whoever prints it.
 *
 *  Built for a full read-through without overwhelm:
 *   page 1 — at a glance: safety (word for word), who to call, the day hour by
 *            hour with a tick box per day, and the one-off jobs;
 *   page 2 — good to know: notes grouped by person, short cards, two columns.
 *  Light colours only, no dark cover, nothing that wastes a page.
 */

type PrintCopy = {
  readFirst: string;
  everyDay: string;
  tickEachDay: string;
  day: (n: number) => string;
  done: string;
  onceOrWhenNeeded: string;
  goodToKnow: string;
  forWho: string;
  madeWith: string;
};

const COPY: Record<string, PrintCopy> = {
  en: {
    readFirst: 'Read this first',
    everyDay: 'Every day',
    tickEachDay: 'Tick as you go',
    day: (n) => `Day ${n}`,
    done: 'Done',
    onceOrWhenNeeded: 'Once, or when needed',
    goodToKnow: 'Good to know',
    forWho: 'For',
    madeWith: 'Made with Domela · domela.app',
  },
  fr: {
    readFirst: 'À lire en premier',
    everyDay: 'Chaque jour',
    tickEachDay: 'Cochez au fur et à mesure',
    day: (n) => `Jour ${n}`,
    done: 'Fait',
    onceOrWhenNeeded: 'Une fois, ou si besoin',
    goodToKnow: 'Bon à savoir',
    forWho: 'Pour',
    madeWith: 'Fait avec Domela · domela.app',
  },
};

function copyFor(language: string): PrintCopy {
  const base = (language || 'en').toLowerCase().split('-')[0] ?? 'en';
  return COPY[base] ?? COPY.en!;
}

/** How many tick columns: one per day of the stay, capped so it stays readable. */
function dayColumns(handover: Handover): number {
  switch (handover.scenario) {
    case 'weekend':
    case 'houseguest':
    case 'petsitter':
      return 3;
    default:
      return 1;
  }
}

function splitHeading(block: GuideBlock, chrome: ChromeCopy): string {
  const full = localizeGuideHeading(block.heading, chrome);
  if (!block.subjectId) return full;
  const parts = full.split(' — ');
  const title = parts.length > 1 ? parts.slice(1).join(' — ') : full;
  return title.charAt(0).toLocaleUpperCase() + title.slice(1);
}

function names(list: readonly string[]): string {
  if (list.length <= 1) return list[0] ?? '';
  return `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`;
}

export function PrintSheet({
  guide,
  household,
  handover,
  subjects,
  chrome,
}: {
  guide: GuideDocument;
  household: Household;
  handover: Handover;
  subjects: readonly CareSubject[];
  chrome: ChromeCopy;
}) {
  const copy = copyFor(handover.language);
  const days = dayColumns(handover);
  const critical = guide.blocks.filter((b) => b.critical);
  const important = critical.filter((b) => b.id.startsWith('important:'));
  const contacts = critical.filter((b) => b.id === 'contacts' || b.id === 'local-emergency');
  const subjectSafety = critical.filter(
    (b) => !important.includes(b) && !contacts.includes(b),
  );
  const notes = guide.blocks.filter((b) => !b.critical && (b.body || b.media.length));

  const rows = mergeRoutineRows(guide.routine);
  const timed = rows.filter((r) => r.item.time);
  const untimed = rows.filter((r) => !r.item.time);
  const forNames = (ids: readonly string[]) =>
    ids.includes('all')
      ? ''
      : ids
          .map((id) => subjects.find((s) => s.id === id)?.name)
          .filter((n): n is string => Boolean(n))
          .join(', ');

  const tickCells = (
    <>
      {Array.from({ length: days }, (_, i) => (
        <td key={i} className="ps-tick">
          <span />
        </td>
      ))}
    </>
  );

  return (
    <section className="print-sheet" aria-hidden="true">
      <header className="ps-head">
        <div className="ps-brand">
          <Mark size={22} />
          <span>Domela</span>
        </div>
        <h1>{names(subjects.map((s) => s.name))}</h1>
        <p className="ps-sub">
          {copy.forWho} {handover.caregiverName || '—'}
          {handover.expectation
            ? ` · ${localizeExpectation(handover.expectation, chrome)}`
            : ''}
        </p>
      </header>

      {important.length > 0 && (
        <div className="ps-important">
          {important.map((b) => (
            <p key={b.id}>
              <strong>{localizeGuideHeading(b.heading, chrome)}:</strong> {b.body}
            </p>
          ))}
        </div>
      )}

      <div className="ps-glance">
        {subjectSafety.length > 0 && (
          <div className="ps-safety">
            <h2>⚠ {copy.readFirst}</h2>
            {subjects.map((subject) => {
              const mine = subjectSafety.filter((b) => b.subjectId === subject.id);
              if (mine.length === 0) return null;
              return (
                <div key={subject.id} className="ps-safety-person">
                  <h3>{subjectLabel(subject)}</h3>
                  {mine.map((b) => (
                    <p key={b.id}>
                      <strong>{splitHeading(b, chrome)}:</strong> {b.body}
                    </p>
                  ))}
                </div>
              );
            })}
            {subjectSafety
              .filter((b) => !subjects.some((s) => s.id === b.subjectId))
              .map((b) => (
                <p key={b.id}>
                  <strong>{localizeGuideHeading(b.heading, chrome)}:</strong> {b.body}
                </p>
              ))}
          </div>
        )}

        {contacts.length > 0 && (
          <div className="ps-call">
            {contacts.map((b) => (
              <div key={b.id}>
                <h2>{localizeGuideHeading(b.heading, chrome)}</h2>
                {b.body.split('\n').map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {timed.length > 0 && (
        <div className="ps-day">
          <h2>{copy.everyDay}</h2>
          <table>
            <thead>
              <tr>
                <th className="ps-time" />
                <th />
                {days > 1 ? (
                  Array.from({ length: days }, (_, i) => (
                    <th key={i} className="ps-tick-head">
                      {copy.day(i + 1)}
                    </th>
                  ))
                ) : (
                  <th className="ps-tick-head">{copy.done}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {timed.map(({ item, appliesToIds }) => {
                const who = forNames(appliesToIds);
                return (
                  <tr key={item.id + appliesToIds.join('-')}>
                    <td className="ps-time">{item.time}</td>
                    <td>
                      <strong>{routineItemLabel(item, chrome.routineKinds)}</strong>
                      {who ? <span className="ps-who"> · {who}</span> : null}
                      {item.notes ? <span className="ps-note">{item.notes}</span> : null}
                    </td>
                    {tickCells}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {untimed.length > 0 && (
        <div className="ps-once">
          <h2>{copy.onceOrWhenNeeded}</h2>
          <ul>
            {untimed.map(({ item, appliesToIds }) => {
              const who = forNames(appliesToIds);
              return (
                <li key={item.id + appliesToIds.join('-')}>
                  <span className="ps-box" />
                  <span>
                    <strong>{routineItemLabel(item, chrome.routineKinds)}</strong>
                    {who ? <span className="ps-who"> · {who}</span> : null}
                    {item.notes ? <span className="ps-note">{item.notes}</span> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {notes.length > 0 && (
        <div className="ps-notes">
          <h2>{copy.goodToKnow}</h2>
          {[...subjects, null].map((subject) => {
            const mine = notes.filter((b) =>
              subject ? b.subjectId === subject.id : !b.subjectId,
            );
            if (mine.length === 0) return null;
            return (
              <div key={subject?.id ?? 'other'} className="ps-group">
                {subject ? <h3>{subjectLabel(subject)}</h3> : null}
                <div className="ps-cards">
                  {mine.map((b) => (
                    <article key={b.id} className="ps-card">
                      <h4>{splitHeading(b, chrome)}</h4>
                      {b.body ? <p>{b.recap?.trim() ? b.recap : b.body}</p> : null}
                      {b.media
                        .filter((m) => m.caption)
                        .map((m) => (
                          <p key={m.id} className="ps-photo">
                            Photo: {m.caption}
                          </p>
                        ))}
                    </article>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <footer className="ps-foot">
        {handover.signOff ? <p className="ps-signoff">{handover.signOff}</p> : null}
        <p>{copy.madeWith}</p>
      </footer>
    </section>
  );
}
