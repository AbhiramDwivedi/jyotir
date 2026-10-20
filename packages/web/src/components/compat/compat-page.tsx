'use client';

import type { Diagnostic, FullFacts } from '@jyotir/predict/src/api';
import { useEffect, useMemo, useState } from 'react';
import { t } from '../../i18n';
import { compatModel } from '../../lib/compat-model';
import { EngineCrash, engineClient } from '../../lib/engine-client';
import { withinDashaCycle } from '../../lib/birth-form';
import { friendlyError } from '../../lib/friendly';
import { decodePair, encodePair, type PairV1 } from '../../lib/pair-link';
import { toBirthInput, type ShareV1 } from '../../lib/share-link';
import { usePeople } from '../../lib/use-people';
import { PrintButton, PrintHeader } from '../print/print-button';
import { AmbiguityDialog, ambiguityOf } from '../report/ambiguity-dialog';
import { EngineError } from '../report/engine-error';
import { birthLine, provenanceLine } from '../report/report-view';
import { Alert } from '../ui/alert';
import { CompatView } from './compat-view';
import { PairShareCard } from './pair-share-card';
import { PersonReadings } from './person-readings';
import { PartnerPicker } from './partner-picker';

type Role = 'groom' | 'bride';

type Calc =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ambiguous'; role: Role; share: ShareV1; diagnostic: Diagnostic }
  | { kind: 'failed'; message: string; debug: unknown }
  | { kind: 'ready'; pair: PairV1; groom: FullFacts; bride: FullFacts };

/** Facts for one partner, or the reason they could not be computed. */
async function factsFor(
  role: Role,
  share: ShareV1,
): Promise<{ ok: true; facts: FullFacts } | { ok: false; calc: Calc }> {
  try {
    const r = await engineClient().facts(toBirthInput(withinDashaCycle(share).share));
    if (r.ok) return { ok: true, facts: r.value };
    const amb = ambiguityOf(r.diagnostics);
    if (amb && share.ambiguityChoice === undefined)
      return { ok: false, calc: { kind: 'ambiguous', role, share, diagnostic: amb } };
    return {
      ok: false,
      calc: {
        kind: 'failed',
        message: friendlyError(r.diagnostics[0]),
        debug: { role, input: share, diagnostics: r.diagnostics },
      },
    };
  } catch (e) {
    return {
      ok: false,
      calc: {
        kind: 'failed',
        message: e instanceof EngineCrash ? t('engine.crash') : t('engine.unexpected'),
        debug: { role, input: share, error: String(e) },
      },
    };
  }
}

/**
 * /compatibility: two people (saved, typed inline, or from a `#v1pair:` link), both facts
 * computed in the worker, then Ashtakoota and mangal dosha. The pair link is written into the
 * address bar so a reload or a shared link shows the same match; nothing is saved.
 */
export function CompatibilityPage() {
  const { loaded } = usePeople();
  const saved = loaded?.people ?? [];
  const [groom, setGroom] = useState<ShareV1 | undefined>(undefined);
  const [bride, setBride] = useState<ShareV1 | undefined>(undefined);
  const [calc, setCalc] = useState<Calc>({ kind: 'idle' });
  const [linkError, setLinkError] = useState<string | undefined>(undefined);

  useEffect(() => {
    const load = (): void => {
      void decodePair(window.location.hash).then((d) => {
        if (d.ok) {
          setGroom(d.value.groom);
          setBride(d.value.bride);
          setLinkError(undefined);
        } else if (d.error !== 'missing') setLinkError(t('compat.badLink'));
      });
    };
    load();
    window.addEventListener('hashchange', load);
    return () => {
      window.removeEventListener('hashchange', load);
    };
  }, []);

  useEffect(() => {
    if (groom === undefined || bride === undefined) {
      setCalc({ kind: 'idle' });
      if (window.location.hash.startsWith('#v1pair:'))
        window.history.replaceState(null, '', window.location.pathname);
      return;
    }
    const run = { live: true };
    const alive = (): boolean => run.live;
    setCalc({ kind: 'loading' });
    void (async () => {
      const [g, b] = await Promise.all([factsFor('groom', groom), factsFor('bride', bride)]);
      if (!alive()) return;
      if (!g.ok || !b.ok) {
        setCalc(g.ok ? (b.ok ? { kind: 'idle' } : b.calc) : g.calc);
        return;
      }
      const pair = { groom, bride };
      setCalc({ kind: 'ready', pair, groom: g.facts, bride: b.facts });
      const hash = await encodePair(pair);
      if (alive()) window.history.replaceState(null, '', hash);
    })();
    return () => {
      run.live = false;
    };
  }, [groom, bride]);

  const model = useMemo(
    () => (calc.kind === 'ready' ? compatModel(calc.groom, calc.bride) : undefined),
    [calc],
  );
  const names = [groom?.name ?? t('compat.groom'), bride?.name ?? t('compat.bride')] as const;

  return (
    <div className="flex flex-col gap-6">
      {calc.kind === 'ready' ? (
        <PrintHeader
          title={t('compat.printTitle', { a: names[0], b: names[1] })}
          details={`${names[0]}: ${birthLine(calc.pair.groom)} — ${names[1]}: ${birthLine(calc.pair.bride)}`}
        />
      ) : null}
      <header className="screen-only flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold">{t('compat.heading')}</h1>
        <p className="text-base text-muted-foreground">{t('compat.intro')}</p>
      </header>
      {linkError ? <Alert tone="error">{linkError}</Alert> : null}

      <div className="no-print grid gap-6 lg:grid-cols-2">
        <PartnerPicker role="groom" value={groom} saved={saved} onChange={setGroom} />
        <PartnerPicker role="bride" value={bride} saved={saved} onChange={setBride} />
      </div>

      <div aria-live="polite" className="flex flex-col gap-6">
        {calc.kind === 'loading' ? (
          <div role="status" className="flex items-center gap-3 py-6">
            <div className="size-6 animate-spin rounded-full border-4 border-secondary border-t-primary" />
            <span>{t('compat.loading')}</span>
          </div>
        ) : null}
        {calc.kind === 'failed' ? (
          <EngineError title={t('engine.failedTitle')} message={calc.message} debug={calc.debug} />
        ) : null}
      </div>

      {calc.kind === 'ambiguous' ? (
        <AmbiguityDialog
          diagnostic={calc.diagnostic}
          onCancel={() => {
            (calc.role === 'groom' ? setGroom : setBride)(undefined);
          }}
          onChoose={(choice) => {
            (calc.role === 'groom' ? setGroom : setBride)({
              ...calc.share,
              ambiguityChoice: choice,
            });
          }}
        />
      ) : null}

      {calc.kind === 'ready' && model ? (
        <>
          <div className="no-print flex flex-wrap gap-3">
            <PrintButton />
          </div>
          <CompatView model={model} names={names} />
          <PersonReadings pair={calc.pair} names={names} />
          <PairShareCard pair={calc.pair} />
          <footer className="text-sm text-muted-foreground" data-testid="provenance">
            {provenanceLine(calc.groom)}
          </footer>
        </>
      ) : null}
    </div>
  );
}
