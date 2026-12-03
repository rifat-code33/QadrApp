'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

interface SplashScreenProps {
  ready: boolean;
}

export default function SplashScreen({ ready }: SplashScreenProps) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (hidden) return;

    const root = document.documentElement;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      root.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [hidden]);

  useEffect(() => {
    if (!ready) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitTimer = window.setTimeout(
      () => setHidden(true),
      reduceMotion ? 0 : 420
    );

    return () => window.clearTimeout(exitTimer);
  }, [ready]);

  if (hidden) return null;

  return (
    <div
      className={`qadr-splash${ready ? ' qadr-splash--leaving' : ''}`}
      role="status"
      aria-label="Loading Qadr"
      aria-live="polite"
    >
      <div className="qadr-splash__glow" aria-hidden="true" />
      <div className="qadr-splash__ornament qadr-splash__ornament--top" aria-hidden="true">
        ✦ <span /> ✦
      </div>

      <div className="qadr-splash__logo">
        <Image
          src="/images/app-logo-splash.webp"
          alt="Qadr"
          fill
          priority
          unoptimized
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 76vw, 720px"
          className="qadr-splash__image"
        />
      </div>

      <div className="qadr-splash__loader" aria-hidden="true">
        <div className="qadr-splash__loader-line">
          <span />
        </div>
        <p>Preparing your experience...</p>
      </div>

      <div className="qadr-splash__ornament qadr-splash__ornament--bottom" aria-hidden="true">
        <span />  ﷽  <span />
      </div>
    </div>
  );
}
