import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileDown,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react';
import { CustomExpense, CustomExpenseType, FinancialProfile } from '../types';
import {
  computeAllocationGaps,
  computeHealthScore,
  DEFAULT_PROFILE,
  formatCompactINR,
  formatINR,
  sumCustomExpenses,
} from '../utils/finance';
import { getBandStyles, ScoreRing } from './ScoreRing';
import { RunwayBlocks, SalarySplitGraphic } from './SalarySplitGraphic';
import { exportDashboardPdf } from '../utils/pdfExport';

const FRIENDLY_SCORE_QUESTIONS: Record<string, string> = {
  'Savings Rate': 'How much do you keep?',
  'EMI Burden': 'How heavy are your loans?',
  'Emergency Coverage': 'If pay stops, how long are you safe?',
  'Fixed Needs Ratio': 'Are bills eating your salary?',
};

interface DashboardTabProps {
  profile: FinancialProfile;
  onChange: (next: FinancialProfile) => void;
  onGoToChecks: () => void;
}

interface FieldConfig {
  key: 'salary' | 'fixedNeeds' | 'existingEmis' | 'wants' | 'liquidSavings';
  label: string;
  helper: string;
  placeholder: string;
}

const INPUT_FIELDS: FieldConfig[] = [
  {
    key: 'salary',
    label: 'Monthly Take-Home Salary',
    helper: 'Net in-hand pay credited each month',
    placeholder: 'Enter monthly salary',
  },
  {
    key: 'fixedNeeds',
    label: 'Fixed Monthly Needs',
    helper: 'Rent, bills, groceries — excluding EMIs',
    placeholder: 'Enter monthly bills',
  },
  {
    key: 'existingEmis',
    label: 'Existing Monthly EMIs',
    helper: 'All current loan & card EMIs combined',
    placeholder: 'Enter total EMIs (0 if none)',
  },
  {
    key: 'wants',
    label: 'Monthly Wants',
    helper: 'Dining, shopping, travel, subscriptions',
    placeholder: 'Enter monthly wants',
  },
  {
    key: 'liquidSavings',
    label: 'Current Liquid Savings',
    helper: 'Cash, savings accounts, and FDs',
    placeholder: 'Enter total savings',
  },
];

