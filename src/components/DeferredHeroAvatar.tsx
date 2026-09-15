import { lazy, Suspense, useEffect, useState } from 'react';

const HeroAvatar = lazy(() => import('./HeroAvatar'));

/** Keeps the large Three.js scene out of the initial document load. */
export default function DeferredHeroAvatar() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idleId: number | undefined;
    let timeoutId: number | undefined;

    const activate = () => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => setReady(true), { timeout: 2000 });
      } else {
        timeoutId = globalThis.setTimeout(() => setReady(true), 0);
      }
    };

    if (document.readyState === 'complete') activate();
    else window.addEventListener('load', activate, { once: true });

    return () => {
      window.removeEventListener('load', activate);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) globalThis.clearTimeout(timeoutId);
    };
  }, []);

  if (!ready) return null;
  return <Suspense fallback={null}><HeroAvatar /></Suspense>;
}
