'use client';

import type { Diagnostic, FullFacts } from '@jyotir/predict/src/api';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { EngineCrash, engineClient } from '../../lib/engine-client';
import { friendlyError } from '../../lib/friendly';
import { decodeShare, encodeShare, toBirthInput, type ShareV1 } from '../../lib/share-link';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { AmbiguityDialog, ambiguityOf } from './ambiguity-dialog';
import { EngineError } from './engine-error';
import { ReportView } from './report-view';

type State =
  | { kind: 'loading' }
  | { kind: 'no-link' }
  | { kind: 'bad-link'; error: string }
  | { kind: 'ambiguous'; share: ShareV1; diagnostic: Diagnostic }
  | { kind: 'failed'; message: string; debug: unknown }
  | { kind: 'ready'; share: ShareV1; facts: FullFacts; diagnostics: readonly Diagnostic[] };

/** /report: reads the `#v1:` fragment, computes the facts in the worker, renders the report. */
export function ReportPage() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const compute = useCallback(async (share: ShareV1): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const r = await engineClient().facts(toBirthInput(share));
      if (r.ok) {
        setState({ kind: 'ready', share, facts: r.value, diagnostics: r.diagnostics });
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
      setState({
        kind: 'failed',
        message:
          e instanceof EngineCrash
            ? 'The calculation engine could not run in this browser. Please reload the page; if it keeps failing, copy the debug info into a bug report.'
            : 'Something went wrong while calculating.',
        debug: { input: share, error: String(e) },
      });
    }
  }, []);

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
          <p className="text-base">Calculating the chart…</p>
        </div>
      );
    case 'no-link':
    case 'bad-link':
      return (
        <div className="mx-auto flex max-w-xl flex-col gap-4 py-12">
          <h1 className="font-serif text-3xl font-semibold">No chart to show</h1>
          <Alert tone={state.kind === 'bad-link' ? 'error' : 'info'}>
            {state.kind === 'bad-link'
              ? state.error
              : 'This page shows a chart from a share link. Enter birth details to make one.'}
          </Alert>
          <Button asChild className="self-start">
            <Link href="/generate/">Enter birth details</Link>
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
          <h1 className="font-serif text-3xl font-semibold">We could not calculate this chart</h1>
          <EngineError title="What went wrong" message={state.message} debug={state.debug} />
          <Button asChild variant="outline" className="self-start">
            <Link href="/generate/">Check the birth details</Link>
          </Button>
        </div>
      );
    case 'ready':
      return <ReportView share={state.share} facts={state.facts} diagnostics={state.diagnostics} />;
  }
}