export const DashboardTab: React.FC<DashboardTabProps> = ({
  profile,
  onChange,
  onGoToChecks,
}) => {
  const health = useMemo(() => computeHealthScore(profile), [profile]);
  const allocations = useMemo(() => computeAllocationGaps(profile), [profile]);
  const customTotals = useMemo(() => sumCustomExpenses(profile), [profile]);
  const bandStyle = getBandStyles(health.band);

  // Add custom expense form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newType, setNewType] = useState<CustomExpenseType>('want');
  const [addError, setAddError] = useState('');

  // Edit custom expense state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editType, setEditType] = useState<CustomExpenseType>('want');
  const [editError, setEditError] = useState('');

  const handleFieldChange = (key: FieldConfig['key'], rawValue: string) => {
    const cleaned = rawValue.replace(/[^\d]/g, '');
    const numeric = cleaned === '' ? 0 : Math.min(1000000000, parseInt(cleaned, 10));
    onChange({ ...profile, [key]: numeric });
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    const numeric = parseInt(newAmount.replace(/[^\d]/g, '') || '0', 10);
    if (!trimmed) {
      setAddError('Enter a category name.');
      return;
    }
    if (numeric <= 0) {
      setAddError('Enter a monthly amount greater than ₹0.');
      return;
    }
    const nextItem: CustomExpense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed.slice(0, 48),
      amount: Math.min(100000000, numeric),
      type: newType,
    };
    onChange({
      ...profile,
      customExpenses: [...profile.customExpenses, nextItem],
    });
    setNewName('');
    setNewAmount('');
    setNewType('want');
    setAddError('');
    setShowAddForm(false);
  };

  const startEdit = (item: CustomExpense) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditAmount(String(item.amount));
    setEditType(item.type);
    setEditError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError('');
  };

  const saveEdit = (id: string) => {
    const trimmed = editName.trim();
    const numeric = parseInt(editAmount.replace(/[^\d]/g, '') || '0', 10);
    if (!trimmed) {
      setEditError('Name is required.');
      return;
    }
    if (numeric <= 0) {
      setEditError('Amount must be greater than ₹0.');
      return;
    }
    onChange({
      ...profile,
      customExpenses: profile.customExpenses.map((item) =>
        item.id === id
          ? {
              ...item,
              name: trimmed.slice(0, 48),
              amount: Math.min(100000000, numeric),
              type: editType,
            }
          : item
      ),
    });
    setEditingId(null);
    setEditError('');
  };

  const handleDeleteExpense = (id: string) => {
    onChange({
      ...profile,
      customExpenses: profile.customExpenses.filter((item) => item.id !== id),
    });
    if (editingId === id) {
      setEditingId(null);
      setEditError('');
    }
  };

  const isDeficit = health.cashflow < 0;
  const isZero = health.cashflow === 0;
  const bankruptcyMonths =
    isDeficit && Math.abs(health.cashflow) > 0
      ? profile.liquidSavings / Math.abs(health.cashflow)
      : 0;
  const runwayMonths =
    health.totalNeeds > 0
      ? profile.liquidSavings / health.totalNeeds
      : profile.liquidSavings > 0
        ? 12
        : 0;

  return (
    <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
      {/* Left column: Salary Blueprint + Custom Expense Categories */}
      <section
        aria-labelledby="blueprint-heading"
        className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2
              id="blueprint-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              Salary Blueprint
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Changes recalculate and save locally in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_PROFILE)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear all</span>
          </button>
        </div>

        <div className="space-y-4">
          {INPUT_FIELDS.map((field) => {
            const value = profile[field.key];
            const salary = profile.salary;

            // Compute live suggested target OR leading/lagging note once salary is entered
            let noteText = '';
            let noteTone: 'guide' | 'leading' | 'lagging' = 'guide';

            if (salary > 0) {
              const safeNeedsTotal = Math.round(salary * 0.5);
              const safeEmiCap = Math.round(salary * 0.2);
              const safeCarEmi = Math.round(salary * 0.08);
              const safeWantsCap = Math.round(salary * 0.3);
              const goodSavingsGoal = Math.round(salary * 0.2);
              const strongSavingsGoal = Math.round(salary * 0.3);

              if (field.key === 'salary') {
                noteTone = 'guide';
                noteText = `Suggested plan for ${formatINR(salary)}/mo: Needs + EMIs ≤ ${formatINR(safeNeedsTotal)} · Wants ≤ ${formatINR(safeWantsCap)} · Savings ${formatINR(goodSavingsGoal)}–${formatINR(strongSavingsGoal)}/mo.`;
              } else if (field.key === 'fixedNeeds') {
                const suggestedFixed = Math.max(0, safeNeedsTotal - profile.existingEmis);
                const combinedNeeds = profile.fixedNeeds + customTotals.customNeeds + profile.existingEmis;
                if (value === 0) {
                  noteTone = 'guide';
                  noteText = `Suggested: aim around ${formatINR(suggestedFixed)}/mo (so Fixed Needs + EMIs stay under ${formatINR(safeNeedsTotal)}/mo, 50%).`;
                } else {
                  const diff = safeNeedsTotal - combinedNeeds;
                  if (diff >= 0) {
                    noteTone = 'leading';
                    noteText = `Leading! Needs + EMIs are ${formatINR(diff)}/mo under the 50% limit (${formatINR(safeNeedsTotal)}/mo).`;
                  } else {
                    noteTone = 'lagging';
                    noteText = `Lagging! Needs + EMIs are ${formatINR(Math.abs(diff))}/mo over the 50% limit (${formatINR(safeNeedsTotal)}/mo).`;
                  }
                }
              } else if (field.key === 'existingEmis') {
                if (value === 0) {
                  noteTone = 'guide';
                  noteText = `Suggested: keep total EMIs under ${formatINR(safeEmiCap)}/mo (20%). Max safe new car EMI: ${formatINR(safeCarEmi)}/mo.`;
                } else {
                  const room = safeEmiCap - profile.existingEmis;
                  if (room > 0) {
                    noteTone = 'leading';
                    noteText = `Leading! You have ${formatINR(room)}/mo safe EMI room left below 20% (${formatINR(safeEmiCap)}/mo). Safe car EMI: ${formatINR(safeCarEmi)}/mo.`;
                  } else if (room === 0) {
                    noteTone = 'lagging';
                    noteText = `Right at your 20% EMI limit (${formatINR(safeEmiCap)}/mo) — avoid adding new loans.`;
                  } else {
                    noteTone = 'lagging';
                    noteText = `Lagging! EMIs are ${formatINR(Math.abs(room))}/mo above the safe 20% cap (${formatINR(safeEmiCap)}/mo).`;
                  }
                }
              } else if (field.key === 'wants') {
                const totalWants = profile.wants + customTotals.customWants;
                if (value === 0) {
                  noteTone = 'guide';
                  noteText = `Suggested: keep dining, shopping & fun within ${formatINR(safeWantsCap)}/mo (30% of salary).`;
                } else {
                  const diff = safeWantsCap - totalWants;
                  if (diff >= 0) {
                    noteTone = 'leading';
                    noteText = `Leading! You are ${formatINR(diff)}/mo under your 30% wants budget (${formatINR(safeWantsCap)}/mo).`;
                  } else {
                    noteTone = 'lagging';
                    noteText = `Lagging! You are spending ${formatINR(Math.abs(diff))}/mo over your 30% wants budget (${formatINR(safeWantsCap)}/mo).`;
                  }
                }
              } else if (field.key === 'liquidSavings') {
                const baseMonthlyNeeds = health.totalNeeds > 0 ? health.totalNeeds : safeNeedsTotal;
                const emergencyGoal = Math.round(baseMonthlyNeeds * 6);
                if (value === 0) {
                  noteTone = 'guide';
                  noteText = `Suggested emergency savings: ${formatINR(emergencyGoal)} (6 months of essential bills at ${formatINR(baseMonthlyNeeds)}/mo).`;
                } else {
                  const diff = profile.liquidSavings - emergencyGoal;
                  if (diff >= 0) {
                    noteTone = 'leading';
                    noteText = `Leading! You are ${formatINR(diff)} ahead of your 6-month safety goal (${formatINR(emergencyGoal)}).`;
                  } else {
                    noteTone = 'lagging';
                    noteText = `Lagging! Save ${formatINR(Math.abs(diff))} more to reach your 6-month safety buffer (${formatINR(emergencyGoal)}).`;
                  }
                }
              }
            }

            const noteStyle =
              noteTone === 'leading'
                ? 'bg-emerald-50/85 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                : noteTone === 'lagging'
                  ? 'bg-rose-50/85 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-900/60 text-rose-800 dark:text-rose-300'
                  : 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/60 text-indigo-800 dark:text-indigo-200';

            return (
              <div key={field.key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor={`field-${field.key}`}
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {field.label}
                  </label>
                  {value > 0 && (
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                      {formatCompactINR(value)}
                    </span>
                  )}
                </div>
                <div className="relative flex items-center">
                  <span
                    className="absolute left-3.5 text-sm font-semibold text-slate-400 dark:text-slate-500 pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    ₹
                  </span>
                  <input
                    id={`field-${field.key}`}
                    type="text"
                    inputMode="numeric"
                    value={value === 0 ? '' : value.toLocaleString('en-IN')}
                    placeholder={field.placeholder}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    className="w-full h-12 pl-8 pr-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700/80 text-base font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums placeholder:text-slate-400 placeholder:font-sans placeholder:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{field.helper}</p>
                {noteText && (
                  <div
                    className={`mt-1 px-3 py-2 rounded-lg border text-[11px] font-medium leading-snug tabular-nums ${noteStyle}`}
                  >
                    {noteText}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Custom Expense Categories section */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Custom Expense Categories
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {profile.customExpenses.length === 0
                  ? 'Add recurring items like parents support, gym, or insurance.'
                  : `${formatINR(customTotals.totalCustom)}/mo total · ${formatINR(customTotals.customNeeds)} need · ${formatINR(customTotals.customWants)} want`}
              </p>
            </div>
            {!showAddForm && (
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(true);
                  setAddError('');
                }}
                className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            )}
          </div>

          {/* Add new custom expense form */}
          {showAddForm && (
            <form
              onSubmit={handleAddExpense}
              className="mb-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="space-y-1">
                <label
                  htmlFor="new-expense-name"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Category name
                </label>
                <input
                  id="new-expense-name"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (addError) setAddError('');
                  }}
                  placeholder="e.g., Parents support, Gym, Pet care"
                  maxLength={48}
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="new-expense-amount"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Monthly amount
                  </label>
                  <div className="relative flex items-center">
                    <span
                      className="absolute left-2.5 text-xs font-semibold text-slate-400 pointer-events-none"
                      aria-hidden="true"
                    >
                      ₹
                    </span>
                    <input
                      id="new-expense-amount"
                      type="text"
                      inputMode="numeric"
                      value={newAmount === '' ? '' : Number(newAmount).toLocaleString('en-IN')}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/[^\d]/g, '');
                        setNewAmount(cleaned);
                        if (addError) setAddError('');
                      }}
                      placeholder="5,000"
                      className="w-full h-10 pl-6 pr-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Bucket
                  </span>
                  <div className="grid grid-cols-2 p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 h-10">
                    {(['need', 'want'] as CustomExpenseType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewType(t)}
                        className={`rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          newType === t
                            ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {addError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{addError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setAddError('');
                    setNewName('');
                    setNewAmount('');
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Add Expense
                </button>
              </div>
            </form>
          )}

          {/* List of custom expenses */}
          {profile.customExpenses.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {profile.customExpenses.map((item) => {
                const isEditing = editingId === item.id;
                if (isEditing) {
                  return (
                    <li key={item.id} className="py-3 space-y-2.5">
                      <input
                        type="text"
                        aria-label="Edit category name"
                        value={editName}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          if (editError) setEditError('');
                        }}
                        maxLength={48}
                        className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="relative flex items-center">
                          <span
                            className="absolute left-2.5 text-xs font-semibold text-slate-400 pointer-events-none"
                            aria-hidden="true"
                          >
                            ₹
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label="Edit monthly amount"
                            value={editAmount === '' ? '' : Number(editAmount).toLocaleString('en-IN')}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/[^\d]/g, '');
                              setEditAmount(cleaned);
                              if (editError) setEditError('');
                            }}
                            className="w-full h-10 pl-6 pr-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 h-10">
                          {(['need', 'want'] as CustomExpenseType[]).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setEditType(t)}
                              className={`rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                                editType === t
                                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                      {editError && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          {editError}
                        </p>
                      )}
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(item.id)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize tabular-nums">
                        {item.type} · <span className="font-mono text-slate-700 dark:text-slate-300">{formatINR(item.amount)}/mo</span>
                      </p>
                    </div>
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Summary strip */}
        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Monthly Outflow</p>
            <p className="font-mono text-base font-semibold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
              {formatINR(health.totalExpenses)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Cashflow</p>
            <p
              className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${
                health.cashflow > 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : health.cashflow === 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {health.cashflow > 0 ? `+${formatINR(health.cashflow)}` : formatINR(health.cashflow)}
            </p>
          </div>
        </div>
      </section>

      {/* Right column: Visual Diagnostic Cards (or clean welcome state until salary is entered) */}
      <div className="lg:col-span-7 space-y-5">
        {profile.salary <= 0 ? (
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 px-6 py-14 text-center">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
              <Wallet className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 mt-5">
              Start by entering your monthly salary
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
              As soon as you type your take-home pay on the left, you&apos;ll see personalized suggestions under each box — plus live notes showing where you are <span className="text-emerald-700 dark:text-emerald-400 font-semibold">leading</span> or <span className="text-rose-700 dark:text-rose-400 font-semibold">lagging</span>.
            </p>
            <div className="mt-6 max-w-md mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-900 dark:text-slate-100">Health Meter</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">0–100 score &amp; exact rupee targets</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-900 dark:text-slate-100">Safety Cushion</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">6-month emergency runway blocks</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-900 dark:text-slate-100">₹100 Split</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">Visual donut vs. 50/30/20 ideal</p>
              </div>
            </div>
          </section>
        ) : (
        <>
        {/* Card 1: Financial Health Score (Speedometer Gauge) */}
        <section
          aria-labelledby="health-score-heading"
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="flex items-center justify-center sm:justify-start">
              <ScoreRing score={health.score} band={health.band} size={196} />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Your Money Health Meter
              </p>
              <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                <h2
                  id="health-score-heading"
                  className={`font-display text-2xl font-bold tracking-tight ${bandStyle.text}`}
                >
                  {bandStyle.friendlyLabel}
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  ({health.band})
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {bandStyle.plainMeaning}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                <span className={health.band === 'Critical' ? 'font-semibold text-rose-700 dark:text-rose-400' : ''}>
                  0–29 Critical
                </span>
                <span aria-hidden="true">·</span>
                <span className={health.band === 'Fragile' ? 'font-semibold text-orange-700 dark:text-orange-400' : ''}>
                  30–54 Fragile
                </span>
                <span aria-hidden="true">·</span>
                <span className={health.band === 'Stable' ? 'font-semibold text-amber-700 dark:text-amber-400' : ''}>
                  55–79 Stable
                </span>
                <span aria-hidden="true">·</span>
                <span className={health.band === 'Strong' ? 'font-semibold text-emerald-700 dark:text-emerald-400' : ''}>
                  80–100 Strong
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown list with layman questions + exact ₹ targets & gaps */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {health.breakdown.map((item) => {
              const pct = item.maxPoints > 0 ? (item.points / item.maxPoints) * 100 : 0;
              const friendlyQ = FRIENDLY_SCORE_QUESTIONS[item.label] ?? item.label;
              return (
                <div
                  key={item.label}
                  className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/80 space-y-2"
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {friendlyQ}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {item.points}/{item.maxPoints} pts
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          pct >= 75 ? '#059669' : pct >= 45 ? '#d97706' : pct > 0 ? '#ea580c' : '#dc2626',
                      }}
                    />
                  </div>

                  <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="text-slate-700 dark:text-slate-200 font-semibold">
                      Now: {item.currentAmountLabel}{' '}
                      <span className="font-sans font-normal text-slate-500 dark:text-slate-400">
                        ({item.metric})
                      </span>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      Goal: {item.targetAmountLabel}
                    </span>
                  </div>

                  <p
                    className={`text-xs font-semibold leading-snug ${
                      item.isMet
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    {item.actionText}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Card 2: Time to Bankruptcy / Emergency Runway with 6-Month Visual Blocks */}
        <section
          aria-labelledby="runway-heading"
          className={`rounded-2xl border p-5 sm:p-6 ${
            isDeficit
              ? 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/70'
              : isZero
                ? 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200 dark:border-amber-900/70'
                : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/70'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  isDeficit
                    ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300'
                    : isZero
                      ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {isDeficit ? (
                  <TrendingDown className="w-5 h-5" aria-hidden="true" />
                ) : isZero ? (
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Safety Cushion
                </p>
                <h2
                  id="runway-heading"
                  className={`font-display text-xl font-bold mt-0.5 ${
                    isDeficit
                      ? 'text-rose-900 dark:text-rose-200'
                      : isZero
                        ? 'text-amber-900 dark:text-amber-200'
                        : 'text-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  {isDeficit
                    ? 'Time to Bankruptcy'
                    : isZero
                      ? 'Living Paycheck to Paycheck'
                      : 'Emergency Runway'}
                </h2>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {isDeficit
                    ? `You spend ${formatINR(Math.abs(health.cashflow))}/mo more than you earn. At this pace, your savings hit ₹0 in ${bankruptcyMonths.toFixed(1)} months.`
                    : isZero
                      ? `You spend every rupee you earn (₹0 saved monthly). If income stops, savings cover ${runwayMonths.toFixed(1)} months of essential bills.`
                      : `If your salary stopped tomorrow, your ${formatCompactINR(profile.liquidSavings)} savings would pay for essential bills (${formatINR(health.totalNeeds)}/mo) for ${runwayMonths.toFixed(1)} months.`}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div
                className={`font-display text-3xl font-bold tabular-nums leading-none ${
                  isDeficit
                    ? 'text-rose-700 dark:text-rose-300'
                    : isZero
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {isDeficit ? bankruptcyMonths.toFixed(1) : runwayMonths.toFixed(1)}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-1">
                months
              </div>
            </div>
          </div>

          <RunwayBlocks
            months={isDeficit ? bankruptcyMonths : runwayMonths}
            isDeficit={isDeficit}
            isZero={isZero}
          />
        </section>

        {/* Card 3: Where Every ₹100 Goes (Donut + 50/30/20 Visual Story) */}
        <section
          aria-labelledby="allocation-heading"
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Simple Money Picture
              </p>
              <h2
                id="allocation-heading"
                className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 mt-0.5"
              >
                Where Every ₹100 Goes
              </h2>
            </div>
            <Wallet className="w-5 h-5 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
          </div>

          <SalarySplitGraphic profile={profile} />

          {/* Exact gap readout kept clear and scannable */}
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {allocations.map((row) => (
              <div
                key={row.label}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80"
              >
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {row.label} <span className="font-mono">({row.targetPct}% goal)</span>
                </div>
                <div className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {formatINR(row.currentAmount)}/mo
                </div>
                <div
                  className={`text-xs font-semibold tabular-nums mt-0.5 ${
                    row.isHealthy
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {row.statusText}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Want to see if you can comfortably afford a car, phone, house, or other loan?
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => exportDashboardPdf(profile)}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-4 h-4" aria-hidden="true" />
                <span>Export PDF Report</span>
              </button>
              <button
                type="button"
                onClick={onGoToChecks}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Check a Loan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
        </>
        )}
      </div>
    </div>
  );
};
