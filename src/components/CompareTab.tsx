import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Home,
  ReceiptIndianRupee,
  Scale,
  Smartphone,
  Trash2,
  XCircle,
} from 'lucide-react';
import { PurchaseCategory, SavedCheck, Verdict } from '../types';
import { formatCompactINR, formatINR } from '../utils/finance';

interface CompareTabProps {
  checks: SavedCheck[];
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onGoToChecks: () => void;
}

function CategoryIcon({ category, className }: { category: PurchaseCategory; className?: string }) {
  if (category === 'car') return <Car className={className} aria-hidden="true" />;
  if (category === 'house') return <Home className={className} aria-hidden="true" />;
  if (category === 'other') return <ReceiptIndianRupee className={className} aria-hidden="true" />;
  return <Smartphone className={className} aria-hidden="true" />;
}

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  if (verdict === 'YES') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
        <span>YES</span>
      </span>
    );
  }
  if (verdict === 'NO') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap">
        <XCircle className="w-4 h-4" aria-hidden="true" />
        <span>NO</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
      <Clock className="w-4 h-4" aria-hidden="true" />
      <span>WAIT</span>
    </span>
  );
}

const VERDICT_RANK: Record<Verdict, number> = { YES: 3, WAIT: 2, NO: 1 };

export const CompareTab: React.FC<CompareTabProps> = ({
  checks,
  onDelete,
  onClearAll,
  onGoToChecks,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  // Filter out stale IDs if items were deleted
  const validSelected = useMemo(
    () => selectedIds.filter((id) => checks.some((c) => c.id === id)).slice(0, 2),
    [selectedIds, checks]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const cleaned = prev.filter((item) => checks.some((c) => c.id === item));
      if (cleaned.includes(id)) {
        return cleaned.filter((item) => item !== id);
      }
      if (cleaned.length >= 2) {
        return [cleaned[1], id];
      }
      return [...cleaned, id];
    });
  };

  const itemA = validSelected.length === 2 ? checks.find((c) => c.id === validSelected[0]) : undefined;
  const itemB = validSelected.length === 2 ? checks.find((c) => c.id === validSelected[1]) : undefined;

  if (checks.length === 0) {
    return (
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 px-6 py-16 text-center max-w-xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
          <Scale className="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 mt-5">
          No saved checks yet
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-sm mx-auto leading-relaxed">
          Evaluate a Car, Phone, House, or Other loan in the Loans tab and save it here to track history or compare two options side by side.
        </p>
        <button
          type="button"
          onClick={onGoToChecks}
          className="mt-6 inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
        >
          <span>Go to Loans</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Side-by-Side Comparison Table when 2 selected */}
      {itemA && itemB && (
        <section
          aria-labelledby="compare-table-heading"
          className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 overflow-hidden"
        >
          <div className="px-5 py-4 bg-indigo-50/70 dark:bg-indigo-950/40 border-b border-indigo-100 dark:border-indigo-900/50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <Scale className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
              <h2
                id="compare-table-heading"
                className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 truncate"
              >
                Side-by-Side Comparison
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] px-2"
            >
              Clear selection
            </button>
          </div>

          {/* Visual Head-to-Head Bars */}
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 truncate max-w-[46%]">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 dark:bg-indigo-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{itemA.label}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 truncate max-w-[46%]">
                <span className="truncate">{itemB.label}</span>
                <span className="w-2.5 h-2.5 rounded-sm bg-teal-500 shrink-0" aria-hidden="true" />
              </span>
            </div>

            {[
              {
                label: 'Price (lower is easier)',
                a: itemA.price,
                b: itemB.price,
                fmt: (v: number) => formatCompactINR(v),
              },
              {
                label: 'Monthly EMI (lower is safer)',
                a: itemA.monthlyEmi,
                b: itemB.monthlyEmi,
                fmt: (v: number) => formatINR(v),
              },
              {
                label: 'Health Score After (higher is better)',
                a: itemA.scoreAfter,
                b: itemB.scoreAfter,
                maxOverride: 100,
                fmt: (v: number) => `${v}/100`,
              },
              {
                label: 'Freedom Delay (lower is better)',
                a: itemA.freedomDelayYears,
                b: itemB.freedomDelayYears,
                fmt: (v: number) => `${v.toFixed(1)} yrs`,
              },
            ].map((row) => {
              const maxVal = row.maxOverride ?? Math.max(row.a, row.b, 1);
              const pctA = Math.min(100, Math.max(row.a > 0 ? 4 : 0, (row.a / maxVal) * 100));
              const pctB = Math.min(100, Math.max(row.b > 0 ? 4 : 0, (row.b / maxVal) * 100));
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {row.label}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-[width] duration-300"
                          style={{ width: `${pctA}%` }}
                        />
                      </div>
                      <span className="w-20 text-right font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200 tabular-nums shrink-0">
                        {row.fmt(row.a)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-teal-500 transition-[width] duration-300"
                          style={{ width: `${pctB}%` }}
                        />
                      </div>
                      <span className="w-20 text-right font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200 tabular-nums shrink-0">
                        {row.fmt(row.b)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5 font-medium w-1/3">Metric</th>
                  <th className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 w-1/3">
                    <div className="truncate max-w-[180px] sm:max-w-xs">{itemA.label}</div>
                    <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                      {itemA.category} · {itemA.tenureLabel}
                    </div>
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 w-1/3">
                    <div className="truncate max-w-[180px] sm:max-w-xs">{itemB.label}</div>
                    <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                      {itemB.category} · {itemB.tenureLabel}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-600 dark:text-slate-400">Price</td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemA.price < itemB.price
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatCompactINR(itemA.price)}
                  </td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemB.price < itemA.price
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatCompactINR(itemB.price)}
                  </td>
                </tr>

                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-600 dark:text-slate-400">
                    Monthly EMI
                  </td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemA.monthlyEmi < itemB.monthlyEmi
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatINR(itemA.monthlyEmi)}
                  </td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemB.monthlyEmi < itemA.monthlyEmi
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatINR(itemB.monthlyEmi)}
                  </td>
                </tr>

                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-600 dark:text-slate-400">
                    Verdict
                  </td>
                  <td className="py-3.5 px-4">
                    <VerdictBadge verdict={itemA.verdict} />
                    {VERDICT_RANK[itemA.verdict] > VERDICT_RANK[itemB.verdict] && (
                      <span className="ml-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Better
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <VerdictBadge verdict={itemB.verdict} />
                    {VERDICT_RANK[itemB.verdict] > VERDICT_RANK[itemA.verdict] && (
                      <span className="ml-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Better
                      </span>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-600 dark:text-slate-400">
                    Score After
                  </td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemA.scoreAfter > itemB.scoreAfter
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {itemA.scoreAfter}/100
                  </td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemB.scoreAfter > itemA.scoreAfter
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {itemB.scoreAfter}/100
                  </td>
                </tr>

                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-600 dark:text-slate-400">
                    Freedom Delay
                  </td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemA.freedomDelayYears < itemB.freedomDelayYears
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {itemA.freedomDelayYears.toFixed(1)} yrs
                  </td>
                  <td
                    className={`py-3.5 px-4 font-mono tabular-nums ${
                      itemB.freedomDelayYears < itemA.freedomDelayYears
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {itemB.freedomDelayYears.toFixed(1)} yrs
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Saved History List */}
      <section aria-labelledby="saved-history-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="saved-history-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              Saved Checks ({checks.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {validSelected.length === 0
                ? 'Select any 2 items to compare side by side.'
                : validSelected.length === 1
                  ? 'Select 1 more item to show the comparison table.'
                  : 'Showing side-by-side comparison for your 2 selected checks.'}
            </p>
          </div>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              Clear all
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setSelectedIds([]);
                  setConfirmClear(false);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {checks.map((item) => {
            const isSelected = validSelected.includes(item.id);
            const delta = item.scoreAfter - item.scoreBefore;
            const deltaStr = delta === 0 ? '0' : delta > 0 ? `+${delta}` : `${delta}`;

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 flex items-center gap-3.5 transition-colors ${
                  isSelected
                    ? 'bg-indigo-50/60 dark:bg-indigo-950/30'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                }`}
              >
                {/* Checkbox button with 44px tap target */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isSelected}
                  aria-label={`Select ${item.label} for comparison`}
                  onClick={() => toggleSelect(item.id)}
                  className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500 dark:text-slate-950'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />}
                  </span>
                </button>

                {/* Category Icon */}
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <CategoryIcon category={item.category} className="w-5 h-5" />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
                      {item.label}
                    </h3>
                    <VerdictBadge verdict={item.verdict} />
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize font-medium">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatCompactINR(item.price)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Score {item.scoreBefore}→{item.scoreAfter} ({deltaStr})
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="hidden sm:inline font-mono tabular-nums">
                      EMI {formatINR(item.monthlyEmi)}/mo
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="hidden sm:inline font-mono tabular-nums">
                      Delay {item.freedomDelayYears.toFixed(1)} yrs
                    </span>
                  </div>
                </div>

                {/* Delete button */}
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`Delete ${item.label}`}
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
