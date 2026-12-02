'use client';

import type { CareSubject, SubjectIdentity, SubjectKind } from '@mml/core';

const COLOURS: readonly { token: string; label: string }[] = [
  { token: '--id-dusk', label: 'Dusk' },
  { token: '--id-sage', label: 'Sage' },
  { token: '--id-terracotta', label: 'Terracotta' },
  { token: '--id-clay', label: 'Clay' },
  { token: '--id-honey', label: 'Honey' },
  { token: '--id-plum', label: 'Plum' },
];

const SHAPES: readonly { symbol: string; label: string }[] = [
  { symbol: '●', label: 'Circle' },
  { symbol: '▲', label: 'Triangle' },
  { symbol: '■', label: 'Square' },
  { symbol: '◆', label: 'Diamond' },
  { symbol: '★', label: 'Star' },
  { symbol: '✚', label: 'Cross' },
];

const EMOJIS: Record<SubjectKind, readonly string[]> = {
  child: ['👧', '👦', '👶', '🧒', '⭐', '🌙', '🐻', '🐰', '🦊', '🦋', '🌈', '⚽'],
  pet: ['🐕', '🐈', '🐰', '🐹', '🐦', '🐢', '🐠', '🐾', '🦮', '🐩'],
  place: ['🏠', '🔑', '🪴', '🚪', '🪟', '🧹', '🧺', '🧼', '🪣', '🛋️'],
};

export function IdentityPicker({
  subject,
  onChange,
}: {
  subject: CareSubject;
  onChange: (identity: SubjectIdentity) => void;
}) {
  const emojis = EMOJIS[subject.kind];

  return (
    <details className="identity-more" style={{ marginTop: 'var(--space-1)' }}>
      <summary>Change colour or icon</summary>
      <div className="stack-tight" style={{ marginTop: 'var(--space-2)' }}>
      <div className="row" style={{ flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        {COLOURS.map((colour) => (
          <button
            key={colour.token}
            type="button"
            className="identity-swatch"
            aria-label={colour.label}
            aria-pressed={subject.identity.colourToken === colour.token}
            onClick={() => onChange({ ...subject.identity, colourToken: colour.token })}
            style={{
              background: `var(${colour.token})`,
              boxShadow: `inset 0 0 0 2px var(${colour.token}-ink)`,
            }}
          />
        ))}
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        {[
          ...SHAPES,
          ...emojis.map((symbol) => ({ symbol, label: `Emoji ${symbol}` })),
        ].map(({ symbol, label }) => (
          <button
            key={symbol}
            type="button"
            className="identity-glyph"
            aria-label={label}
            aria-pressed={subject.identity.symbol === symbol}
            onClick={() => onChange({ ...subject.identity, symbol })}
          >
            {symbol}
          </button>
        ))}
      </div>
      </div>
    </details>
  );
}
