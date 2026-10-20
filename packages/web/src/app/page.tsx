import Link from 'next/link';
import { Button } from '../components/ui/button';

export default function Home() {
  return (
    <div className="flex flex-col gap-12 py-8">
      <section className="flex flex-col items-start gap-5">
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Vedic astrology</p>
        <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">
          Ancient Jyotish.
          <br />
          Modern Precision.
        </h1>
        <p className="max-w-2xl text-lg">
          A traditional Kundli — lagna, navamsa, dasamsa, Vimshottari dasha, panchang and Avakhada —
          computed with the Swiss Ephemeris, right in your browser.
        </p>
        <Button asChild size="lg">
          <Link href="/generate/">Generate your birth chart</Link>
        </Button>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['Private', 'No accounts, no tracking. Your birth details never leave this device.'],
          ['Careful', 'Uncertain birth times are shown honestly: what changes, and when.'],
          ['Sourced', 'Rules from the classical texts, read in the Sanskrit originals.'],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-1 font-serif text-lg font-semibold">{t}</h2>
            <p className="text-sm">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
