'use client';

import { useEffect } from 'react';
import { BASE_PATH } from '../../lib/base-path';

/**
 * Registers the offline service worker (public sw.js, generated after the build by
 * scripts/postbuild-sw.mjs) in production builds only; `next dev` never registers it.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` }).catch(() => {
      // offline support is an extra; the site works without it
    });
  }, []);
  return null;
}
