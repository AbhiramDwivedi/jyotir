'use client';

import { useEffect } from 'react';

/**
 * Opens every collapsed <details> (dasha periods, the readings' More detail) while printing
 * and restores them after, whether printing starts from the button or from the browser menu
 * (Ctrl+P). A <details data-print="closed"> (a Why? panel) stays as it is.
 */
export function PrintPreparation() {
  useEffect(() => {
    let opened: HTMLDetailsElement[] = [];
    const before = (): void => {
      opened = [
        ...document.querySelectorAll('details:not([open]):not([data-print="closed"])'),
      ] as HTMLDetailsElement[];
      for (const d of opened) d.open = true;
    };
    const after = (): void => {
      for (const d of opened) d.open = false;
      opened = [];
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  return null;
}
