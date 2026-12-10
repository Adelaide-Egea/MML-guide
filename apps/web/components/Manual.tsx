import Link from 'next/link';
import './manual.css';
import type { ReactNode } from 'react';
import { Mark } from './Mark.tsx';

type Chapter = { id: string; title: string };

export function Manual({
  title,
  art,
  chapters,
  children,
}: {
  title: string;
  art: ReactNode;
  chapters: Chapter[];
  children: ReactNode;
}) {
  return (
    <main className="shell manual">
      <header className="manual-mast">
        <Link href="/" aria-label="Domela" className="manual-brand">
          <Mark size={32} />
          Domela
        </Link>
        <Link href="/" className="manual-back">
          <span aria-hidden="true">←</span> Back
        </Link>
      </header>
      <div className="manual-cover">
        <h1>{title}</h1>
        <span className="manual-illustration" aria-hidden="true">
          {art}
        </span>
      </div>
      <div className="manual-layout">
        <nav aria-label="Contents" className="manual-index">
          <h2>Contents</h2>
          <ul>
            {chapters.map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="manual-body">{children}</div>
      </div>
    </main>
  );
}

export function AnswerState({ answered }: { answered: boolean }) {
  return (
    <span className="answer-state" data-answered={answered}>
      <span aria-hidden="true">{answered ? '✓' : '○'}</span>
      {answered ? 'Answered' : 'Unanswered'}
    </span>
  );
}
