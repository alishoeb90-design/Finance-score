import React from 'react';
import { DecisionEvaluation, FinancialProfile } from '../types';
import { formatCompactINR, formatINR, sumCustomExpenses } from '../utils/finance';

interface AffordabilityMeterProps {
  price: number;
  safeMaxPrice: number;
  verdict: DecisionEvaluation['verdict'];
}

/**
 * Traffic-light affordability track showing Safe (Green), Stretch (Amber),
 * and Too Expensive (Red) zones with a pin marking the user's selected price.
 */
export const AffordabilityMeter: React.FC<AffordabilityMeterProps> = ({
  price,
  safeMaxPrice,
  verdict,
}) => {
  // Scale the bar so the safeMaxPrice lands cleanly at ~48% of the track width
  const safeBase = Math.max(safeMaxPrice, 10000);
  const trackMax = Math.max(safeBase * 2.05, price * 1.15);
  const safeZoneEnd = Math.min(80, Math.max(15, (safeBase / trackMax) * 100));
  const stretchZoneEnd = Math.min(92, Math.max(safeZoneEnd + 12, ((safeBase * 1.5) / trackMax) * 100));
  const pinPos = Math.min(98, Math.max(2, (price / trackMax) * 100));

  const pinColor =
    verdict === 'YES'
      ? 'bg-emerald-600 border-white dark:border-slate-950'
      : verdict === 'WAIT'
        ? 'bg-amber-500 border-white dark:border-slate-950'
        : 'bg-rose-600 border-white dark:border-slate-950';

  const diff = price - safeMaxPrice;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          Price Safety Scale
        </span>
        <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
          {diff <= 0
            ? `${formatCompactINR(Math.abs(diff))} below safe limit`
            : `${formatCompactINR(diff)} above safe limit`}
        </span>
      </div>

      <div className="relative pt-1 pb-6">
        {/* Track zones */}
        <div className="h-3.5 rounded-full overflow-hidden flex w-full">
          <div
            className="h-full bg-emerald-400/85 dark:bg-emerald-500/75"
            style={{ width: `${safeZoneEnd}%` }}
          />
          <div
            className="h-full bg-amber-300/90 dark:bg-amber-500/75"
            style={{ width: `${stretchZoneEnd - safeZoneEnd}%` }}
          />
          <div
            className="h-full bg-rose-400/85 dark:bg-rose-500/75 flex-1"
          />
        </div>

        {/* Safe max divider marker */}
        <div
          className="absolute top-0 h-5.5 w-0.5 bg-slate-900 dark:bg-white rounded-full"
          style={{ left: `${safeZoneEnd}%` }}
          aria-hidden="true"
        />
        <span
          className="absolute top-6 -translate-x-1/2 text-[10px] font-semibold font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums"
          style={{ left: `${Math.min(82, Math.max(18, safeZoneEnd))}%` }}
        >
          Safe max: {formatCompactINR(safeMaxPrice)}
        </span>

        {/* Selected price pin */}
        <div
          className="absolute top-[11px] -translate-x-1/2 -translate-y-1/2 transition-[left] duration-200"
          style={{ left: `${pinPos}%` }}
          title={`Selected: ${formatCompactINR(price)}`}
        >
          <div className={`w-5 h-5 rounded-full border-2 shadow-md ${pinColor}`} />
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 -mt-2">
        <span>Comfortable</span>
        <span>Stretching</span>
        <span>Risky</span>
      </div>
    </div>
  );
};

interface BudgetImpactBarProps {
  profile: FinancialProfile;
  evaluation: DecisionEvaluation;
}

/**
 * Graphical Before vs. After comparison showing how this loan increases your
 * monthly expenses against your 100% take-home salary line — making extra load
 * and negative savings unmistakable at a glance.
 */
