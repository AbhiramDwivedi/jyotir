import { describe, expect, it } from 'vitest';
import {
  clearPeople,
  deletePerson,
  exportPeople,
  importPeople,
  loadPeople,
  PEOPLE_KEY,
  renamePerson,
  savePerson,
  type StorageLike,
} from './people';
import type { ShareV1 } from './share-link';

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v);
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
}

/** Safari private mode (old) and disabled storage: every call throws. */
const throwing: StorageLike = {
  getItem() {
    throw new DOMException('denied', 'SecurityError');
  },
  setItem() {
    throw new DOMException('denied', 'SecurityError');
  },
  removeItem() {
    throw new DOMException('denied', 'SecurityError');
  },
};

class FullStorage extends MemoryStorage {
  override setItem(): void {
    throw new DOMException('full', 'QuotaExceededError');
  }
}

const NEHRU: ShareV1 = {
  name: 'Jawaharlal Nehru',
  gender: 'male',
  localDate: '1889-11-14',
  localTime: '23:30',
  timeAccuracy: 'exact',
  lat: 25.44478,
  lon: 81.84322,
  tz: 'LMT',
  asOf: '1989-11-14',
  place: 'Prayagraj, Uttar Pradesh, India',
};
const KAMALA: ShareV1 = {
  name: 'Kamala Nehru',
  gender: 'female',
  localDate: '1899-08-01',
  timeAccuracy: 'unknown',
  lat: 28.65195,
  lon: 77.23149,
  tz: 'Asia/Kolkata',
  asOf: '1936-02-28',
};

describe('saved people storage', () => {
  it('starts empty and stores under the versioned key', () => {
    const s = new MemoryStorage();
    expect(loadPeople(s)).toEqual({ ok: true, people: [] });
    const r = savePerson(NEHRU, s, new Date('2026-10-20T10:00:00Z'));
    expect(r.ok).toBe(true);
    const raw = JSON.parse(s.getItem(PEOPLE_KEY) ?? 'null') as { version: number };
    expect(PEOPLE_KEY).toBe('jyotir.people.v1');
    expect(raw.version).toBe(1);
    const loaded = loadPeople(s);
    expect(loaded.people).toHaveLength(1);
    expect(loaded.people[0]?.share).toEqual(NEHRU);
    expect(loaded.people[0]?.savedAt).toBe('2026-10-20T10:00:00.000Z');
  });

  it('does not duplicate an identical person', () => {
    const s = new MemoryStorage();
    const a = savePerson(NEHRU, s);
    const b = savePerson({ ...NEHRU }, s);
    expect(a.ok && b.ok && a.person.id === b.person.id).toBe(true);
    expect(loadPeople(s).people).toHaveLength(1);
  });

  it('renames and deletes', () => {
    const s = new MemoryStorage();
    const a = savePerson(NEHRU, s);
    savePerson(KAMALA, s);
    if (!a.ok) throw new Error('save');
    expect(renamePerson(a.person.id, '  Panditji ', s).people[0]?.share.name).toBe('Panditji');
    expect(renamePerson(a.person.id, '', s).people[0]?.share).not.toHaveProperty('name');
    const after = deletePerson(a.person.id, s);
    expect(after.people.map((p) => p.share.name)).toEqual(['Kamala Nehru']);
  });

  it('reports corrupt JSON without overwriting it', () => {
    const s = new MemoryStorage();
    s.setItem(PEOPLE_KEY, '{"version":1,"people":[');
    expect(loadPeople(s)).toEqual({ ok: false, error: 'corrupt', people: [] });
    expect(savePerson(NEHRU, s)).toEqual({ ok: false, error: 'corrupt' });
    expect(s.getItem(PEOPLE_KEY)).toBe('{"version":1,"people":[');
    expect(clearPeople(s).ok).toBe(true);
    expect(savePerson(NEHRU, s).ok).toBe(true);
  });

  it('treats an unknown schema version as corrupt (no silent migration)', () => {
    const s = new MemoryStorage();
    s.setItem(PEOPLE_KEY, JSON.stringify({ version: 2, people: [] }));
    expect(loadPeople(s).ok).toBe(false);
  });

  it('drops invalid records inside a valid document', () => {
    const s = new MemoryStorage();
    s.setItem(
      PEOPLE_KEY,
      JSON.stringify({
        version: 1,
        people: [
          { id: 'a', savedAt: '2026-10-20T00:00:00Z', share: NEHRU },
          { id: 'b', savedAt: '2026-10-20T00:00:00Z', share: { ...NEHRU, lat: 123 } },
          { id: 'c', savedAt: 'yesterday', share: KAMALA },
        ],
      }),
    );
    expect(loadPeople(s).people.map((p) => p.id)).toEqual(['a']);
  });

  it('private mode: storage that throws is reported as unavailable, never thrown', () => {
    expect(loadPeople(throwing)).toEqual({ ok: false, error: 'unavailable', people: [] });
    expect(savePerson(NEHRU, throwing)).toEqual({ ok: false, error: 'unavailable' });
    expect(deletePerson('x', throwing).ok).toBe(false);
    expect(clearPeople(throwing).ok).toBe(false);
    expect(loadPeople(undefined)).toEqual({ ok: false, error: 'unavailable', people: [] });
  });

  it('a full quota is reported as full', () => {
    expect(savePerson(NEHRU, new FullStorage())).toEqual({ ok: false, error: 'full' });
  });
});

describe('export and import', () => {
  it('round-trips through the export file', () => {
    const a = new MemoryStorage();
    savePerson(NEHRU, a);
    savePerson(KAMALA, a);
    const file = exportPeople(loadPeople(a).people, new Date('2026-10-20T00:00:00Z'));
    const b = new MemoryStorage();
    const r = importPeople(file, b);
    expect(r).toMatchObject({ ok: true, added: 2, duplicates: 0, invalid: 0 });
    expect(loadPeople(b).people.map((p) => p.share)).toEqual([NEHRU, KAMALA]);
    // importing again adds nothing
    expect(importPeople(file, b)).toMatchObject({ ok: true, added: 0, duplicates: 2 });
  });

  it('validates every record with the share-link v1 schema', () => {
    const file = JSON.stringify({
      format: 'jyotir.people',
      version: 1,
      people: [
        { id: 'x', savedAt: '2026-10-20T00:00:00Z', share: NEHRU },
        { id: 'y', savedAt: '2026-10-20T00:00:00Z', share: { ...KAMALA, extra: 1 } },
        { id: 'z', savedAt: '2026-10-20T00:00:00Z', share: { ...KAMALA, localTime: '10:00' } },
      ],
    });
    const s = new MemoryStorage();
    expect(importPeople(file, s)).toMatchObject({ ok: true, added: 1, invalid: 2 });
  });

  it('rejects files that are not a people export', () => {
    const s = new MemoryStorage();
    expect(importPeople('not json', s)).toEqual({ ok: false, error: 'not-json' });
    expect(importPeople('{"people":[]}', s)).toEqual({ ok: false, error: 'wrong-format' });
    expect(
      importPeople(JSON.stringify({ format: 'jyotir.people', version: 9, people: [] }), s),
    ).toEqual({ ok: false, error: 'wrong-format' });
  });
});
