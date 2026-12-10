'use client';

import { useRef, useState } from 'react';
import { AnswerState } from './Manual.tsx';

export function SafetyAnswer({
  id,
  label,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const answered = Boolean(value.trim());

  return (
    <div className="manual-answer">
      <div className="manual-question">
        <div>
          <h3 id={`${id}-label`}>{label}</h3>
          <AnswerState answered={answered} />
        </div>
        <button
          type="button"
          className="manual-action"
          ref={trigger}
          aria-label={`${editing ? 'Done' : answered ? 'Edit' : 'Answer'} · ${label}`}
          aria-expanded={editing}
          aria-controls={`${id}-detail`}
          onClick={() => setEditing(!editing)}
        >
          {editing ? 'Done' : answered ? 'Edit' : 'Answer'}
        </button>
      </div>
      <div id={`${id}-detail`}>
        {editing ? (
          <textarea
            id={id}
            className="textarea"
            value={value}
            autoFocus
            aria-labelledby={`${id}-label`}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setEditing(false);
                trigger.current?.focus();
              }
            }}
          />
        ) : (
          answered && <p className="manual-verbatim">{value}</p>
        )}
      </div>
    </div>
  );
}