export const BudgetImpactBar: React.FC<BudgetImpactBarProps> = ({ profile, evaluation }) => {
  const salary = Math.max(0, profile.salary);
  const { customNeeds, customWants } = sumCustomExpenses(profile);
  const existingBills = Math.max(0, profile.fixedNeeds) + customNeeds;
  const oldEmis = Math.max(0, profile.existingEmis);
  const existingWants = Math.max(0, profile.wants) + customWants;
  const newCost = Math.max(0, evaluation.totalMonthlyOutgo);

  const expensesBefore = existingBills + oldEmis + existingWants;
  const expensesAfter = expensesBefore + newCost;
  const leftoverBefore = Math.max(0, salary - expensesBefore);
  const leftoverAfter = Math.max(0, salary - expensesAfter);
  const shortfallBefore = Math.max(0, expensesBefore - salary);
  const shortfallAfter = Math.max(0, expensesAfter - salary);

  const base = Math.max(salary, expensesBefore, expensesAfter, 1);
  const salaryLinePos = salary > 0 ? Math.min(100, (salary / base) * 100) : 0;

  const pct = (val: number) => (val / base) * 100;
  const extraLoadPct = salary > 0 ? (newCost / salary) * 100 : 0;
  const isOverBudget = shortfallAfter > 0;
  const isZeroSavings = salary > 0 && leftoverAfter === 0 && shortfallAfter === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            Monthly Expenses: Before vs. After
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {newCost > 0
              ? `Extra load on your ₹${salary.toLocaleString('en-IN')} salary: +${formatINR(newCost)}/mo (+${extraLoadPct.toFixed(1)}%)`
              : 'No extra monthly EMI load added.'}
          </p>
        </div>

        <span
          className={`text-xs font-bold font-mono tabular-nums ${
            isOverBudget
              ? 'text-rose-700 dark:text-rose-400'
              : isZeroSavings
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {isOverBudget
            ? `Overspent by ${formatINR(shortfallAfter)}/mo`
            : isZeroSavings
              ? '₹0/mo left to save'
              : `${formatINR(leftoverAfter)}/mo saved`}
        </span>
      </div>

      {/* Two stacked bars sharing the same horizontal scale & 100% salary line */}
      <div className="relative space-y-4 pt-6 pb-2">
        {/* Vertical 100% Salary Marker when overspending or close */}
        {salary > 0 && (expensesAfter > salary * 0.9 || expensesBefore > salary * 0.9) && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70 dark:bg-white/70 z-10 pointer-events-none"
            style={{ left: `${salaryLinePos}%` }}
            aria-hidden="true"
          >
            <span className="absolute -top-4 -translate-x-1/2 text-[10px] font-semibold font-mono text-slate-700 dark:text-slate-200 whitespace-nowrap tabular-nums">
              100% salary
            </span>
          </div>
        )}

        {/* Row 1: NOW (Before this loan) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Before (Current month)
            </span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              {formatINR(expensesBefore)} spent ·{' '}
              <span
                className={
                  shortfallBefore > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }
              >
                {shortfallBefore > 0
                  ? `-${formatINR(shortfallBefore)} deficit`
                  : `${formatINR(leftoverBefore)} saved`}
              </span>
            </span>
          </div>
          <div className="h-5 rounded-lg overflow-hidden flex bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-slate-400 dark:bg-slate-600 transition-[width] duration-300"
              style={{ width: `${pct(existingBills)}%` }}
              title={`Bills & needs: ${formatINR(existingBills)}`}
            />
            <div
              className="h-full bg-amber-400 dark:bg-amber-500/90 transition-[width] duration-300"
              style={{ width: `${pct(oldEmis)}%` }}
              title={`Old EMIs: ${formatINR(oldEmis)}`}
            />
            <div
              className="h-full bg-pink-400 dark:bg-pink-500/80 transition-[width] duration-300"
              style={{ width: `${pct(existingWants)}%` }}
              title={`Wants: ${formatINR(existingWants)}`}
            />
            {leftoverBefore > 0 && (
              <div
                className="h-full bg-emerald-500/85 transition-[width] duration-300"
                style={{ width: `${pct(leftoverBefore)}%` }}
                title={`Savings: ${formatINR(leftoverBefore)}`}
              />
            )}
          </div>
        </div>

        {/* Row 2: AFTER (With this loan) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              After (With this {evaluation.category === 'other' ? 'loan' : evaluation.category})
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatINR(expensesAfter)} spent ·{' '}
              <span
                className={
                  isOverBudget
                    ? 'text-rose-700 dark:text-rose-400'
                    : isZeroSavings
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                }
              >
                {isOverBudget
                  ? `-${formatINR(shortfallAfter)} deficit`
                  : `${formatINR(leftoverAfter)} saved`}
              </span>
            </span>
          </div>
          <div className="h-6 rounded-lg overflow-hidden flex bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-slate-400 dark:bg-slate-600 transition-[width] duration-300"
              style={{ width: `${pct(existingBills)}%` }}
              title={`Bills & needs: ${formatINR(existingBills)}`}
            />
            <div
              className="h-full bg-amber-400 dark:bg-amber-500/90 transition-[width] duration-300"
              style={{ width: `${pct(oldEmis)}%` }}
              title={`Old EMIs: ${formatINR(oldEmis)}`}
            />
            <div
              className="h-full bg-pink-400 dark:bg-pink-500/80 transition-[width] duration-300"
              style={{ width: `${pct(existingWants)}%` }}
              title={`Wants: ${formatINR(existingWants)}`}
            />
            {newCost > 0 && (
              <div
                className={`h-full transition-[width] duration-300 ${
                  isOverBudget
                    ? 'bg-rose-600 dark:bg-rose-500'
                    : 'bg-indigo-600 dark:bg-indigo-400'
                }`}
                style={{ width: `${pct(newCost)}%` }}
                title={`New loan cost: ${formatINR(newCost)}/mo`}
              />
            )}
            {leftoverAfter > 0 && (
              <div
                className="h-full bg-emerald-500 transition-[width] duration-300"
                style={{ width: `${pct(leftoverAfter)}%` }}
                title={`Leftover savings: ${formatINR(leftoverAfter)}`}
              />
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600" aria-hidden="true" />
          Bills ({formatCompactINR(existingBills)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 dark:bg-amber-500/90" aria-hidden="true" />
          Old EMIs ({formatCompactINR(oldEmis)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-pink-400 dark:bg-pink-500/80" aria-hidden="true" />
          Wants ({formatCompactINR(existingWants)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`w-2.5 h-2.5 rounded-sm ${
              isOverBudget ? 'bg-rose-600 dark:bg-rose-500' : 'bg-indigo-600 dark:bg-indigo-400'
            }`}
            aria-hidden="true"
          />
          New loan ({formatCompactINR(newCost)}/mo)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
          Savings ({formatCompactINR(leftoverAfter)})
        </span>
      </div>
    </div>
  );
};

interface ScoreShiftBarsProps {
  before: number;
  after: number;
}

export const ScoreShiftBars: React.FC<ScoreShiftBarsProps> = ({ before, after }) => {
  const colorFor = (s: number) =>
    s >= 80 ? 'bg-emerald-500' : s >= 55 ? 'bg-amber-500' : s >= 30 ? 'bg-orange-500' : 'bg-rose-500';

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <span className="w-12 text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
          Today
        </span>
        <div className="flex-1 h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${colorFor(before)}`}
            style={{ width: `${Math.min(100, Math.max(0, before))}%` }}
          />
        </div>
        <span className="w-9 text-right font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
          {before}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="w-12 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shrink-0">
          After
        </span>
        <div className="flex-1 h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${colorFor(after)}`}
            style={{ width: `${Math.min(100, Math.max(0, after))}%` }}
          />
        </div>
        <span className="w-9 text-right font-mono text-xs font-bold text-slate-900 dark:text-slate-50 tabular-nums shrink-0">
          {after}
        </span>
      </div>
    </div>
  );
};
