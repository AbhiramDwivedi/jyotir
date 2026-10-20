/**
 * Saved people (plan section 10, ADR 0009): opt-in, on this device only. Stored in
 * localStorage under a versioned key; each record holds a share-link v1 payload, so a saved
 * person opens exactly like a link. Nothing here is ever called when a shared link is opened
 * (links never auto-save). localStorage can be missing or throw (private mode, disabled
 * storage, quota): every access is guarded and reported as 'unavailable'.
 */
import { omit } from './utils';
import { checkShare, canonicalJson, MAX_NAME_LEN, type ShareV1 } from './share-link';

export const PEOPLE_KEY = 'jyotir.people.v1';
/** The export file's format tag (import accepts only this). */
export const EXPORT_FORMAT = 'jyotir.people';
export const MAX_PEOPLE = 500;

export interface SavedPerson {
  readonly id: string;
  /** ISO timestamp of the save. */
  readonly savedAt: string;
  /** Share-link v1 payload; its `name` is the person's display name. */
  readonly share: ShareV1;
}

interface StoreV1 {
  readonly version: 1;
  readonly people: readonly SavedPerson[];
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type PeopleError = 'unavailable' | 'corrupt' | 'full';
export type Loaded =
  | { readonly ok: true; readonly people: readonly SavedPerson[] }
  | { readonly ok: false; readonly error: PeopleError; readonly people: readonly SavedPerson[] };
export type Saved =
  | { readonly ok: true; readonly person: SavedPerson; readonly people: readonly SavedPerson[] }
  | { readonly ok: false; readonly error: PeopleError };

/** window.localStorage, or undefined when reading the property itself throws (some browsers). */
export function browserStorage(): StorageLike | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/** A stored or imported record, validated; the share must pass the share-link v1 schema. */
export function checkPerson(x: unknown): SavedPerson | undefined {
  if (!isObj(x)) return undefined;
  const { id, savedAt, share } = x;
  if (typeof id !== 'string' || id.length === 0 || id.length > 64) return undefined;
  if (typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt))) return undefined;
  const c = checkShare(share);
  return c.ok ? { id, savedAt, share: c.value } : undefined;
}

/**
 * Reads the stored document. Version 1 is current; an unknown version or malformed data is
 * 'corrupt' (left untouched so nothing is lost; the People page offers to clear it).
 * Invalid records inside a valid document are dropped.
 */
export function parseStore(raw: string | null): Loaded {
  if (raw === null) return { ok: true, people: [] };
  let doc: unknown;
  try {
    doc = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'corrupt', people: [] };
  }
  if (!isObj(doc) || doc.version !== 1 || !Array.isArray(doc.people))
    return { ok: false, error: 'corrupt', people: [] };
  const people = doc.people.map(checkPerson).filter((p): p is SavedPerson => p !== undefined);
  return { ok: true, people };
}

export function loadPeople(storage: StorageLike | undefined = browserStorage()): Loaded {
  if (!storage) return { ok: false, error: 'unavailable', people: [] };
  try {
    return parseStore(storage.getItem(PEOPLE_KEY));
  } catch {
    return { ok: false, error: 'unavailable', people: [] };
  }
}

function write(storage: StorageLike, people: readonly SavedPerson[]): PeopleError | undefined {
  const doc: StoreV1 = { version: 1, people };
  try {
    storage.setItem(PEOPLE_KEY, JSON.stringify(doc));
    notify();
    return undefined;
  } catch (e) {
    return e instanceof DOMException && /quota/i.test(e.name) ? 'full' : 'unavailable';
  }
}

/** Two payloads describe the same person when their canonical JSON matches. */
export const samePerson = (a: ShareV1, b: ShareV1): boolean =>
  canonicalJson(a) === canonicalJson(b);

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

/** Saves a person (an identical payload already saved is returned instead of duplicated). */
export function savePerson(
  share: ShareV1,
  storage: StorageLike | undefined = browserStorage(),
  now: Date = new Date(),
): Saved {
  const loaded = loadPeople(storage);
  if (!loaded.ok || !storage) return { ok: false, error: loaded.ok ? 'unavailable' : loaded.error };
  const existing = loaded.people.find((p) => samePerson(p.share, share));
  if (existing) return { ok: true, person: existing, people: loaded.people };
  if (loaded.people.length >= MAX_PEOPLE) return { ok: false, error: 'full' };
  const person: SavedPerson = { id: newId(), savedAt: now.toISOString(), share };
  const people = [...loaded.people, person];
  const err = write(storage, people);
  return err ? { ok: false, error: err } : { ok: true, person, people };
}

