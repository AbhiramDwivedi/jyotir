'use client';

import type {
  Diagnostic,
  FullFacts,
  Result,
  TransitReport,
  YogaReport,
} from '@jyotir/predict/src/api';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EngineCrash, engineClient, type ReadingResult } from '../../lib/engine-client';
import { dashaCycleEnd, localToday, withinDashaCycle } from '../../lib/birth-form';
import { friendlyError } from '../../lib/friendly';
import { fmtDate, type Notice } from '../../lib/report-model';
import { decodeShare, encodeShare, toBirthInput, type ShareV1 } from '../../lib/share-link';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { AmbiguityDialog, ambiguityOf } from './ambiguity-dialog';
import { EngineError } from './engine-error';
import { ReportView } from './report-view';
import { t } from '../../i18n';

type State =
  | { kind: 'loading' }
  | { kind: 'no-link' }
  | { kind: 'bad-link'; error: string }
  | { kind: 'ambiguous'; share: ShareV1; diagnostic: Diagnostic }
  | { kind: 'failed'; message: string; debug: unknown }
  | {
      kind: 'ready';
      share: ShareV1;
      facts: FullFacts;
      diagnostics: readonly Diagnostic[];
      reading: ReadingResult | undefined;
      transits: Result<TransitReport> | undefined;
      yogas: Result<YogaReport> | undefined;
      notices: readonly Notice[];
    };

/**
 * Why the as-of date is not today: a link beyond the 120-year dasha cycle moved to its last
 * date, or a birth whose cycle has already ended (the form then defaults to that last date).
 */
export function asOfNotices(
  share: ShareV1,
  askedAsOf: string | undefined,
  today: string,
): Notice[] {
  const end = dashaCycleEnd(share.localDate);
  if (askedAsOf !== undefined)
    return [
      {
        code: 'ASOF_CLAMPED',
        tone: 'info',
        text: t('report.asOfClamped', { asked: fmtDate(askedAsOf), date: fmtDate(end) }),
      },
    ];
  if (share.asOf === end && end < today)
    return [
      {
        code: 'ASOF_CYCLE_END',
        tone: 'info',
        text: t('report.asOfCycle', { year: end.slice(0, 4), date: fmtDate(end) }),
      },
    ];
  return [];
}

/** /report: reads the `#v1:` fragment, computes the facts in the worker, renders the report. */
export function ReportPage() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  /** The newest request number: a computation that finishes after a newer one started is dropped. */
  const latest = useRef(0);
  /** The share of the newest request, so overlapping as-of changes build on each other. */
  const shareRef = useRef<ShareV1 | undefined>(undefined);

  const compute = useCallback(async (asked: ShareV1, quiet = false): Promise<void> => {
    const id = ++latest.current;
    const stale = (): boolean => id !== latest.current;
    if (!quiet) setState({ kind: 'loading' });
    // An as-of date beyond the dasha cycle is moved into it and explained, not an error page.
    const { share, askedAsOf } = withinDashaCycle(asked);
    shareRef.current = share;
    try {
      const {
        result: r,
        reading,
        transits,
        yogas,
      } = await engineClient().compute(toBirthInput(share));
      if (stale()) return;
      if (r.ok) {
        setState({
          kind: 'ready',
          share,
          facts: r.value,
          diagnostics: r.diagnostics,
          reading,
          transits,
          yogas,
          notices: asOfNotices(share, askedAsOf, localToday()),
        });
        return;
      }
      const amb = ambiguityOf(r.diagnostics);
      if (amb && share.ambiguityChoice === undefined) {
        setState({ kind: 'ambiguous', share, diagnostic: amb });
        return;
      }
      setState({
        kind: 'failed',
        message: friendlyError(r.diagnostics[0]),
        debug: { input: share, diagnostics: r.diagnostics },
      });
    } catch (e) {
      if (stale()) return;
      setState({
        kind: 'failed',
        message: e instanceof EngineCrash ? t('engine.crash') : t('engine.unexpected'),
        debug: { input: share, error: String(e) },
      });
    }
  }, []);

  /** A new as-of date from the report's control: re-render and rewrite the link to carry it. */
  const changeAsOf = (asOf: string): void => {
    const base = shareRef.current;
    if (base === undefined) return;
    const share = { ...base, asOf };
    void compute(share, true); // starts synchronously: `latest` is now this request's number
    const mine = latest.current;
    void encodeShare(share).then((hash) => {
      if (mine === latest.current) window.history.replaceState(null, '', hash);
    });
  };

  useEffect(() => {
    const load = (): void => {
      void decodeShare(window.location.hash).then((d) => {
        if (d.ok) void compute(d.value);
        else if (d.error === 'missing') setState({ kind: 'no-link' });
        else setState({ kind: 'bad-link', error: d.error });
      });
    };
    load();
    window.addEventListener('hashchange', load);
    return () => {
      window.removeEventListener('hashchange', load);
    };
  }, [compute]);

  switch (state.kind) {
    case 'loading':
      return (
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 py-24">
          <div className="size-10 animate-spin rounded-full border-4 border-secondary border-t-primary" />
          <p className="text-base">{t('report.loading')}</p>
        </div>
      );
    case 'no-link':
    case 'bad-link':
      return (
        <div className="mx-auto flex max-w-xl flex-col gap-4 py-12">
          <h1 className="font-serif text-3xl font-semibold">{t('report.noChart')}</h1>
          <Alert tone={state.kind === 'bad-link' ? 'error' : 'info'}>
            {state.kind === 'bad-link' ? state.error : t('report.noLink')}
          </Alert>
          <Button asChild className="self-start">
            <Link href="/generate/">{t('report.enterDetails')}</Link>
          </Button>
        </div>
      );
    case 'ambiguous':
      return (
        <AmbiguityDialog
          diagnostic={state.diagnostic}
          onCancel={() => {
            setState({ kind: 'no-link' });
          }}
          onChoose={(choice) => {
            const share = { ...state.share, ambiguityChoice: choice };
            void encodeShare(share).then((hash) => {
              window.history.replaceState(null, '', hash);
              void compute(share);
            });
          }}
        />
      );
    case 'failed':
      return (
        <div className="mx-auto flex max-w-xl flex-col gap-4 py-12">
          <h1 className="font-serif text-3xl font-semibold">{t('engine.failedTitle')}</h1>
          <EngineError
            title={t('engine.whatWentWrong')}
            message={state.message}
            debug={state.debug}
          />
          <Button asChild variant="outline" className="self-start">
            <Link href="/generate/">{t('report.checkDetails')}</Link>
          </Button>
        </div>
      );
    case 'ready':
      return (
        <ReportView
          share={state.share}
          facts={state.facts}
          diagnostics={state.diagnostics}
          reading={state.reading}
          transits={state.transits}
          yogas={state.yogas}
          extraNotices={state.notices}
          onAsOfChange={changeAsOf}
        />
      );
  }
}
