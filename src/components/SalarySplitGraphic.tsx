import React from 'react';
import { FinancialProfile } from '../types';
import { formatCompactINR, formatINR, sumCustomExpenses } from '../utils/finance';

interface SalarySplitGraphicProps {
  profile: FinancialProfile;
}

interface Slice {
  key: string;
  label: string;
  amount: number;
  color: string;
  dotClass: string;
}

/**
 * Friendly donut chart showing "Where Every ₹100 Goes" — plus a visual
 * side-by-side comparison bar of Your Split vs the 50/30/20 Ideal Split.
 */
export const SalarySplitGraphic: React.FC<SalarySplitGraphicProps> = ({ profile }) => {
  const salary = Math.max(0, profile.salary);
  const { customNeeds, customWants } = sumCustomExpenses(profile);
  const fixedBills = Math.max(0, profile.fixedNeeds) + customNeeds;
  const emis = Math.max(0, profile.existingEmis);
  const wants = Math.max(0, profile.wants) + customWants;
  const totalOutflow = fixedBills + emis + wants;
  const savings = Math.max(0, salary - totalOutflow);
  const overspent = Math.max(0, totalOutflow - salary);

  const totalBase = Math.max(salary, totalOutflow, 1);

  const slices: Slice[] = [
    {
      key: 'bills',
      label: 'Bills & Needs',
      amount: fixedBills,
      color: '#4f46e5',
      dotClass: 'bg-indigo-600 dark:bg-indigo-500',
    },
    {
      key: 'emis',
      label: 'Loan EMIs',
      amount: emis,
      color: '#f59e0b',
      dotClass: 'bg-amber-500',
    },
    {
      key: 'wants',
      label: 'Fun & Wants',
      amount: wants,
      color: '#ec4899',
      dotClass: 'bg-pink-500',
    },
    savings > 0
      ? {
          key: 'savings',
          label: 'Left to Save',
          amount: savings,
          color: '#10b981',
          dotClass: 'bg-emerald-500',
        }
      : {
          key: 'overspent',
          label: 'Overspent',
          amount: overspent,
          color: '#ef4444',
          dotClass: 'bg-rose-500',
        },
  ].filter((s) => s.amount > 0);

  // Donut SVG geometry
  const size = 164;
  const strokeW = 24;
  const r = (size - strokeW) / 2;
  const circumference = 2 * Math.PI * r;

  let cumulative = 0;

  // Plain-English ₹100 breakdown
  const billsPer100 = salary > 0 ? Math.round(((fixedBills + emis) / salary) * 100) : 0;
  const wantsPer100 = salary > 0 ? Math.round((wants / salary) * 100) : 0;
  const savePer100 = salary > 0 ? Math.round(((salary - totalOutflow) / salary) * 100) : 0;

  // Stacked comparison bar widths (clamped cleanly to 100% total)
  const needsPct = ((fixedBills + emis) / totalBase) * 100;
  const wantsPct = (wants / totalBase) * 100;
  const savePct = (savings / totalBase) * 100;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Donut chart */}
        <div
          className="relative flex items-center justify-center shrink-0"
          style={{ width: size, height: size }}
          role="img"
          aria-label={`Monthly salary split across bills, EMIs, wants, and savings`}
        >
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeW}
              className="text-slate-100 dark:text-slate-800"
            />
            {slices.map((slice) => {
              const frac = slice.amount / totalBase;
              const dashLen = Math.max(0, frac * circumference);
              const dashOffset = -cumulative * circumference;
              cumulative += frac;
              return (
                <circle
                  key={slice.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={strokeW}
                  strokeDasharray={`${dashLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dasharray,stroke-dashoffset] duration-300"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Take-home
            </span>
            <span className="font-mono text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
              {formatCompactINR(salary)}
            </span>
          </div>
        </div>

        {/* Plain-English story + legend */}
        <div className="flex-1 w-full min-w-0 space-y-3.5">
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {salary <= 0 ? (
              'Enter your monthly take-home salary to see where every ₹100 goes.'
            ) : savePer100 >= 0 ? (
              <>
                For every <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">₹100</span> you earn:{' '}
                <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">₹{billsPer100}</span> goes to bills &amp; EMIs,{' '}
                <span className="font-mono font-semibold text-pink-600 dark:text-pink-400">₹{wantsPer100}</span> to fun &amp; wants, and{' '}
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">₹{savePer100}</span> stays in your pocket.
              </>
            ) : (
              <>
                Warning: for every <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">₹100</span> you earn, you spend{' '}
                <span className="font-mono font-semibold text-rose-700 dark:text-rose-400">₹{billsPer100 + wantsPer100}</span> — dipping into savings by{' '}
                <span className="font-mono font-semibold text-rose-700 dark:text-rose-400">₹{Math.abs(savePer100)}</span>.
              </>
            )}
          </p>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {slices.map((slice) => {
              const pct = salary > 0 ? Math.round((slice.amount / salary) * 100) : 0;
              return (
                <div key={slice.key} className="flex items-start gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-sm mt-1 shrink-0 ${slice.dotClass}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                      {slice.label}
                    </div>
                    <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatINR(slice.amount)}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        ({pct}%)
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Visual comparison: Your Split vs Ideal 50/30/20 */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
            <span>Your current month</span>
            <span className="tabular-nums">
              {billsPer100}% needs · {wantsPer100}% wants · {Math.max(0, savePer100)}% saved
            </span>
          </div>
          <div className="h-3.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
            <div className="h-full bg-indigo-600 dark:bg-indigo-500 transition-[width] duration-300" style={{ width: `${needsPct}%` }} />
            <div className="h-full bg-pink-500 transition-[width] duration-300" style={{ width: `${wantsPct}%` }} />
            {savings > 0 ? (
              <div className="h-full bg-emerald-500 transition-[width] duration-300" style={{ width: `${savePct}%` }} />
            ) : (
              <div className="h-full bg-rose-500 transition-[width] duration-300" style={{ width: `${(overspent / totalBase) * 100}%` }} />
            )}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>Healthy target (50 / 30 / 20)</span>
            <span className="tabular-nums">50% needs · 30% wants · 20% saved</span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden flex opacity-80">
            <div className="h-full bg-indigo-400 dark:bg-indigo-400/80" style={{ width: '50%' }} />
            <div className="h-full bg-pink-300 dark:bg-pink-400/75" style={{ width: '30%' }} />
            <div className="h-full bg-emerald-400 dark:bg-emerald-400/80" style={{ width: '20%' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

interface RunwayBlocksProps {
  months: number;
  isDeficit: boolean;
  isZero: boolean;
}

/**
 * 6-block visual safety cushion graphic so users immediately grasp how many months
 * of essentials their savings can cover (or how soon savings hit zero in a deficit).
 */
export const RunwayBlocks: React.FC<RunwayBlocksProps> = ({ months, isDeficit, isZero }) => {
  const totalBlocks = 6;
  const clampedMonths = Math.max(0, months);

  return (
    <div className="mt-4 space-y-2">
      <div className="grid grid-cols-6 gap-1.5" role="img" aria-label={`${clampedMonths.toFixed(1)} months out of 6 month target`}>
        {Array.from({ length: totalBlocks }).map((_, i) => {
          const fill = Math.min(1, Math.max(0, clampedMonths - i));
          const fillPct = Math.round(fill * 100);
          const color = isDeficit
            ? 'bg-rose-500 dark:bg-rose-400'
            : isZero
              ? 'bg-amber-500 dark:bg-amber-400'
              : 'bg-emerald-600 dark:bg-emerald-400';

          return (
            <div key={i} className="space-y-1">
              <div className="h-3 rounded-md bg-white/75 dark:bg-slate-900/60 border border-slate-900/10 dark:border-white/10 overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-300 ${color}`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <div className="text-[10px] font-medium text-center text-slate-600 dark:text-slate-400 tabular-nums">
                Mo {i + 1}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-600 dark:text-slate-400">
        {isDeficit
          ? 'Red bars show how many months until your savings hit ₹0 at your current spending pace.'
          : 'Financial goal: keep all 6 blocks filled so an emergency never forces you into debt.'}
      </p>
    </div>
  );
};
