import type { TocItem } from '../../lib/report-toc';
import { t } from '../../i18n';

function Links({ items }: { items: readonly TocItem[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((it) => (
        <li key={it.id} className="break-inside-avoid">
          <a
            href={`#${it.id}`}
            className={
              it.children
                ? 'font-semibold text-foreground underline-offset-2 hover:underline'
                : 'text-primary underline-offset-2 hover:underline'
            }
          >
            {it.label}
          </a>
          {it.children ? (
            <div className="mt-1 mb-2 border-l-2 border-border pl-3">
              <Links items={it.children} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/**
 * The report's index: a collapsed <details> on screen (so it does not push the readings down a
 * phone), a plain contents list on paper (the print CSS opens it and keeps this nav).
 */
export function ReportIndex({ items }: { items: readonly TocItem[] }) {
  return (
    <nav
      aria-label={t('toc.label')}
      className="print-toc rounded-xl border border-border bg-card"
      data-testid="report-index"
    >
      <details className="group">
        <summary className="cursor-pointer px-4 py-3 font-serif text-lg font-semibold">
          {t('toc.title')}
        </summary>
        <div className="px-4 pb-4 sm:columns-2">
          <Links items={items} />
        </div>
      </details>
    </nav>
  );
}
