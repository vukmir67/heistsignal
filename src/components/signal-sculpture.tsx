'use client';
import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
export function SignalSculpture({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = false;
    const updateRunning = () => {
      el.dataset.running = String(visible && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateRunning();
    });
    observer.observe(el);
    document.addEventListener('visibilitychange', updateRunning);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateRunning);
    };
  }, []);
  return (
    <div
      ref={ref}
      className={`signal-sculpture ${compact ? 'sculpture-compact' : ''}`}
      data-paused={paused}
      data-running="false"
      onPointerMove={(event) => {
        if (
          event.pointerType !== 'mouse' ||
          paused ||
          window.matchMedia('(max-width: 760px), (hover: none)').matches ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        )
          return;
        const box = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty(
          '--turn-x',
          `${((event.clientY - box.top) / box.height - 0.5) * -14}deg`,
        );
        event.currentTarget.style.setProperty(
          '--turn-y',
          `${((event.clientX - box.left) / box.width - 0.5) * 20}deg`,
        );
      }}
      onPointerLeave={(event) => {
        event.currentTarget.style.setProperty('--turn-x', '0deg');
        event.currentTarget.style.setProperty('--turn-y', '0deg');
      }}
    >
      <div className="sculpture-art" aria-hidden="true">
        <div className="sculpture-grid" />
        <div className="sculpture-shadow" />
        <div className="sculpture-perspective">
          <div className="sculpture-float">
            <div className="signal-ring ring-outer" />
            <div className="signal-ring ring-middle" />
            <div className="signal-ring ring-inner" />
            <div className="signal-core">
              <svg viewBox="0 0 80 80" fill="none">
                <path
                  d="M15 43h12l8-19 11 34 9-21h10"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="signal-satellite">
              <i />
            </div>
          </div>
        </div>
        {!compact && (
          <>
            <span className="sculpture-coordinate coordinate-top">HS—01 / SIGNAL ENGINE</span>
            <span className="sculpture-coordinate coordinate-bottom">
              LESS NOISE. MORE DIRECTION.
            </span>
            <span className="sculpture-cross cross-one">+</span>
            <span className="sculpture-cross cross-two">+</span>
          </>
        )}
      </div>
      {!compact && (
        <button
          type="button"
          className="motion-toggle"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? 'Play animation' : 'Pause animation'}
          aria-pressed={paused}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
          <span>{paused ? 'Play motion' : 'Pause motion'}</span>
        </button>
      )}
    </div>
  );
}
