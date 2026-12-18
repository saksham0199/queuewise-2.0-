import React from 'react';

export const BrandLogo: React.FC<{ size?: number; showWordmark?: boolean }> = ({
  size = 32,
  showWordmark = true,
}) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="relative flex items-center justify-center rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 via-teal-500/10 to-violet-500/20 shadow-[0_0_24px_rgba(0,229,255,0.2)]"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="w-3/4 h-3/4"
          aria-hidden="true"
        >
          <path
            d="M7 16C7 11.0294 11.0294 7 16 7C20.9706 7 25 11.0294 25 16C25 20.9706 20.9706 25 16 25"
            stroke="url(#qwGrad)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="16" cy="16" r="4" fill="#00E5FF" />
          <path
            d="M19 19L25.5 25.5"
            stroke="#8B5CF6"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="qwGrad" x1="7" y1="7" x2="25" y2="25" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00E5FF" />
              <stop offset="0.55" stopColor="#14B8A6" />
              <stop offset="1" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {showWordmark && (
        <div className="leading-none">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
              QUEUEWISE
            </span>
            <span className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-cyan-400">
              2.0
            </span>
          </div>
          <span className="text-[10px] tracking-wide text-[var(--text-muted)]">
            Queue Intelligence
          </span>
        </div>
      )}
    </div>
  );
};
