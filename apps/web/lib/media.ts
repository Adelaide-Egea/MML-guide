'use client';

// Photos and video live in IndexedDB, not in the household JSON.
//
// The domain model stores a *key* rather than a URL, deliberately: a guide handed to
// a cleaner must not become a permanently public photo of the inside of someone's
// house. Here the key resolves to a per-session object URL. When this moves to a
// server the same key resolves to a signed URL with an expiry, and no calling code
// changes.

import { useEffect, useState } from 'react';

const DB_NAME = 'care-media';
const STORE = 'blobs';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(async (db) => {
    try {
      return await new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = run(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error ?? request.error);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

type StoredMedia = Blob | { bytes: ArrayBuffer; type: string };

export async function putBlob(key: string, blob: Blob): Promise<void> {
  try {
    await tx('readwrite', (store) => store.put(blob, key));
  } catch (error) {
    // Some WebKit storage modes accept binary buffers but reject native Blob records.
    if (!(error instanceof DOMException) ||
        !['UnknownError', 'DataCloneError'].includes(error.name)) throw error;
    const record = { bytes: await blob.arrayBuffer(), type: blob.type };
    await tx('readwrite', (store) => store.put(record, key));
  }
}

export async function getBlob(key: string): Promise<Blob | undefined> {
  const record = await tx<StoredMedia | undefined>('readonly', (store) => store.get(key));
  if (!record || record instanceof Blob) return record;
  return new Blob([record.bytes], { type: record.type });
}

export function deleteBlob(key: string): Promise<unknown> {
  return tx('readwrite', (store) => store.delete(key));
}

/** Resolves a storage key to a URL usable in an <img> or <video>.
 *
 *  The object URL is revoked when the component unmounts. Without that, scrolling a
 *  guide with thirty photos leaks thirty blobs for the life of the tab, which on a
 *  three-year-old Android is the difference between usable and not.
 */
export function useMediaUrl(key: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!key) {
      setUrl(null);
      return;
    }
    let revoked = false;
    let created: string | null = null;

    setUrl(null);
    void getBlob(key).then((blob) => {
      if (!blob || revoked) return;
      created = URL.createObjectURL(blob);
      setUrl(created);
    }).catch(() => { /* MediaThumb shows the caption when storage is unavailable. */ });

    return () => {
      revoked = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [key]);

  return url;
}

/** Videos are read for their duration so the model can warn about ones nobody will
 *  watch. Resolves to null rather than rejecting: a missing duration is not a reason
 *  to refuse the upload. */
export function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? Math.round(video.duration) : null);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    video.src = url;
  });
}
