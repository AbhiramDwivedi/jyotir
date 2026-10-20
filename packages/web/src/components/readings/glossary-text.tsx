'use client';

import { glossaryAnchor, type Segment } from '../../lib/readings-model';
import { JumpLink } from '../ui/jump-link';
import { Toggletip } from '../ui/toggletip';
import { t } from '../../i18n';

/** Report text with its glossary terms underlined; each term opens a short note. */
export function GlossaryText({ segments }: { segments: readonly Segment[] }) {
  return (
    <>
      {segments.map((s, i) =>
        typeof s === 'string' ? (
          s
        ) : (
          <Toggletip
            key={i}
            label={s.text}
            triggerClassName="glossary-term cursor-help rounded-sm text-left underline decoration-primary decoration-dotted decoration-2 underline-offset-4 hover:text-primary"
            testId={`term-${s.entry.id}`}
          >
            <span className="block font-semibold">{s.entry.term}</span>
            <span className="block text-muted-foreground">{s.entry.sanskrit}</span>
            <span className="mt-1 block">{s.entry.text}</span>
            <JumpLink
              to={glossaryAnchor(s.entry.id)}
              className="mt-1 block text-primary underline underline-offset-2"
            >
              {t('glossary.seeAll')}
            </JumpLink>
          </Toggletip>
        ),
      )}
    </>
  );
}
