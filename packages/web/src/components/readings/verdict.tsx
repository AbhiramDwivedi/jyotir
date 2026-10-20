import type { VerdictTone } from '../../lib/readings-model';

/** Small line icons, one per tone; the label carries the meaning, the icon only helps scanning. */
const ICON: Readonly<Record<VerdictTone, string>> = {
  // a rising sun
  favourable: 'M4 17h16M7 17a5 5 0 0 1 10 0M12 4v3M5.6 8.6l2 2M18.4 8.6l-2 2',
  // a balance
  mixed: 'M12 4v16M8 20h8M5 8h14M5 8l-2.5 6h5zM19 8l-2.5 6h5z',
  // a hill path
  challenging: 'M3 19l6-9 4 5 3-3 5 7zM9 10l1.5-3',
  // a circled question mark
  unknown:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
};

/** The domain's verdict as a calm label: neutral colours and an icon, never red/green. */
export function VerdictLabel({ tone, text }: { tone: VerdictTone; text: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground"
      data-testid="verdict"
      data-tone={tone}
    >
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d={ICON[tone]} />
      </svg>
      {text}
    </span>
  );
}
