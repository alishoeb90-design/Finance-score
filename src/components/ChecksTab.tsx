import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Car,
  CheckCircle2,
  Clock,
  FileDown,
  Home,
  Lightbulb,
  ReceiptIndianRupee,
  Smartphone,
  XCircle,
} from 'lucide-react';
import {
  CarInputs,
  FinancialProfile,
  HouseInputs,
  OtherInputs,
  PhoneInputs,
  PurchaseCategory,
  SavedCheck,
  Verdict,
} from '../types';
import {
  DEFAULT_CAR_INPUTS,
  DEFAULT_HOUSE_INPUTS,
  DEFAULT_OTHER_INPUTS,
  DEFAULT_PHONE_INPUTS,
  evaluateCar,
  evaluateHouse,
  evaluateOther,
  evaluatePhone,
  formatCompactINR,
  formatINR,
  getHealthBand,
} from '../utils/finance';
import { M3Slider } from './M3Slider';
import { AffordabilityMeter, BudgetImpactBar, ScoreShiftBars } from './ChecksGraphics';
import { ScoreRing } from './ScoreRing';
import { exportLoanPdf } from '../utils/pdfExport';

interface ChecksTabProps {
  profile: FinancialProfile;
  onSaveCheck: (check: SavedCheck) => void;
}

const CATEGORIES: {
  id: PurchaseCategory;
  label: string;
  shortLabel: string;
  scoreTitle: string;
  ruleName: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'car',
    label: 'Car',
    shortLabel: 'Car',
    scoreTitle: 'Car Decision Score',
    ruleName: '20/4/10 Rule',
    icon: Car,
  },
  {
    id: 'phone',
    label: 'Phone',
    shortLabel: 'Phone',
    scoreTitle: 'Phone Decision Score',
    ruleName: '2-Week to 1-Mo Rule',
    icon: Smartphone,
  },
  {
    id: 'house',
    label: 'House',
    shortLabel: 'House',
    scoreTitle: 'House Decision Score',
    ruleName: '3x–4x Income Rule',
    icon: Home,
  },
  {
    id: 'other',
    label: 'Other expenses',
    shortLabel: 'Other',
    scoreTitle: 'Other Loan Score',
    ruleName: 'Salary Impact Check',
    icon: ReceiptIndianRupee,
  },
];

const CAR_TENURES = [2, 3, 4, 5, 6, 7];
const HOUSE_TENURES = [10, 15, 20, 25, 30];
const PHONE_TENURES = [3, 6, 9, 12, 18, 24];
const OTHER_TENURES = [
  { months: 6, label: '6 mo' },
  { months: 12, label: '1 yr' },
  { months: 24, label: '2 yrs' },
  { months: 36, label: '3 yrs' },
  { months: 48, label: '4 yrs' },
  { months: 60, label: '5 yrs' },
];

function getVerdictTheme(verdict: Verdict) {
  if (verdict === 'YES') {
    return {
      container:
        'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/80',
      badge: 'text-emerald-800 dark:text-emerald-200',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      Icon: CheckCircle2,
    };
  }
  if (verdict === 'NO') {
    return {
      container:
        'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80',
      badge: 'text-rose-800 dark:text-rose-200',
      iconColor: 'text-rose-600 dark:text-rose-400',
      Icon: XCircle,
    };
  }
  return {
    container:
      'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/80',
    badge: 'text-amber-900 dark:text-amber-200',
    iconColor: 'text-amber-600 dark:text-amber-400',
    Icon: Clock,
  };
}

interface RupeeInputBoxProps {
  id: string;
  label: string;
  value: number;
  helper?: string;
  onChange: (next: number) => void;
}

