'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  type Entry,
  type EntryTopic,
  promptsForChild,
  hasSafetyCritical,
  topicsForKind,
  validateSubject,
  type ChildPrompt,
} from '@mml/core';
import { Badge, TopBar } from '../../../components/Chrome.tsx';
import { AnswerState, Manual } from '../../../components/Manual.tsx';
import { ChildArt, HomeArt, PetArt } from '../../../components/Art.tsx';
import { SafetyAnswer } from '../../../components/SafetyAnswer.tsx';
import { ChildPrompts } from '../../../components/ChildPrompts.tsx';
import { IdentityPicker } from '../../../components/IdentityPicker.tsx';
import { MediaField, MediaThumb } from '../../../components/MediaField.tsx';
import { RoutineEditor } from '../../../components/RoutineEditor.tsx';
import { newId } from '../../../lib/ids.ts';
import { KIND_LABEL, useActions, useAppState } from '../../../lib/store.ts';

const TOPIC_LABEL: Record<EntryTopic, string> = {
  routine: 'Routine',
  meals: 'Meals',
  sleep: 'Sleep',
  clothing: 'Clothing',
  'out-of-the-house': 'Out of the house',
  comfort: 'Comfort',
  health: 'Health',
  access: 'Keys & access',
  cleaning: 'Cleaning',
  'house-rules': 'House rules',
  other: 'Anything else',
};

function blank(): Entry {
  return {
    id: newId('e'),
    topic: 'other',
    title: '',
    body: '',
    media: [],
    writtenAt: new Date().toISOString(),
    writtenBy: '',
    language: typeof navigator === 'undefined' ? 'en' : navigator.language,
  };
}

