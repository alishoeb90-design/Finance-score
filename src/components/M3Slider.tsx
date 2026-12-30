import React from 'react';

interface M3SliderProps {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  minLabel?: string;
  maxLabel?: string;
  helper?: string;
  onChange: (value: number) => void;
  id: string;
}

export const M3Slider: React.FC<M3SliderProps> = ({
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  minLabel,
  maxLabel,
  helper,
  onChange,
  id,
}) => {
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className={label || valueLabel ? 'space-y-2.5' : 'space-y-1'}>
      {(label || valueLabel) && (
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {label}
          </label>
          <span className="font-mono text-sm font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums whitespace-nowrap shrink-0">
            {valueLabel}
          </span>
        </div>
      )}

      <div className="relative flex items-center h-6">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="m3-slider focus-visible:ring-2 focus-visible:ring-indigo-500/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          style={{
            background: `linear-gradient(to right, var(--slider-active, #4f46e5) 0%, var(--slider-active, #4f46e5) ${pct}%, var(--slider-track, rgba(148,163,184,0.35)) ${pct}%, var(--slider-track, rgba(148,163,184,0.35)) 100%)`,
          }}
        />
      </div>

      {(minLabel || maxLabel || helper) && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">{minLabel ?? ''}</span>
          {helper && <span className="text-center truncate px-2">{helper}</span>}
          <span className="tabular-nums">{maxLabel ?? ''}</span>
        </div>
      )}
    </div>
  );
};
