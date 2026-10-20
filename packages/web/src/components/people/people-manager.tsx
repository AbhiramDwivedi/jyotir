'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { t, tn } from '../../i18n';
import {
  clearPeople,
  deletePerson,
  exportPeople,
  importPeople,
  renamePerson,
  type Imported,
  type SavedPerson,
} from '../../lib/people';
import { fmtDate } from '../../lib/report-model';
import { encodeShare } from '../../lib/share-link';
import { usePeople } from '../../lib/use-people';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { peopleErrorText } from './save-person';

export const personTitle = (p: SavedPerson): string => p.share.name ?? t('people.unnamed');

export const personDetail = (p: SavedPerson): string =>
  [
    fmtDate(p.share.localDate) + (p.share.localTime !== undefined ? `, ${p.share.localTime}` : ''),
    p.share.place ?? `${p.share.lat.toFixed(2)}, ${p.share.lon.toFixed(2)}`,
  ].join(' · ');

function PersonRow({ person, href }: { person: SavedPerson; href: string | undefined }) {
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(person.share.name ?? '');
  const [confirming, setConfirming] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editing) input.current?.focus();
  }, [editing]);
  const title = personTitle(person);
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      {editing ? (
        <form
          className="flex flex-1 flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            renamePerson(person.id, name);
            setEditing(false);
          }}
        >
          <div className="flex min-w-48 flex-1 flex-col gap-1">
            <label htmlFor={`${uid}-name`} className="text-sm font-medium">
              {t('people.newName')}
            </label>
            <Input
              id={`${uid}-name`}
              ref={input}
              value={name}
              maxLength={80}
              onChange={(e) => {
                setName(e.target.value);
              }}
            />
          </div>
          <Button type="submit" size="sm">
            {t('people.saveName')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditing(false);
              setName(person.share.name ?? '');
            }}
          >
            {t('common.cancel')}
          </Button>
        </form>
      ) : (
        <div className="flex flex-col">
          <span className="font-serif text-lg font-semibold">{title}</span>
          <span className="text-sm text-muted-foreground">{personDetail(person)}</span>
        </div>
      )}
      {!editing ? (
        <div className="flex flex-wrap gap-2">
          {href !== undefined ? (
            <Button asChild size="sm">
              <Link href={href} aria-label={t('people.openAria', { name: title })}>
                {t('people.open')}
              </Link>
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            aria-label={t('people.renameAria', { name: title })}
            onClick={() => {
              setEditing(true);
            }}
          >
            {t('people.rename')}
          </Button>
          {confirming ? (
            <>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  deletePerson(person.id);
                }}
              >
                {t('people.confirmDelete', { name: title })}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setConfirming(false);
                }}
              >
                {t('common.cancel')}
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="outline"
              aria-label={t('people.deleteAria', { name: title })}
              onClick={() => {
                setConfirming(true);
              }}
            >
              {t('people.delete')}
            </Button>
          )}
        </div>
      ) : null}
    </li>
  );
}

function importMessage(r: Imported): string {
  if (!r.ok) {
    if (r.error === 'not-json') return t('people.import.notJson');
    if (r.error === 'wrong-format') return t('people.import.wrongFormat');
    return peopleErrorText(r.error);
  }
  return [
    tn('people.import.added', r.added),
    r.duplicates > 0 ? tn('people.import.duplicates', r.duplicates) : '',
    r.invalid > 0 ? tn('people.import.invalid', r.invalid) : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** /people: the saved people of this browser, with open, rename, delete, export and import. */
export function PeopleManager() {
  const { loaded } = usePeople();
  const [links, setLinks] = useState<Readonly<Record<string, string>>>({});
  const [imported, setImported] = useState<Imported | undefined>(undefined);
  const fileId = useId();
  const people = loaded?.people ?? [];

  useEffect(() => {
    let live = true;
    void Promise.all(
      people.map(async (p) => [p.id, `/report/${await encodeShare(p.share)}`] as const),
    ).then((pairs) => {
      if (live) setLinks(Object.fromEntries(pairs));
    });
    return () => {
      live = false;
    };
  }, [people]);

  const download = (): void => {
    const blob = new Blob([exportPeople(people)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jyotir-people.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  return (
    <div className="flex flex-col gap-6">
      <Alert tone="info" data-testid="people-privacy">
        {t('people.privacy')}
      </Alert>

      {loaded !== undefined && !loaded.ok ? (
        <Alert tone="error" className="flex flex-col gap-2">
          <span>{peopleErrorText(loaded.error)}</span>
          {loaded.error === 'corrupt' ? (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => {
                clearPeople();
              }}
            >
              {t('people.clearCorrupt')}
            </Button>
          ) : null}
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t('people.listTitle')}</CardTitle>
          <CardDescription>
            {loaded === undefined
              ? t('common.loading')
              : people.length === 0
                ? t('people.empty')
                : tn('people.count', people.length)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {people.length > 0 ? (
            <ul className="divide-y divide-border" data-testid="people-list">
              {people.map((p) => (
                <PersonRow key={p.id} person={p} href={links[p.id]} />
              ))}
            </ul>
          ) : (
            <Button asChild variant="outline">
              <Link href="/generate/">{t('people.makeChart')}</Link>
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('people.backupTitle')}</CardTitle>
          <CardDescription>{t('people.backupNote')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Button
            variant="outline"
            className="self-start"
            disabled={people.length === 0}
            onClick={download}
          >
            {t('people.export')}
          </Button>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fileId} className="text-sm font-medium">
              {t('people.import')}
            </label>
            <input
              id={fileId}
              type="file"
              accept="application/json,.json"
              className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1.5"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                void f.text().then((text) => {
                  setImported(importPeople(text));
                });
                e.target.value = '';
              }}
            />
          </div>
          <p aria-live="polite" className="text-sm" data-testid="import-result">
            {imported ? importMessage(imported) : null}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