export default function SubjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { household } = useAppState();
  const actions = useActions();
  const [editing, setEditing] = useState<Entry | null>(null);

  const subject = household.subjects.find((s) => s.id === id);

  if (!subject) {
    return (
      <main className="shell">
        <TopBar title="Not found" back="/" />
        <p className="muted">This one has been removed.</p>
      </main>
    );
  }

  const issues = validateSubject(subject);

  const promptHint =
    subject.kind === 'child'
      ? promptsForChild(subject.descriptor).find((prompt) => prompt.title === editing?.title)
          ?.placeholder
      : undefined;
  const entryForm = editing && (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        actions.upsertEntry(subject.id, editing);
        setEditing(null);
      }}
    >
      <div className="field">
        <label htmlFor="topic">Topic</label>
        <select
          id="topic"
          className="select"
          value={editing.topic}
          onChange={(e) => setEditing({ ...editing, topic: e.target.value as EntryTopic })}
        >
          {topicsForKind(subject.kind).map((topic) => (
            <option key={topic} value={topic}>
              {TOPIC_LABEL[topic]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          className="input"
          value={editing.title}
          onChange={(e) => setEditing({ ...editing, title: e.target.value })}
          placeholder="Which sleeping bag"
          autoFocus
        />
      </div>

      <div className="field">
        <label htmlFor="body">Details</label>
        <textarea
          id="body"
          className="textarea"
          value={editing.body}
          onChange={(e) => setEditing({ ...editing, body: e.target.value })}
          placeholder={promptHint ?? 'If the room is under 18°C use the 2.5 tog.'}
        />
      </div>

      <div className="field">
        <label>Show, don&apos;t only tell</label>
        <span className="hint">
          A photo of the cupboard beats a description of the cupboard, especially if the person
          reading this does not share your first language.
        </span>
        <MediaField media={editing.media} onChange={(media) => setEditing({ ...editing, media })} />
      </div>

      <div className="row">
        <button type="submit" className="btn" disabled={!editing.title.trim()}>
          Save
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => setEditing(null)}>
          Cancel
        </button>
        {subject.entries.some((e) => e.id === editing.id) && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              actions.removeEntry(subject.id, editing.id);
              setEditing(null);
            }}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );

  return (
    <Manual
      title={subject.name || KIND_LABEL[subject.kind]}
      art={
        subject.kind === 'place' ? (
          <HomeArt size={84} />
        ) : subject.kind === 'pet' ? (
          <PetArt size={84} />
        ) : (
          <ChildArt size={84} />
        )
      }
      chapters={[
        { id: 'safety', title: 'Safety' },
        { id: 'notes', title: 'What someone needs to know' },
        { id: 'day', title: subject.kind === 'place' ? 'While they are here' : 'Their day' },
        { id: 'profile', title: 'Name and description' },
      ]}
    >
      {/* Safety-critical content is separated in the model and separated here. It is
          the one thing that is never summarised, never reordered and never touched
          by a model, and the interface should make that visible. */}
      <section id="safety" className="manual-section manual-safety">
        <div>
          <div className="row">
            <span className="safety-dot" aria-hidden="true" />
            <h2>Safety</h2>
          </div>
          <p className="muted" style={{ marginTop: 'var(--space-2)' }}>
            Shown first, word for word.
          </p>
        </div>

        <SafetyAnswer
          id="allergies"
          label={subject.kind === 'place' ? 'Hazards' : 'Allergies'}
          value={subject.safety.allergies}
          onChange={(value) =>
            actions.updateSubject(subject.id, {
              safety: { ...subject.safety, allergies: value },
            })
          }
          placeholder={
            subject.kind === 'place'
              ? 'The balcony door does not lock from outside.'
              : 'Kiwi — her throat itches and her lips swell.'
          }
        />

        {subject.kind !== 'place' && (
          <SafetyAnswer
            id="medication"
            label="Medication"
            value={subject.safety.medication}
            onChange={(value) =>
              actions.updateSubject(subject.id, {
                safety: { ...subject.safety, medication: value },
              })
            }
            placeholder="Half a joint tablet with breakfast."
          />
        )}

        {subject.kind !== 'place' && (
          <SafetyAnswer
            id="medicalNotes"
            label="Other medical notes"
            value={subject.safety.medicalNotes}
            onChange={(value) =>
              actions.updateSubject(subject.id, {
                safety: { ...subject.safety, medicalNotes: value },
              })
            }
            placeholder="Asthma inhaler in the kitchen drawer. Peak flow is normal for her."
          />
        )}

        <SafetyAnswer
          id="emergency"
          label="In an emergency"
          value={subject.safety.emergencyNotes}
          onChange={(value) =>
            actions.updateSubject(subject.id, {
              safety: { ...subject.safety, emergencyNotes: value },
            })
          }
          placeholder={
            subject.kind === 'pet'
              ? 'Vet: Clinique des Batignolles, 01 42 26 55 00.'
              : subject.kind === 'place'
                ? 'Water stopcock is under the kitchen sink.'
                : 'Dr Rousseau, 01 44 32 88 10.'
          }
        />
      </section>

      <section id="notes" className="manual-section stack">
        <div className="spread">
          <h2 className="eyebrow">What someone needs to know</h2>
          {!editing && (
            <button type="button" className="btn manual-add" onClick={() => setEditing(blank())}>
              + Add
            </button>
          )}
        </div>

        {subject.entries.length === 0 && !editing && (
          <p className="muted">
            Nothing yet. Add the things you would say out loud on the way out of the door.
          </p>
        )}

        {editing && !subject.entries.some((entry) => entry.id === editing.id) && entryForm}
        {subject.entries.map((entry) =>
          entry.id === editing?.id ? (
            <div key={entry.id}>{entryForm}</div>
          ) : (
            <article key={entry.id} className="manual-entry stack-tight">
              <div className="spread">
                <div className="grow">
                  <div className="hint">{TOPIC_LABEL[entry.topic]}</div>
                  <h3>{entry.title || 'Untitled'}</h3>
                  <AnswerState answered={Boolean(entry.body.trim() || entry.media.length)} />
                </div>
                <button type="button" className="manual-action" onClick={() => setEditing(entry)}>
                  Edit
                </button>
              </div>
              {entry.body && <p className="block-body">{entry.body}</p>}
              {entry.media.length > 0 && (
                <div className="media-grid">
                  {entry.media.map((m) => (
                    <MediaThumb key={m.id} media={m} />
                  ))}
                </div>
              )}
            </article>
          ),
        )}

        {subject.kind === 'child' && (
          <ChildPrompts
            subject={subject}
            existingTitles={new Set(subject.entries.map((e) => e.title))}
            onPick={(prompt: ChildPrompt) =>
              setEditing({
                ...blank(),
                topic: prompt.topic,
                title: prompt.title,
              })
            }
          />
        )}
      </section>

      <div id="day" className="manual-section">
        <RoutineEditor subject={subject} />
      </div>

      <section id="profile" className="manual-section stack">
        <h2>Name and description</h2>
        <div className="row" style={{ marginBottom: 'var(--space-3)' }}>
          <Badge subject={subject} size={48} />
          <div className="grow stack-tight">
            <input
              className="input"
              value={subject.name}
              onChange={(e) => actions.updateSubject(subject.id, { name: e.target.value })}
              aria-label="Name"
              placeholder="Name"
            />
            <input
              className="input"
              value={subject.descriptor}
              onChange={(e) => actions.updateSubject(subject.id, { descriptor: e.target.value })}
              aria-label="Description"
              placeholder={
                subject.kind === 'child'
                  ? '3 years'
                  : subject.kind === 'pet'
                    ? 'Labrador, 7'
                    : 'Third floor, no lift'
              }
            />
          </div>
        </div>

        <IdentityPicker
          subject={subject}
          onChange={(identity) => actions.updateSubject(subject.id, { identity })}
        />
      </section>

      {issues.length > 0 && (
        <section className="notice" style={{ marginTop: 'var(--space-5)' }}>
          <div className="eyebrow">Worth fixing</div>
          <ul style={{ margin: 'var(--space-2) 0 0', paddingLeft: 'var(--space-5)' }}>
            {issues.map((issue) => (
              <li key={issue.path}>{issue.message}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="row" style={{ marginTop: 'var(--space-6)' }}>
        <span className="muted grow">
          {hasSafetyCritical(subject)
            ? 'Safety information recorded.'
            : 'No safety information yet.'}
        </span>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            if (confirm(`Remove ${subject.name || 'this'} and everything written about them?`)) {
              actions.removeSubject(subject.id);
              router.push('/');
            }
          }}
        >
          Remove
        </button>
      </div>
    </Manual>
  );
}
