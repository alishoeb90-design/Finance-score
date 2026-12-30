import React from 'react';
import { HealthBand } from '../types';

interface ScoreRingProps {
  score: number;
  band: HealthBand;
  size?: number;
}

export const getBandStyles = (band: HealthBand) => {
  switch (band) {
    case 'Strong':
      return {
        stroke: '#059669',
        text: 'text-emerald-700 dark:text-emerald-400',
        friendlyLabel: 'Great shape',
        plainMeaning: 'Your money has a strong safety cushion and low debt.',
      };
    case 'Stable':
      return {
        stroke: '#d97706',
        text: 'text-amber-700 dark:text-amber-400',
        friendlyLabel: 'Doing okay',
        plainMeaning: 'You are managing, with room to save more for peace of mind.',
      };
    case 'Fragile':
      return {
        stroke: '#ea580c',
        text: 'text-orange-700 dark:text-orange-400',
        friendlyLabel: 'Getting tight',
        plainMeaning: 'Bills or loans are squeezing your budget. One surprise expense could hurt.',
      };
    case 'Critical':
      return {
        stroke: '#dc2626',
        text: 'text-rose-700 dark:text-rose-400',
        friendlyLabel: 'Needs attention',
        plainMeaning: 'Too little is left over each month. Avoid new loans until this improves.',
      };
  }
};

/**
 * Semicircle speedometer gauge that makes a 0–100 financial health score
 * instantly readable at a glance: Red (0–29) -> Orange (30–54) -> Amber (55–79) -> Green (80–100).
 */
export const ScoreRing: React.FC<ScoreRingProps> = ({ score, band, size = 196 }) => {
  const clamped = Math.min(100, Math.max(0, score));
  const styles = getBandStyles(band);

  // Semicircle geometry centered at (100, 98), radius 76
  const cx = 100;
  const cy = 98;
  const r = 74;
  const strokeW = 16;

  // Helper to convert 0..100 score to SVG point on upper semicircle (180deg -> 0deg)
  const pointOnArc = (pct: number, radius = r) => {
    const angle = Math.PI - (pct / 100) * Math.PI; // PI (left) -> 0 (right)
    return {
      x: cx + radius * Math.cos(angle),
      y: cy - radius * Math.sin(angle),
    };
  };

  const arcPath = (startPct: number, endPct: number) => {
    const start = pointOnArc(startPct);
    const end = pointOnArc(endPct);
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  // Needle position
  const needleTip = pointOnArc(clamped, r - 6);
  const needleAngle = -90 + (clamped / 100) * 180; // -90deg (left) -> +90deg (right)

  const height = Math.round(size * 0.64);

  return (
    <div
      className="flex flex-col items-center shrink-0 select-none"
      style={{ width: size }}
      role="img"
      aria-label={`Financial Health Score ${clamped} out of 100, ${band} — ${styles.friendlyLabel}`}
    >
      <svg viewBox="0 0 200 120" width={size} height={height} className="overflow-visible">
        {/* Colored zone arcs with small gaps */}
        <path
          d={arcPath(0, 28)}
          fill="none"
          stroke="#ef4444"
          strokeWidth={strokeW}
          strokeLinecap="round"
          opacity={band === 'Critical' ? 1 : 0.35}
        />
        <path
          d={arcPath(31, 53)}
          fill="none"
          stroke="#f97316"
          strokeWidth={strokeW}
          strokeLinecap="round"
          opacity={band === 'Fragile' ? 1 : 0.35}
        />
        <path
          d={arcPath(56, 78)}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={strokeW}
          strokeLinecap="round"
          opacity={band === 'Stable' ? 1 : 0.35}
        />
        <path
          d={arcPath(81, 100)}
          fill="none"
          stroke="#10b981"
          strokeWidth={strokeW}
          strokeLinecap="round"
          opacity={band === 'Strong' ? 1 : 0.35}
        />

        {/* Rotating needle */}
        <g
          style={{
            transformOrigin: `${cx}px ${cy}px`,
            transform: `rotate(${needleAngle}deg)`,
            transition: 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={cy - (r - 12)}
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="text-slate-900 dark:text-slate-100"
          />
        </g>

        {/* Needle center pivot */}
        <circle cx={cx} cy={cy} r="7" className="fill-slate-900 dark:fill-slate-100" />
        <circle cx={cx} cy={cy} r="3" className="fill-white dark:fill-slate-900" />

        {/* Small marker dot on arc edge */}
        <circle
          cx={needleTip.x}
          cy={needleTip.y}
          r="0"
          fill="transparent"
        />

        {/* Left / Right zone labels */}
        <text
          x="16"
          y="116"
          className="fill-slate-400 dark:fill-slate-500 text-[9px] font-semibold"
          textAnchor="middle"
        >
          Risky
        </text>
        <text
          x="184"
          y="116"
          className="fill-slate-400 dark:fill-slate-500 text-[9px] font-semibold"
          textAnchor="middle"
        >
          Safe
        </text>
      </svg>

      <div className="text-center -mt-2">
        <span className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums leading-none">
          {clamped}
        </span>
        <span className="text-sm font-medium text-slate-400 dark:text-slate-500 ml-1 tabular-nums">
          / 100
        </span>
      </div>
    </div>
  );
};
