'use client';

import { useCallback, useEffect, useState } from 'react';
import { loadPeople, subscribePeople, type Loaded } from './people';

/**
 * The saved people, re-read on any change (this tab or another). Starts as `undefined` until
 * mounted, so the static HTML never depends on the visitor's storage.
 */
export function usePeople(): { loaded: Loaded | undefined; reload: () => void } {
  const [loaded, setLoaded] = useState<Loaded | undefined>(undefined);
  const reload = useCallback(() => {
    setLoaded(loadPeople());
  }, []);
  useEffect(() => {
    reload();
    return subscribePeople(reload);
  }, [reload]);
  return { loaded, reload };
}
