import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'About, sources and licences' };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <div className="flex flex-col gap-3 text-base">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-4xl font-semibold">About Jyotir</h1>
        <p className="text-lg">
          How the charts are computed, where the rules come from, and the licences that let you
          read, check and reuse all of it.
        </p>
      </header>

      <Section title="Method">
        <p>
          Positions are sidereal with the Lahiri (Chitrapaksha) ayanamsa, computed with the Swiss
          Ephemeris using its built-in Moshier ephemeris. Houses are whole-sign from the lagna. Rahu
          is the mean node and Ketu is opposite it. The planets are the nine grahas: Sun, Moon,
          Mars, Mercury, Jupiter, Venus, Saturn, Rahu and Ketu.
        </p>
        <p>
          Birth times are converted to universal time with the historical time-zone rules of the
          IANA time-zone database (release 2026e), bundled with the site. Where the database is
          known not to match the local clock of the time (for example Bombay Time), the report says
          so and lets you enter the offset. Local mean time is available for old records.
        </p>
        <p>
          When the birth time is uncertain, nothing is guessed: the report lists every chart fact
          that changes inside the possible window and the exact local time it changes. With no birth
          time at all, the lagna and houses are left out.
        </p>
        <p>
          Conventions are North Indian: Vimshottari dasha with years of 365.25 days, Ashtakoota
          matching with the exceptions stated in Muhurta Chintamani, and mangal dosha by BPHS 80.47
          (Mars in houses 1, 4, 7, 8 or 12 from the lagna).
        </p>
      </Section>

      <Section title="Sources">
        <p>
          Rules come from the classical texts, chiefly the Brihat Parashara Hora Shastra and Muhurta
          Chintamani, read in the public-domain Sanskrit originals with our own open translation.
          Each rule records the verse it rests on. Copyrighted translations are used only as
          cross-checks.
        </p>
      </Section>

      <Section title="Disclaimer">
        <p>
          Jyotish readings describe what the tradition says. They are not scientifically validated:
          controlled tests of astrological prediction have not found effects beyond chance (for
          example Narlikar, Kunte, Dabholkar et al., &ldquo;A statistical test of astrology&rdquo;,
          Current Science 96(5), 2009). Please do not make medical, financial or legal decisions
          from a chart.
        </p>
      </Section>

      <Section title="Privacy">
        <p>
          There are no accounts, analytics or trackers. All computation happens in your browser; the
          site fetches only its own files. A share link carries the birth details inside the link
          itself (after the #), which browsers do not send to servers, but anyone who has the link
          can read them.
        </p>
      </Section>

      <Section title="Licences and credits">
        <ul className="list-disc pl-5">
          <li>Source code: GNU Affero General Public License v3.0 (AGPL-3.0).</li>
          <li>
            Rule catalogs, translations and reading texts: Creative Commons Attribution-ShareAlike
            4.0 (CC BY-SA 4.0).
          </li>
          <li>
            Swiss Ephemeris 2.10.03 by Astrodienst AG, Zürich, used under the AGPL; compiled to
            WebAssembly from the official sources.
          </li>
          <li>
            Place data: GeoNames (geonames.org), licensed under Creative Commons Attribution 4.0 (CC
            BY 4.0).
          </li>
          <li>Time zones: the IANA time-zone database (public domain).</li>
          <li>Fonts: Geist, Lora and Noto Sans Devanagari, under the SIL Open Font License 1.1.</li>
        </ul>
      </Section>
    </div>
  );
}