const RupeeInputBox: React.FC<RupeeInputBoxProps> = ({ id, label, value, helper, onChange }) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          {label}
        </label>
        {value > 0 && (
          <span className="text-xs font-mono text-indigo-700 dark:text-indigo-300 font-semibold tabular-nums whitespace-nowrap shrink-0">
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
          id={id}
          type="text"
          inputMode="numeric"
          value={value === 0 ? '' : value.toLocaleString('en-IN')}
          placeholder="Enter amount"
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^\d]/g, '');
            const num = cleaned === '' ? 0 : Math.min(1000000000, parseInt(cleaned, 10));
            onChange(num);
          }}
          className="w-full h-11 pl-8 pr-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700/80 text-base font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums placeholder:text-slate-400 placeholder:font-sans placeholder:text-sm placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
        />
      </div>
      {helper && <p className="text-xs text-slate-500 dark:text-slate-400">{helper}</p>}
    </div>
  );
};

export const ChecksTab: React.FC<ChecksTabProps> = ({ profile, onSaveCheck }) => {
  const [category, setCategory] = useState<PurchaseCategory>('car');
  const [car, setCar] = useState<CarInputs>(DEFAULT_CAR_INPUTS);
  const [phone, setPhone] = useState<PhoneInputs>(DEFAULT_PHONE_INPUTS);
  const [house, setHouse] = useState<HouseInputs>(DEFAULT_HOUSE_INPUTS);
  const [other, setOther] = useState<OtherInputs>(DEFAULT_OTHER_INPUTS);

  const evaluation = useMemo(() => {
    if (category === 'car') return evaluateCar(profile, car);
    if (category === 'phone') return evaluatePhone(profile, phone);
    if (category === 'house') return evaluateHouse(profile, house);
    return evaluateOther(profile, other);
  }, [category, profile, car, phone, house, other]);

  const verdictTheme = getVerdictTheme(evaluation.verdict);
  const VerdictIcon = verdictTheme.Icon;
  const activeCatMeta = CATEGORIES.find((c) => c.id === category)!;

  const activeLabel =
    category === 'car'
      ? car.label
      : category === 'phone'
        ? phone.label
        : category === 'house'
          ? house.label
          : other.label;

  const setActiveLabel = (next: string) => {
    if (category === 'car') setCar((p) => ({ ...p, label: next }));
    else if (category === 'phone') setPhone((p) => ({ ...p, label: next }));
    else if (category === 'house') setHouse((p) => ({ ...p, label: next }));
    else setOther((p) => ({ ...p, label: next }));
  };

  const defaultLabelPlaceholder =
    category === 'car'
      ? 'e.g., Tata Nexon, Honda City'
      : category === 'phone'
        ? 'e.g., iPhone 16, Galaxy S25'
        : category === 'house'
          ? 'e.g., 2BHK Flat, Whitefield'
          : 'e.g., Wedding, Medical, Vacation, Laptop';

  const applySafeSuggestion = () => {
    const safePrice = Math.max(0, evaluation.safeMaxPrice);
    if (category === 'car') {
      setCar((p) => ({
        ...p,
        price: Math.max(100000, safePrice),
        downPaymentPct: Math.max(20, p.downPaymentPct),
        tenureYears: Math.min(4, p.tenureYears),
      }));
    } else if (category === 'phone') {
      setPhone((p) => ({
        ...p,
        price: Math.max(5000, safePrice),
        payingCash: true,
      }));
    } else if (category === 'house') {
      setHouse((p) => ({
        ...p,
        price: Math.max(500000, safePrice),
        downPaymentPct: Math.max(20, p.downPaymentPct),
      }));
    } else {
      setOther((p) => ({
        ...p,
        price: Math.max(0, safePrice),
      }));
    }
  };

  const handleSave = () => {
    const trimmed = activeLabel.trim();
    const fallbackLabel =
      category === 'car'
        ? `Car (${formatCompactINR(evaluation.price)})`
        : category === 'phone'
          ? `Phone (${formatCompactINR(evaluation.price)})`
          : category === 'house'
            ? `House (${formatCompactINR(evaluation.price)})`
            : `Other Loan (${formatCompactINR(evaluation.price)})`;

    const check: SavedCheck = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      category,
      label: trimmed || fallbackLabel,
      price: evaluation.price,
      downPayment: evaluation.downPayment,
      tenureLabel: evaluation.tenureLabel,
      interestRate: evaluation.interestRate,
      monthlyEmi: evaluation.monthlyEmi,
      totalMonthlyOutgo: evaluation.totalMonthlyOutgo,
      verdict: evaluation.verdict,
      decisionScore: evaluation.decisionScore,
      scoreBefore: evaluation.scoreBefore,
      scoreAfter: evaluation.scoreAfter,
      freedomDelayYears: evaluation.freedomDelayYears,
      safeMaxPrice: evaluation.safeMaxPrice,
    };

    onSaveCheck(check);
  };

  const scoreDeltaLabel =
    evaluation.scoreDelta === 0
      ? '0'
      : evaluation.scoreDelta > 0
        ? `+${evaluation.scoreDelta}`
        : `${evaluation.scoreDelta}`;

  const needsSafeSuggestion =
    evaluation.verdict !== 'YES' ||
    evaluation.decisionScore < 75 ||
    evaluation.price > evaluation.safeMaxPrice;

  const carDownPaymentAmt = Math.round(car.price * (car.downPaymentPct / 100));
  const houseDownPaymentAmt = Math.round(house.price * (house.downPaymentPct / 100));

  return (
    <div className="space-y-6">
      {/* 4-Tab Segmented Switcher: Car | Phone | House | Other expenses */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div
          role="tablist"
          aria-label="Loan category"
          className="grid grid-cols-4 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 w-full sm:w-auto sm:min-w-[460px]"
        >
          {CATEGORIES.map((item) => {
            const Icon = item.icon;
            const isActive = category === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setCategory(item.id)}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
          Using <span className="text-slate-800 dark:text-slate-200 font-semibold">{activeCatMeta.ruleName}</span>
        </p>
      </div>

      {/* Main Split: Left = Step-by-step Loan Inputs, Right = Live Decision Score & Safe Amount */}
      <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
        {/* Step-by-Step Guided Loan Inputs */}
        <section
          aria-labelledby="loan-inputs-heading"
          className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2
              id="loan-inputs-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              Enter {activeCatMeta.label} details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Type exact ₹ amounts or move the sliders to see your score update live.
            </p>
          </div>

          {/* CAR INPUTS */}
          {category === 'car' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <RupeeInputBox
                  id="car-price-input"
                  label="1. Car on-road price"
                  value={car.price}
                  onChange={(val) => setCar((p) => ({ ...p, price: val }))}
                />
                <M3Slider
                  id="car-price"
                  label=""
                  valueLabel=""
                  value={Math.min(4000000, Math.max(300000, car.price))}
                  min={300000}
                  max={4000000}
                  step={50000}
                  minLabel="₹3 L"
                  maxLabel="₹40 L"
                  helper={`Fuel & upkeep ≈ ${formatINR(evaluation.monthlyRunningCost)}/mo`}
                  onChange={(v) => setCar((p) => ({ ...p, price: v }))}
                />
              </div>

              <div className="space-y-2">
                <RupeeInputBox
                  id="car-dp-input"
                  label="2. Down payment amount"
                  value={carDownPaymentAmt}
                  helper={`${car.downPaymentPct}% of car price · Recommended at least 20%`}
                  onChange={(val) => {
                    const pct =
                      car.price > 0 ? Math.min(95, Math.max(0, Math.round((val / car.price) * 100))) : 0;
                    setCar((p) => ({ ...p, downPaymentPct: pct }));
                  }}
                />
                <M3Slider
                  id="car-dp"
                  label=""
                  valueLabel=""
                  value={Math.min(80, car.downPaymentPct)}
                  min={0}
                  max={80}
                  step={1}
                  minLabel="0%"
                  maxLabel="80%"
                  onChange={(v) => setCar((p) => ({ ...p, downPaymentPct: v }))}
                />
              </div>

              {/* 3. Calculated Loan Amount */}
              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-indigo-800 dark:text-indigo-200">
                    3. Loan amount needed
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Car price minus down payment
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                  {formatCompactINR(evaluation.loanAmount)}
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  4. Loan for how many years?
                </span>
                <div className="flex flex-wrap gap-2">
                  {CAR_TENURES.map((yr) => {
                    const active = car.tenureYears === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setCar((p) => ({ ...p, tenureYears: yr }))}
                        className={`min-h-[42px] px-3.5 rounded-xl text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {yr} yrs
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Recommended: 4 years or less so interest stays low.
                </p>
              </div>

              <M3Slider
                id="car-rate"
                label="Interest rate (per year)"
                valueLabel={`${car.interestRate.toFixed(1)}%`}
                value={car.interestRate}
                min={7}
                max={14}
                step={0.1}
                minLabel="7%"
                maxLabel="14%"
                onChange={(v) => setCar((p) => ({ ...p, interestRate: v }))}
              />
            </div>
          )}

          {/* PHONE INPUTS */}
          {category === 'phone' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <RupeeInputBox
                  id="phone-price-input"
                  label="1. Phone price"
                  value={phone.price}
                  helper={
                    profile.salary > 0
                      ? `${((phone.price / profile.salary) * 100).toFixed(0)}% of your monthly salary`
                      : undefined
                  }
                  onChange={(val) => setPhone((p) => ({ ...p, price: val }))}
                />
                <M3Slider
                  id="phone-price"
                  label=""
                  valueLabel=""
                  value={Math.min(200000, Math.max(10000, phone.price))}
                  min={10000}
                  max={200000}
                  step={5000}
                  minLabel="₹10k"
                  maxLabel="₹2 L"
                  onChange={(v) => setPhone((p) => ({ ...p, price: v }))}
                />
              </div>

              {/* 2. Paying full cash or loan */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <div>
                  <label
                    htmlFor="paying-cash-toggle"
                    className="text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
                  >
                    2. Paying full cash?
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Recommended to avoid small monthly EMIs piling up.
                  </p>
                </div>
                <button
                  id="paying-cash-toggle"
                  type="button"
                  role="switch"
                  aria-checked={phone.payingCash}
                  onClick={() => setPhone((p) => ({ ...p, payingCash: !p.payingCash }))}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                    phone.payingCash
                      ? 'bg-indigo-600 dark:bg-indigo-500'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      phone.payingCash ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {!phone.payingCash && (
                <>
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-indigo-800 dark:text-indigo-200">
                        3. Loan amount
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Full phone price financed on EMI
                      </p>
                    </div>
                    <span className="font-mono text-lg font-bold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                      {formatINR(evaluation.loanAmount)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                      4. EMI duration (months)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {PHONE_TENURES.map((mo) => {
                        const active = phone.tenureMonths === mo;
                        return (
                          <button
                            key={mo}
                            type="button"
                            onClick={() => setPhone((p) => ({ ...p, tenureMonths: mo }))}
                            className={`min-h-[42px] px-3.5 rounded-xl text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-slate-950'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {mo} mo
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <M3Slider
                    id="phone-rate"
                    label="Interest rate (0% = No-Cost EMI)"
                    valueLabel={`${phone.interestRate.toFixed(1)}%`}
                    value={phone.interestRate}
                    min={0}
                    max={18}
                    step={0.5}
                    minLabel="0%"
                    maxLabel="18%"
                    onChange={(v) => setPhone((p) => ({ ...p, interestRate: v }))}
                  />
                </>
              )}
            </div>
          )}

          {/* HOUSE INPUTS */}
          {category === 'house' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <RupeeInputBox
                  id="house-price-input"
                  label="1. House / property price"
                  value={house.price}
                  helper={
                    profile.salary > 0
                      ? `${(house.price / (profile.salary * 12)).toFixed(1)}× your yearly take-home income`
                      : undefined
                  }
                  onChange={(val) => setHouse((p) => ({ ...p, price: val }))}
                />
                <M3Slider
                  id="house-price"
                  label=""
                  valueLabel=""
                  value={Math.min(25000000, Math.max(1000000, house.price))}
                  min={1000000}
                  max={25000000}
                  step={500000}
                  minLabel="₹10 L"
                  maxLabel="₹2.5 Cr"
                  onChange={(v) => setHouse((p) => ({ ...p, price: v }))}
                />
              </div>

              <div className="space-y-2">
                <RupeeInputBox
                  id="house-dp-input"
                  label="2. Down payment amount"
                  value={houseDownPaymentAmt}
                  helper={`${house.downPaymentPct}% of property price · Recommended at least 20%`}
                  onChange={(val) => {
                    const pct =
                      house.price > 0
                        ? Math.min(90, Math.max(0, Math.round((val / house.price) * 100)))
                        : 0;
                    setHouse((p) => ({ ...p, downPaymentPct: pct }));
                  }}
                />
                <M3Slider
                  id="house-dp"
                  label=""
                  valueLabel=""
                  value={Math.min(50, Math.max(10, house.downPaymentPct))}
                  min={10}
                  max={50}
                  step={1}
                  minLabel="10%"
                  maxLabel="50%"
                  onChange={(v) => setHouse((p) => ({ ...p, downPaymentPct: v }))}
                />
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-indigo-800 dark:text-indigo-200">
                    3. Home loan amount needed
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Property price minus down payment
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                  {formatCompactINR(evaluation.loanAmount)}
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  4. Loan for how many years?
                </span>
                <div className="flex flex-wrap gap-2">
                  {HOUSE_TENURES.map((yr) => {
                    const active = house.tenureYears === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setHouse((p) => ({ ...p, tenureYears: yr }))}
                        className={`min-h-[42px] px-3.5 rounded-xl text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {yr} yrs
                      </button>
                    );
                  })}
                </div>
              </div>

              <M3Slider
                id="house-rate"
                label="Home loan interest rate (per year)"
                valueLabel={`${house.interestRate.toFixed(1)}%`}
                value={house.interestRate}
                min={7}
                max={12}
                step={0.1}
                minLabel="7%"
                maxLabel="12%"
                onChange={(v) => setHouse((p) => ({ ...p, interestRate: v }))}
              />
            </div>
          )}

          {/* OTHER EXPENSES LOAN INPUTS */}
          {category === 'other' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <RupeeInputBox
                  id="other-price-input"
                  label="1. Total expense / loan amount"
                  value={other.price}
                  helper="Personal loan, wedding, medical, travel, or education cost"
                  onChange={(val) => setOther((p) => ({ ...p, price: val }))}
                />
                <M3Slider
                  id="other-price"
                  label=""
                  valueLabel=""
                  value={Math.min(2500000, Math.max(10000, other.price))}
                  min={10000}
                  max={2500000}
                  step={10000}
                  minLabel="₹10k"
                  maxLabel="₹25 L"
                  onChange={(v) => setOther((p) => ({ ...p, price: v }))}
                />
              </div>

              <RupeeInputBox
                id="other-dp-input"
                label="2. Amount paid upfront (optional)"
                value={other.downPaymentAmount}
                helper="Leave ₹0 if borrowing the full amount"
                onChange={(val) =>
                  setOther((p) => ({ ...p, downPaymentAmount: Math.min(p.price, val) }))
                }
              />

              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-indigo-800 dark:text-indigo-200">
                    3. Final loan amount
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Total cost minus upfront payment
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                  {formatCompactINR(evaluation.loanAmount)}
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  4. Loan for how long?
                </span>
                <div className="flex flex-wrap gap-2">
                  {OTHER_TENURES.map((opt) => {
                    const active = other.tenureMonths === opt.months;
                    return (
                      <button
                        key={opt.months}
                        type="button"
                        onClick={() => setOther((p) => ({ ...p, tenureMonths: opt.months }))}
                        className={`min-h-[42px] px-3.5 rounded-xl text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <M3Slider
                id="other-rate"
                label="Interest rate (per year)"
                valueLabel={`${other.interestRate.toFixed(1)}%`}
                value={other.interestRate}
                min={0}
                max={24}
                step={0.5}
                minLabel="0%"
                maxLabel="24%"
                onChange={(v) => setOther((p) => ({ ...p, interestRate: v }))}
              />
            </div>
          )}

          {/* Optional label */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <label
              htmlFor="purchase-label"
              className="text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Give it a name <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="purchase-label"
              type="text"
              value={activeLabel}
              onChange={(e) => setActiveLabel(e.target.value)}
              placeholder={defaultLabelPlaceholder}
              maxLength={48}
              className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700/80 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            />
          </div>
        </section>

        {/* Right Column: Live Decision Score, Safe Suggestion, Visual Impact & Checklist */}
        <div className="lg:col-span-7 space-y-5">
          {evaluation.price <= 0 ? (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 px-6 py-14 text-center">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                <activeCatMeta.icon className="w-7 h-7" aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 mt-5">
                Enter your {category === 'other' ? 'loan' : category} amount to check
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
                {profile.salary > 0
                  ? 'Type the total amount and down payment on the left to see your live Decision Score, salary impact bars, and safety checklist.'
                  : 'Enter your monthly salary on the Dashboard first for accurate affordability limits, then enter the amount on the left.'}
              </p>

              {profile.salary > 0 && evaluation.safeMaxPrice > 0 && (
                <div className="mt-6 max-w-sm mx-auto p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 text-center space-y-1.5">
                  <p className="text-xs font-medium text-indigo-800 dark:text-indigo-200">
                    Quick safe limit for your {formatCompactINR(profile.salary)} salary
                  </p>
                  <p className="font-mono text-2xl font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                    Up to {formatCompactINR(evaluation.safeMaxPrice)}
                  </p>
                  {category !== 'phone' && evaluation.safeRecommendedEmi > 0 && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      Safe EMI around {formatINR(evaluation.safeRecommendedEmi)}/mo
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={applySafeSuggestion}
                    className="mt-2 inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Preview Safe Amount
                  </button>
                </div>
              )}
            </section>
          ) : (
          <>
          {/* Decision Score Banner with Speedometer Gauge */}
          <section
            aria-live="polite"
            className={`rounded-2xl border p-5 sm:p-6 transition-colors duration-200 ${verdictTheme.container}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="flex justify-center sm:justify-start">
                <ScoreRing
                  score={evaluation.decisionScore}
                  band={getHealthBand(evaluation.decisionScore)}
                  size={176}
                />
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {activeCatMeta.scoreTitle}
                </p>
                <div className="flex items-center gap-2">
                  <VerdictIcon className={`w-6 h-6 shrink-0 ${verdictTheme.iconColor}`} aria-hidden="true" />
                  <h2 className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${verdictTheme.badge}`}>
                    {evaluation.verdictTitle}
                  </h2>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {evaluation.verdictSummary}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  <span>
                    Monthly {category === 'car' ? 'cost' : 'EMI'}:{' '}
                    <strong>{formatINR(evaluation.totalMonthlyOutgo)}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Savings after DP: <strong>{formatCompactINR(evaluation.liquidSavingsAfter)}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* CAUTION BANNER when savings drop to ZERO or NEGATIVE */}
            {evaluation.cashflowAfter <= 0 && (
              <div
                role="alert"
                className="mt-5 p-4 rounded-xl bg-rose-600 text-white dark:bg-rose-700 space-y-1.5"
              >
                <div className="flex items-center gap-2 font-display text-base font-bold">
                  <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {category === 'car'
                      ? 'CAUTION: You cannot buy this car!'
                      : category === 'house'
                        ? 'CAUTION: You cannot buy this house!'
                        : category === 'phone'
                          ? 'CAUTION: You cannot afford this phone!'
                          : 'CAUTION: You cannot afford this loan!'}
                  </span>
                </div>
                <p className="text-sm text-rose-50 leading-relaxed tabular-nums">
                  {evaluation.cashflowAfter < 0 ? (
                    <>
                      This {category === 'other' ? 'loan' : category} pushes your monthly savings into{' '}
                      <strong className="font-mono">
                        negative ({formatINR(evaluation.cashflowAfter)}/mo)
                      </strong>
                      . Your savings will drop by{' '}
                      <strong className="font-mono">
                        {formatINR(Math.abs(evaluation.cashflowAfter))}
                      </strong>{' '}
                      every single month
                      {evaluation.liquidSavingsAfter > 0 && (
                        <>
                          {' '}
                          and hit ₹0 in{' '}
                          <strong className="font-mono">
                            {(evaluation.liquidSavingsAfter / Math.abs(evaluation.cashflowAfter)).toFixed(1)} months
                          </strong>
                        </>
                      )}
                      . See the red bar chart below for the exact impact.
                    </>
                  ) : (
                    <>
                      This {category === 'other' ? 'loan' : category} wipes out your monthly savings down to{' '}
                      <strong className="font-mono">₹0/mo</strong>. You would have nothing left to save or handle any surprise bill.
                    </>
                  )}
                </p>
              </div>
            )}

            {/* Direct Salary-Linked EMI & Safe EMI Suggestion Box */}
            {(() => {
              const salary = Math.max(0, profile.salary);
              const emiPctOfSalary = salary > 0 ? (evaluation.monthlyEmi / salary) * 100 : 0;
              const totalLoadPctOfSalary = salary > 0 ? (evaluation.totalMonthlyOutgo / salary) * 100 : 0;
              const ruleSafeEmi =
                category === 'car'
                  ? salary * 0.08
                  : category === 'house'
                    ? salary * 0.3
                    : category === 'other'
                      ? salary * 0.1
                      : 0;
              const currentCashflow =
                salary -
                (profile.fixedNeeds +
                  profile.existingEmis +
                  profile.wants +
                  profile.customExpenses.reduce((sum, item) => sum + Math.max(0, item.amount), 0));
              const safeEmiCap = Math.max(0, Math.min(ruleSafeEmi, currentCashflow > 0 ? currentCashflow : 0));
              const extraAboveSafe = Math.max(0, evaluation.monthlyEmi - ruleSafeEmi);

              return (
                <div className="mt-4 p-4 rounded-xl bg-white/80 dark:bg-slate-900/75 border border-slate-900/10 dark:border-white/10 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      EMI Per Month &amp; Extra Load on Salary
                    </span>
                    <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                      {formatINR(evaluation.monthlyEmi)}/mo
                      {salary > 0 && (
                        <span className="ml-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                          ({emiPctOfSalary.toFixed(1)}% of {formatCompactINR(salary)})
                        </span>
                      )}
                    </span>
                  </div>

                  {category === 'car' && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      Including fuel &amp; upkeep ({formatINR(evaluation.monthlyRunningCost)}/mo), your total extra load is{' '}
                      <strong className="font-mono text-slate-900 dark:text-slate-100">
                        +{formatINR(evaluation.totalMonthlyOutgo)}/mo ({totalLoadPctOfSalary.toFixed(1)}% of salary)
                      </strong>
                      .
                    </p>
                  )}

                  {salary > 0 && category !== 'phone' && (
                    <p
                      className={`text-xs font-semibold leading-snug tabular-nums ${
                        extraAboveSafe > 0 || evaluation.cashflowAfter <= 0
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      Safe {category === 'other' ? 'loan' : category} EMI for your {formatCompactINR(salary)} salary is up to{' '}
                      <span className="font-mono">{formatINR(ruleSafeEmi)}/mo</span>
                      {currentCashflow <= 0
                        ? ' — however, your current monthly cashflow is ₹0 or negative, so ₹0 extra EMI is safe right now.'
                        : safeEmiCap < ruleSafeEmi
                          ? ` (limited to ${formatINR(safeEmiCap)}/mo by your current leftover cashflow).`
                          : '.'}{' '}
                      {extraAboveSafe > 0 && (
                        <span>
                          This adds{' '}
                          <span className="font-mono">{formatINR(extraAboveSafe)}/mo</span> extra burden above the safe limit.
                        </span>
                      )}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Safe Amount Suggestion Card — prominent whenever score is bad/stretching */}
            {needsSafeSuggestion && (
              <div className="mt-5 p-4 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-900/10 dark:border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <Lightbulb className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      Suggested Safe Amount You Can Afford
                    </p>
                    <p className="text-sm text-slate-800 dark:text-slate-200 mt-0.5 leading-snug">
                      Based on your salary, aim for around{' '}
                      <span className="font-mono font-bold text-slate-950 dark:text-white">
                        {formatCompactINR(evaluation.safeMaxPrice)}
                      </span>{' '}
                      ({formatINR(evaluation.safeMaxPrice)})
                      {category !== 'phone' && evaluation.safeRecommendedEmi > 0 && (
                        <>
                          {' '}
                          with ~
                          <span className="font-mono font-semibold">
                            {formatINR(evaluation.safeRecommendedEmi)}/mo
                          </span>{' '}
                          EMI
                        </>
                      )}
                      {category === 'phone' && ' paid in cash'}.
                    </p>
                  </div>
                </div>

                {evaluation.safeMaxPrice > 0 && (
                  <button
                    type="button"
                    onClick={applySafeSuggestion}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Try Safe Amount
                  </button>
                )}
              </div>
            )}

            {/* Price Safety Scale */}
            <div className="mt-5 pt-5 border-t border-slate-900/10 dark:border-white/10">
              <AffordabilityMeter
                price={evaluation.price}
                safeMaxPrice={evaluation.safeMaxPrice}
                verdict={evaluation.verdict}
              />
            </div>

            {/* Key Impact Numbers */}
            <div className="mt-5 pt-5 border-t border-slate-900/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Your Health Score
                  </p>
                  <span
                    className={`text-xs font-bold font-mono tabular-nums ${
                      evaluation.scoreDelta < 0
                        ? 'text-rose-700 dark:text-rose-400'
                        : evaluation.scoreDelta > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {scoreDeltaLabel} pts
                  </span>
                </div>
                <ScoreShiftBars before={evaluation.scoreBefore} after={evaluation.scoreAfter} />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Cash Left Monthly
                </p>
                <p
                  className={`font-mono text-xl font-bold tabular-nums mt-1 ${
                    evaluation.cashflowAfter >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {formatINR(evaluation.cashflowAfter)}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  After all bills &amp; this loan
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Freedom Delay
                </p>
                <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-1">
                  +{evaluation.freedomDelayYears.toFixed(1)} yrs
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Extra work years vs. investing
                </p>
              </div>
            </div>
          </section>

          {/* Monthly Paycheck Impact Bar */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <BudgetImpactBar profile={profile} evaluation={evaluation} />
          </section>

          {/* Visual Safety Checklist */}
          <section
            aria-labelledby="rule-details-heading"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6"
          >
            <div className="mb-4 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3
                  id="rule-details-heading"
                  className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
                >
                  Safety Checklist
                </h3>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  {evaluation.rules.filter((r) => r.passed).length} of {evaluation.rules.length} passed
                </span>
              </div>

              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${evaluation.rules.length}, minmax(0, 1fr))` }}
              >
                {evaluation.rules.map((r) => (
                  <div
                    key={r.id}
                    className={`h-2 rounded-full transition-colors ${
                      r.passed
                        ? 'bg-emerald-500'
                        : r.criticalFailure
                          ? 'bg-rose-500'
                          : 'bg-amber-400'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {evaluation.rules.map((rule) => (
                <li key={rule.id} className="py-3 first:pt-1 last:pb-1 flex items-start gap-3">
                  {rule.passed ? (
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        rule.criticalFailure
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {rule.label}
                      </span>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          rule.passed
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : rule.criticalFailure
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {rule.passed ? 'Pass' : rule.criticalFailure ? 'Fail' : 'Stretch'}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        {rule.actual}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Goal {rule.target}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleSave}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                <span>Save to Compare List</span>
              </button>
              <button
                type="button"
                onClick={() => exportLoanPdf(profile, evaluation, activeLabel)}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
              >
                <FileDown className="w-4 h-4" aria-hidden="true" />
                <span>Export PDF Report</span>
              </button>
            </div>
          </section>
          </>
          )}
        </div>
      </div>
    </div>
  );
};