function update(
  storage: StorageLike | undefined,
  fn: (people: readonly SavedPerson[]) => readonly SavedPerson[],
): Loaded {
  const loaded = loadPeople(storage);
  if (!loaded.ok || !storage) return loaded;
  const people = fn(loaded.people);
  const err = write(storage, people);
  return err ? { ok: false, error: err, people: loaded.people } : { ok: true, people };
}

/** Renames a saved person (an empty name removes it). */
export function renamePerson(
  id: string,
  name: string,
  storage: StorageLike | undefined = browserStorage(),
): Loaded {
  const n = name.trim().slice(0, MAX_NAME_LEN);
  return update(storage, (people) =>
    people.map((p) => {
      if (p.id !== id) return p;
      const rest = omit(p.share, 'name');
      return { ...p, share: n === '' ? rest : { ...rest, name: n } };
    }),
  );
}

export function deletePerson(
  id: string,
  storage: StorageLike | undefined = browserStorage(),
): Loaded {
  return update(storage, (people) => people.filter((p) => p.id !== id));
}

/** Removes the whole store (also a corrupt one). */
export function clearPeople(storage: StorageLike | undefined = browserStorage()): Loaded {
  if (!storage) return { ok: false, error: 'unavailable', people: [] };
  try {
    storage.removeItem(PEOPLE_KEY);
    notify();
    return { ok: true, people: [] };
  } catch {
    return { ok: false, error: 'unavailable', people: [] };
  }
}

/** The export file: every saved person, same record shape as storage. */
export function exportPeople(people: readonly SavedPerson[], now: Date = new Date()): string {
  return JSON.stringify(
    { format: EXPORT_FORMAT, version: 1, exportedAt: now.toISOString(), people },
    null,
    2,
  );
}

export type Imported =
  | {
      readonly ok: true;
      readonly added: number;
      readonly duplicates: number;
      readonly invalid: number;
      readonly people: readonly SavedPerson[];
    }
  | { readonly ok: false; readonly error: 'not-json' | 'wrong-format' | PeopleError };

/**
 * Merges an export file into the store. Every record's share is validated with the
 * share-link v1 schema; invalid records are counted and skipped, duplicates are skipped,
 * imported records get fresh ids.
 */
export function importPeople(
  text: string,
  storage: StorageLike | undefined = browserStorage(),
): Imported {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return { ok: false, error: 'not-json' };
  }
  if (
    !isObj(doc) ||
    doc.format !== EXPORT_FORMAT ||
    doc.version !== 1 ||
    !Array.isArray(doc.people)
  )
    return { ok: false, error: 'wrong-format' };
  const loaded = loadPeople(storage);
  if (!loaded.ok || !storage) return { ok: false, error: loaded.ok ? 'unavailable' : loaded.error };
  const people = [...loaded.people];
  let added = 0;
  let duplicates = 0;
  let invalid = 0;
  for (const rec of doc.people) {
    const p = checkPerson(rec);
    if (!p) {
      invalid++;
      continue;
    }
    if (people.some((q) => samePerson(q.share, p.share))) {
      duplicates++;
      continue;
    }
    if (people.length >= MAX_PEOPLE) return { ok: false, error: 'full' };
    people.push({ ...p, id: newId() });
    added++;
  }
  if (added > 0) {
    const err = write(storage, people);
    if (err) return { ok: false, error: err };
  }
  return { ok: true, added, duplicates, invalid, people };
}

// ------------------------------------------------------------------ change notification

const listeners = new Set<() => void>();

/** Same-tab change notification (the 'storage' event covers other tabs). */
export function subscribePeople(fn: () => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent): void => {
    if (e.key === PEOPLE_KEY || e.key === null) fn();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

function notify(): void {
  for (const fn of listeners) fn();
}
