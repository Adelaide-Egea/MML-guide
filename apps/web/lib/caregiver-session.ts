import type { GuideSnapshot } from './share.ts';

const SESSION_KEY = 'mml.caregiver-session';
const LEGACY_SNAPSHOT = 'mml.caregiver-snapshot';
const LEGACY_ID = 'mml.caregiver-share-id';

interface CaregiverSession {
  snapshot: GuideSnapshot;
  shareId: string | null;
  expiresAt: string | null;
}

// Retain navigation within the open page when the browser disallows tab storage.
let current: CaregiverSession | null = null;

function readSession(): CaregiverSession | null {
  let session = current;
  if (!session) {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        session = JSON.parse(raw) as CaregiverSession;
      } else {
        const previous = window.sessionStorage.getItem(LEGACY_SNAPSHOT);
        if (!previous) return null;
        session = {
          snapshot: JSON.parse(previous),
          shareId: window.sessionStorage.getItem(LEGACY_ID),
          expiresAt: null,
        };
      }
    } catch {
      return null;
    }
  }
  if (!session?.snapshot?.household || !session.snapshot.handover) return null;
  return session;
}

export function persistCaregiverSnapshot(
  snapshot: GuideSnapshot,
  shareId: string | null,
  expiresAt = shareId ? readSession()?.expiresAt ?? null : null,
): void {
  const { mediaBlobs: _media, ...textSnapshot } = snapshot;
  current = { snapshot: textSnapshot, shareId, expiresAt };
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(current));
    window.sessionStorage.removeItem(LEGACY_SNAPSHOT);
    window.sessionStorage.removeItem(LEGACY_ID);
  } catch {
    // The in-memory copy still supports Ask and back navigation.
  }
}

export function loadCaregiverSnapshot(): GuideSnapshot | null {
  const session = readSession();
  if (!session) return null;
  if (session.shareId && !(Date.parse(session.expiresAt ?? '') > Date.now())) return null;
  return session.snapshot;
}

export function loadCaregiverShareId(): string | null {
  return readSession()?.shareId ?? null;
}
