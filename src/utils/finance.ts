import {
  AllocationItem,
  CarInputs,
  DecisionEvaluation,
  FinancialProfile,
  HealthBand,
  HealthScoreResult,
  HouseInputs,
  OtherInputs,
  PhoneInputs,
  RuleCheckItem,
  Verdict,
} from '../types';

export const DEFAULT_PROFILE: FinancialProfile = {
  salary: 0,
  fixedNeeds: 0,
  existingEmis: 0,
  wants: 0,
  liquidSavings: 0,
  customExpenses: [],
};

export function sumCustomExpenses(profile: FinancialProfile): {
  customNeeds: number;
  customWants: number;
  totalCustom: number;
} {
  const list = Array.isArray(profile.customExpenses) ? profile.customExpenses : [];
  let customNeeds = 0;
  let customWants = 0;
  for (const item of list) {
    const amt = Math.max(0, Number(item.amount) || 0);
    if (item.type === 'need') customNeeds += amt;
    else customWants += amt;
  }
  return { customNeeds, customWants, totalCustom: customNeeds + customWants };
}

export const DEFAULT_CAR_INPUTS: CarInputs = {
  price: 0,
  downPaymentPct: 0,
  interestRate: 9.2,
  tenureYears: 4,
  label: '',
};

export const DEFAULT_HOUSE_INPUTS: HouseInputs = {
  price: 0,
  downPaymentPct: 0,
  interestRate: 8.5,
  tenureYears: 20,
  label: '',
};

export const DEFAULT_PHONE_INPUTS: PhoneInputs = {
  price: 0,
  payingCash: true,
  tenureMonths: 6,
  interestRate: 0,
  label: '',
};

export const DEFAULT_OTHER_INPUTS: OtherInputs = {
  price: 0,
  downPaymentAmount: 0,
  interestRate: 11.5,
  tenureMonths: 36,
  label: '',
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe < 0 ? '-' : '';
  return `${sign}₹${inrFormatter.format(Math.abs(safe))}`;
}

export function formatCompactINR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  if (abs >= 10000000) {
    const cr = abs / 10000000;
    return `${sign}₹${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (abs >= 100000) {
    const lk = abs / 100000;
    return `${sign}₹${lk >= 10 ? lk.toFixed(1) : lk.toFixed(2).replace(/\.?0+$/, '')} L`;
  }
  return formatINR(safe);
}

export function calculateEMI(principal: number, annualRatePercent: number, tenureMonths: number): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePercent / 12 / 100;
  if (r === 0) return principal / tenureMonths;
  const factor = Math.pow(1 + r, tenureMonths);
  return (principal * r * factor) / (factor - 1);
}

export function principalFromEMI(monthlyEMI: number, annualRatePercent: number, tenureMonths: number): number {
  if (monthlyEMI <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePercent / 12 / 100;
  if (r === 0) return monthlyEMI * tenureMonths;
  const factor = Math.pow(1 + r, tenureMonths);
  return (monthlyEMI * (factor - 1)) / (r * factor);
}

export function getHealthBand(score: number): HealthBand {
  if (score >= 80) return 'Strong';
  if (score >= 55) return 'Stable';
  if (score >= 30) return 'Fragile';
  return 'Critical';
}

export function computeHealthScore(
  profile: FinancialProfile,
  extraRunningNeed = 0
): HealthScoreResult {
  const salary = Math.max(0, profile.salary);
  const { customNeeds, customWants } = sumCustomExpenses(profile);
  const fixedNeeds = Math.max(0, profile.fixedNeeds) + customNeeds;
  const totalEmis = Math.max(0, profile.existingEmis);
  const wants = Math.max(0, profile.wants) + customWants;
  const liquidSavings = Math.max(0, profile.liquidSavings);

  const totalNeeds = fixedNeeds + totalEmis;
  const totalExpenses = totalNeeds + wants + Math.max(0, extraRunningNeed);
  const cashflow = salary - totalExpenses;

  const savingsRate = salary > 0 ? cashflow / salary : -1;
  const emiBurden = salary > 0 ? totalEmis / salary : totalEmis > 0 ? 1 : 0;
  const emergencyMonths = totalNeeds > 0 ? liquidSavings / totalNeeds : liquidSavings > 0 ? 12 : 0;
  const fixedNeedsRatio = salary > 0 ? totalNeeds / salary : totalNeeds > 0 ? 1 : 0;

  let savingsPts = 0;
  if (salary > 0) {
    if (savingsRate >= 0.30) savingsPts = 35;
    else if (savingsRate >= 0.20) savingsPts = 25;
    else if (savingsRate >= 0.10) savingsPts = 15;
    else if (savingsRate > 0) savingsPts = 8;
    else savingsPts = 0;
  }

  let emiPts = 0;
  if (salary > 0) {
    if (emiBurden < 0.20) emiPts = 25;
    else if (emiBurden <= 0.35) emiPts = 15;
    else if (emiBurden <= 0.50) emiPts = 5;
    else emiPts = 0;
  } else if (totalEmis === 0) {
    emiPts = 25;
  }

  let emergencyPts = 0;
  if (emergencyMonths >= 6) emergencyPts = 25;
  else if (emergencyMonths >= 3) emergencyPts = 15;
  else if (emergencyMonths >= 1) emergencyPts = 5;
  else emergencyPts = 0;

  let fixedPts = 0;
  if (salary > 0) {
    if (fixedNeedsRatio < 0.45) fixedPts = 15;
    else if (fixedNeedsRatio <= 0.55) fixedPts = 10;
    else if (fixedNeedsRatio <= 0.60) fixedPts = 5;
    else fixedPts = 0;
  }

  const score = Math.min(100, Math.max(0, savingsPts + emiPts + emergencyPts + fixedPts));

  // Target ₹ amounts & exact gaps for layman clarity
  const savingsTarget = salary * 0.3;
  const savingsGap = savingsTarget - cashflow;
  const savingsMet = salary > 0 && cashflow >= savingsTarget;

  const emiTarget = salary * 0.2;
  const emiOver = totalEmis - emiTarget;
  const emiMet = salary > 0 ? totalEmis < emiTarget : totalEmis === 0;

  const emergencyTarget = totalNeeds * 6;
  const emergencyGap = emergencyTarget - liquidSavings;
  const emergencyMet = emergencyTarget === 0 || liquidSavings >= emergencyTarget;

  const fixedTarget = salary * 0.45;
  const fixedOver = totalNeeds - fixedTarget;
  const fixedMet = salary > 0 ? totalNeeds < fixedTarget : totalNeeds === 0;

  return {
    score,
    band: getHealthBand(score),
    totalNeeds,
    totalExpenses,
    cashflow,
    savingsRate,
    emiBurden,
    emergencyMonths,
    fixedNeedsRatio,
    breakdown: [
      {
        label: 'Savings Rate',
        metric: salary > 0 ? `${(savingsRate * 100).toFixed(1)}%` : '0.0%',
        points: savingsPts,
        maxPoints: 35,
        hint: 'Target 30%+ of take-home',
        currentAmountLabel: `${formatINR(cashflow)}/mo`,
        targetAmountLabel: `${formatINR(savingsTarget)}/mo`,
        actionText:
          salary <= 0
            ? 'Enter your salary to see your target.'
            : savingsMet
              ? `Goal hit — ${formatINR(Math.abs(savingsGap))}/mo above the 30% target.`
              : `Save ${formatINR(savingsGap)}/mo more to reach 30%.`,
        isMet: savingsMet,
      },
      {
        label: 'EMI Burden',
        metric: salary > 0 ? `${(emiBurden * 100).toFixed(1)}%` : '—',
        points: emiPts,
        maxPoints: 25,
        hint: 'Target under 20% of salary',
        currentAmountLabel: `${formatINR(totalEmis)}/mo`,
        targetAmountLabel: `Under ${formatINR(emiTarget)}/mo`,
        actionText:
          salary <= 0
            ? 'Enter your salary to see your safe EMI cap.'
            : emiMet
              ? `Healthy — ${formatINR(Math.abs(emiOver))}/mo room left below 20%.`
              : emiOver === 0
                ? 'Right at 20% — trim EMIs slightly to score full points.'
                : `Lower EMIs by ${formatINR(emiOver)}/mo to get below 20%.`,
        isMet: emiMet,
      },
      {
        label: 'Emergency Coverage',
        metric: totalNeeds > 0 ? `${emergencyMonths.toFixed(1)} mo` : '12+ mo',
        points: emergencyPts,
        maxPoints: 25,
        hint: 'Target 6+ months of needs',
        currentAmountLabel: formatINR(liquidSavings),
        targetAmountLabel: formatINR(emergencyTarget),
        actionText:
          totalNeeds <= 0
            ? 'Add your monthly bills to calculate a 6-month buffer.'
            : emergencyMet
              ? `Goal hit — ${formatINR(Math.abs(emergencyGap))} above your 6-month buffer.`
              : `Build ${formatINR(emergencyGap)} more in savings for 6 months.`,
        isMet: emergencyMet,
      },
      {
        label: 'Fixed Needs Ratio',
        metric: salary > 0 ? `${(fixedNeedsRatio * 100).toFixed(1)}%` : '—',
        points: fixedPts,
        maxPoints: 15,
        hint: 'Target under 45% of salary',
        currentAmountLabel: `${formatINR(totalNeeds)}/mo`,
        targetAmountLabel: `Under ${formatINR(fixedTarget)}/mo`,
        actionText:
          salary <= 0
            ? 'Enter your salary to see your bills limit.'
            : fixedMet
              ? `Healthy — ${formatINR(Math.abs(fixedOver))}/mo below the 45% cap.`
              : fixedOver === 0
                ? 'Right at 45% — trim bills slightly to score full points.'
                : `Cut bills/EMIs by ${formatINR(fixedOver)}/mo to stay under 45%.`,
        isMet: fixedMet,
      },
    ],
  };
}

export function computeAllocationGaps(profile: FinancialProfile): AllocationItem[] {
  const salary = Math.max(0, profile.salary);
  const { customNeeds, customWants } = sumCustomExpenses(profile);
  const totalNeeds = Math.max(0, profile.fixedNeeds) + customNeeds + Math.max(0, profile.existingEmis);
  const wants = Math.max(0, profile.wants) + customWants;
  const investments = salary - totalNeeds - wants;

  const targetNeeds = salary * 0.5;
  const targetWants = salary * 0.3;
  const targetInv = salary * 0.2;

  const needsGap = totalNeeds - targetNeeds;
  const wantsGap = wants - targetWants;
  const invGap = targetInv - investments;

  return [
    {
      label: 'Needs',
      currentAmount: totalNeeds,
      targetAmount: targetNeeds,
      currentPct: salary > 0 ? (totalNeeds / salary) * 100 : 0,
      targetPct: 50,
      gapAmount: needsGap,
      statusText:
        needsGap > 0
          ? `Over by ${formatINR(needsGap)}/mo`
          : needsGap < 0
            ? `Under by ${formatINR(Math.abs(needsGap))}/mo`
            : 'On target',
      isHealthy: needsGap <= 0,
    },
    {
      label: 'Wants',
      currentAmount: wants,
      targetAmount: targetWants,
      currentPct: salary > 0 ? (wants / salary) * 100 : 0,
      targetPct: 30,
      gapAmount: wantsGap,
      statusText:
        wantsGap > 0
          ? `Over by ${formatINR(wantsGap)}/mo`
          : wantsGap < 0
            ? `Under by ${formatINR(Math.abs(wantsGap))}/mo`
            : 'On target',
      isHealthy: wantsGap <= 0,
    },
    {
      label: 'Investments',
      currentAmount: investments,
      targetAmount: targetInv,
      currentPct: salary > 0 ? (investments / salary) * 100 : 0,
      targetPct: 20,
      gapAmount: -invGap,
      statusText:
        invGap > 0
          ? `Short by ${formatINR(invGap)}/mo`
          : invGap < 0
            ? `Ahead by ${formatINR(Math.abs(invGap))}/mo`
            : 'On target',
      isHealthy: invGap <= 0,
    },
  ];
}

/**
 * Estimates "Freedom Delay" in years — the approximate FI timeline shift from
 * losing liquid capital today (down payment / cash outlay) and diverting monthly
 * cashflow over the purchase tenure, benchmarked against a 10% p.a. compounding rate.
 */
function estimateFreedomDelayYears(
  profile: FinancialProfile,
  downPayment: number,
  monthlyOutgo: number,
  tenureMonths: number
): number {
  const annualReturn = 0.1;
  const r = annualReturn / 12;
  const years = Math.max(tenureMonths / 12, 0.25);

  // Opportunity cost compounded over a 10-year wealth horizon (capped fairly to tenure if longer)
  const horizonYears = Math.min(Math.max(years, 5), 15);
  const dpLost = downPayment * Math.pow(1 + annualReturn, horizonYears);
  const monthsCompounded = Math.min(tenureMonths, horizonYears * 12);
  const fvMonthly = monthlyOutgo > 0 ? monthlyOutgo * ((Math.pow(1 + r, monthsCompounded) - 1) / r) : 0;
  const remainingMonths = Math.max(0, horizonYears * 12 - monthsCompounded);
  const totalWealthLost = dpLost + fvMonthly * Math.pow(1 + r, remainingMonths);

  // Reference annual investment pace (target 20% of salary or current positive cashflow, whichever is higher)
  const { totalCustom } = sumCustomExpenses(profile);
  const baseAnnualSaving = Math.max(
    profile.salary * 12 * 0.2,
    (profile.salary - (profile.fixedNeeds + profile.existingEmis + profile.wants + totalCustom)) * 12,
    60000
  );

  // Approximate compounded equivalent in years of saved income
  const delay = totalWealthLost / (baseAnnualSaving * Math.pow(1 + annualReturn, horizonYears * 0.45));
  return Math.max(0, Math.round(delay * 10) / 10);
}

function getVerdictCopy(verdict: Verdict, category: string): { title: string; summary: string } {
  if (verdict === 'YES') {
    return {
      title: 'YES — SAFE TO BUY',
      summary: `This ${category} stays comfortably inside your safety guardrails and cashflow budget.`,
    };
  }
  if (verdict === 'NO') {
    return {
      title: 'NO — TOO EXPENSIVE',
      summary: `Buying this ${category} now breaks critical cashflow or debt limits and harms financial stability.`,
    };
  }
  return {
    title: 'WAIT — STRETCHING BUDGET',
    summary: `This ${category} is affordable only with compromises. Build a larger buffer or adjust the terms.`,
  };
}

export function evaluateCar(profile: FinancialProfile, inputs: CarInputs): DecisionEvaluation {
  const before = computeHealthScore(profile);
  const salary = Math.max(0, profile.salary);
  const price = Math.max(0, inputs.price);
  const dpPct = inputs.downPaymentPct;
  const downPayment = Math.round(price * (dpPct / 100));
  const loanAmount = Math.max(0, price - downPayment);
  const tenureMonths = inputs.tenureYears * 12;
  const monthlyEmi = calculateEMI(loanAmount, inputs.interestRate, tenureMonths);
  const monthlyRunningCost = (price * 0.05) / 12;
  const totalMonthlyOutgo = monthlyEmi + monthlyRunningCost;

  // Safe max car price: back-solved from 10% total budget (80% for EMI at 4 years, 20% down payment)
  const tenPctBudget = salary * 0.1;
  const emiBudget = tenPctBudget * 0.8;
  const safeLoan = principalFromEMI(emiBudget, inputs.interestRate, 48);
  const safeMaxPrice = Math.max(0, Math.round(safeLoan / 0.8));

  const liquidSavingsAfter = Math.max(0, profile.liquidSavings - downPayment);
  const after = computeHealthScore(
    {
      ...profile,
      existingEmis: profile.existingEmis + monthlyEmi,
      liquidSavings: liquidSavingsAfter,
    },
    monthlyRunningCost
  );

  const costRatio = salary > 0 ? totalMonthlyOutgo / salary : Infinity;
  const cashflowAfter = after.cashflow;

  const isYes =
    dpPct >= 20 &&
    inputs.tenureYears <= 4 &&
    costRatio <= 0.1 &&
    cashflowAfter >= 0 &&
    after.score >= 55;

  const isNo = cashflowAfter < 0 || costRatio > 0.18 || after.score < 35;

  const verdict: Verdict = isYes ? 'YES' : isNo ? 'NO' : 'WAIT';
  const copy = getVerdictCopy(verdict, 'car');

  const rules: RuleCheckItem[] = [
    {
      id: 'car-dp',
      label: 'Down Payment (20% Rule)',
      actual: `${dpPct}% (${formatCompactINR(downPayment)})`,
      target: '≥ 20%',
      passed: dpPct >= 20,
    },
    {
      id: 'car-tenure',
      label: 'Loan Tenure (4-Year Rule)',
      actual: `${inputs.tenureYears} yrs`,
      target: '≤ 4 yrs',
      passed: inputs.tenureYears <= 4,
    },
    {
      id: 'car-cost',
      label: 'Total Monthly Car Cost (10% Rule)',
      actual: salary > 0 ? `${(costRatio * 100).toFixed(1)}% (${formatINR(totalMonthlyOutgo)})` : formatINR(totalMonthlyOutgo),
      target: '≤ 10% of salary',
      passed: costRatio <= 0.1,
      criticalFailure: costRatio > 0.18,
    },
    {
      id: 'car-cashflow',
      label: 'Monthly Cashflow After Purchase',
      actual: formatINR(cashflowAfter),
      target: '≥ ₹0',
      passed: cashflowAfter >= 0,
      criticalFailure: cashflowAfter < 0,
    },
    {
      id: 'car-score',
      label: 'Health Score After Purchase',
      actual: `${after.score}/100 (${after.band})`,
      target: '≥ 55/100',
      passed: after.score >= 55,
      criticalFailure: after.score < 35,
    },
  ];

  const carDecisionScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (dpPct >= 20 ? 20 : (dpPct / 20) * 16) +
          (inputs.tenureYears <= 4 ? 20 : Math.max(0, 20 - (inputs.tenureYears - 4) * 6)) +
          (costRatio <= 0.1
            ? 25
            : costRatio <= 0.18
              ? Math.max(5, 25 - ((costRatio - 0.1) / 0.08) * 18)
              : 0) +
          (cashflowAfter >= salary * 0.1 ? 20 : cashflowAfter >= 0 ? 12 : 0) +
          (after.score >= 70 ? 15 : after.score >= 55 ? 11 : after.score >= 35 ? 5 : 0)
      )
    )
  );

  const safeRecommendedDownPayment = Math.round(safeMaxPrice * 0.2);
  const safeRecommendedEmi = calculateEMI(
    Math.max(0, safeMaxPrice - safeRecommendedDownPayment),
    inputs.interestRate,
    48
  );

  return {
    category: 'car',
    verdict,
    verdictTitle: copy.title,
    verdictSummary: copy.summary,
    price,
    downPayment,
    loanAmount,
    tenureLabel: `${inputs.tenureYears} yrs`,
    interestRate: inputs.interestRate,
    monthlyEmi,
    monthlyRunningCost,
    totalMonthlyOutgo,
    safeMaxPrice,
    scoreBefore: before.score,
    scoreAfter: after.score,
    scoreDelta: after.score - before.score,
    bandAfter: after.band,
    cashflowAfter,
    liquidSavingsAfter,
    freedomDelayYears: estimateFreedomDelayYears(profile, downPayment, totalMonthlyOutgo, tenureMonths),
    decisionScore: carDecisionScore,
    safeRecommendedDownPayment,
    safeRecommendedEmi,
    rules,
  };
}

export function evaluateHouse(profile: FinancialProfile, inputs: HouseInputs): DecisionEvaluation {
  const before = computeHealthScore(profile);
  const salary = Math.max(0, profile.salary);
  const annualIncome = salary * 12;
  const price = Math.max(0, inputs.price);
  const dpPct = inputs.downPaymentPct;
  const downPayment = Math.round(price * (dpPct / 100));
  const loanAmount = Math.max(0, price - downPayment);
  const tenureMonths = inputs.tenureYears * 12;
  const monthlyEmi = calculateEMI(loanAmount, inputs.interestRate, tenureMonths);

  // Safe max house price: min of (4x annual take-home) and (price supported by 30% EMI budget w/ 20% DP)
  const capByIncome = 4 * annualIncome;
  const safeLoanByEmi = principalFromEMI(0.3 * salary, inputs.interestRate, tenureMonths);
  const capByEmi = safeLoanByEmi / 0.8;
  const safeMaxPrice = Math.max(0, Math.round(Math.min(capByIncome, capByEmi)));

  const liquidSavingsAfter = Math.max(0, profile.liquidSavings - downPayment);
  const after = computeHealthScore({
    ...profile,
    existingEmis: profile.existingEmis + monthlyEmi,
    liquidSavings: liquidSavingsAfter,
  });

  const priceMultiple = annualIncome > 0 ? price / annualIncome : Infinity;
  const emiRatio = salary > 0 ? monthlyEmi / salary : Infinity;
  const cashflowAfter = after.cashflow;

  const isYes =
    priceMultiple <= 4 &&
    dpPct >= 20 &&
    emiRatio <= 0.35 &&
    cashflowAfter >= 0 &&
    after.score >= 50;

  const isNo = cashflowAfter < 0 || emiRatio > 0.45 || priceMultiple > 5.5;

  const verdict: Verdict = isYes ? 'YES' : isNo ? 'NO' : 'WAIT';
  const copy = getVerdictCopy(verdict, 'house');

  const rules: RuleCheckItem[] = [
    {
      id: 'house-multiple',
      label: 'Price to Annual Income',
      actual: annualIncome > 0 ? `${priceMultiple.toFixed(1)}× (${formatCompactINR(price)})` : formatCompactINR(price),
      target: '≤ 4.0× income',
      passed: priceMultiple <= 4,
      criticalFailure: priceMultiple > 5.5,
    },
    {
      id: 'house-dp',
      label: 'Down Payment',
      actual: `${dpPct}% (${formatCompactINR(downPayment)})`,
      target: '≥ 20%',
      passed: dpPct >= 20,
    },
    {
      id: 'house-emi',
      label: 'Home Loan EMI Ratio',
      actual: salary > 0 ? `${(emiRatio * 100).toFixed(1)}% (${formatINR(monthlyEmi)})` : formatINR(monthlyEmi),
      target: '≤ 35% of salary',
      passed: emiRatio <= 0.35,
      criticalFailure: emiRatio > 0.45,
    },
    {
      id: 'house-cashflow',
      label: 'Monthly Cashflow After Purchase',
      actual: formatINR(cashflowAfter),
      target: '≥ ₹0',
      passed: cashflowAfter >= 0,
      criticalFailure: cashflowAfter < 0,
    },
    {
      id: 'house-score',
      label: 'Health Score After Purchase',
      actual: `${after.score}/100 (${after.band})`,
      target: '≥ 50/100',
      passed: after.score >= 50,
    },
  ];

  const houseDecisionScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (priceMultiple <= 4
          ? 25
          : priceMultiple <= 5.5
            ? Math.max(4, 25 - ((priceMultiple - 4) / 1.5) * 19)
            : 0) +
          (dpPct >= 20 ? 20 : (dpPct / 20) * 14) +
          (emiRatio <= 0.35
            ? 25
            : emiRatio <= 0.45
              ? Math.max(4, 25 - ((emiRatio - 0.35) / 0.1) * 19)
              : 0) +
          (cashflowAfter >= salary * 0.1 ? 15 : cashflowAfter >= 0 ? 10 : 0) +
          (after.score >= 70 ? 15 : after.score >= 50 ? 10 : after.score >= 35 ? 5 : 0)
      )
    )
  );

  const safeRecommendedDownPayment = Math.round(safeMaxPrice * 0.2);
  const safeRecommendedEmi = calculateEMI(
    Math.max(0, safeMaxPrice - safeRecommendedDownPayment),
    inputs.interestRate,
    tenureMonths
  );

  return {
    category: 'house',
    verdict,
    verdictTitle: copy.title,
    verdictSummary: copy.summary,
    price,
    downPayment,
    loanAmount,
    tenureLabel: `${inputs.tenureYears} yrs`,
    interestRate: inputs.interestRate,
    monthlyEmi,
    monthlyRunningCost: 0,
    totalMonthlyOutgo: monthlyEmi,
    safeMaxPrice,
    scoreBefore: before.score,
    scoreAfter: after.score,
    scoreDelta: after.score - before.score,
    bandAfter: after.band,
    cashflowAfter,
    liquidSavingsAfter,
    freedomDelayYears: estimateFreedomDelayYears(profile, downPayment, monthlyEmi, tenureMonths),
    decisionScore: houseDecisionScore,
    safeRecommendedDownPayment,
    safeRecommendedEmi,
    rules,
  };
}

export function evaluatePhone(profile: FinancialProfile, inputs: PhoneInputs): DecisionEvaluation {
  const before = computeHealthScore(profile);
  const salary = Math.max(0, profile.salary);
  const price = Math.max(0, inputs.price);
  const payingCash = inputs.payingCash;

  const downPayment = payingCash ? price : 0;
  const loanAmount = payingCash ? 0 : price;
  const monthlyEmi = payingCash ? 0 : calculateEMI(price, inputs.interestRate, inputs.tenureMonths);
  const safeMaxPrice = Math.round(salary * 0.5);

  const liquidSavingsAfter = Math.max(0, profile.liquidSavings - downPayment);
  const after = computeHealthScore({
    ...profile,
    existingEmis: profile.existingEmis + monthlyEmi,
    liquidSavings: liquidSavingsAfter,
  });

  const priceRatio = salary > 0 ? price / salary : Infinity;
  const cashflowAfter = after.cashflow;

  const isYes = priceRatio <= 0.5 && payingCash && after.score >= 55;
  const isNo = priceRatio > 1.5 || cashflowAfter < 0;

  const verdict: Verdict = isYes ? 'YES' : isNo ? 'NO' : 'WAIT';
  const copy = getVerdictCopy(verdict, 'phone');

  const rules: RuleCheckItem[] = [
    {
      id: 'phone-price',
      label: 'Price vs Monthly Salary',
      actual: salary > 0 ? `${(priceRatio * 100).toFixed(0)}% (${formatINR(price)})` : formatINR(price),
      target: '≤ 50% of salary',
      passed: priceRatio <= 0.5,
      criticalFailure: priceRatio > 1.5,
    },
    {
      id: 'phone-payment',
      label: 'Payment Method',
      actual: payingCash ? 'Full Cash' : `${inputs.tenureMonths}-mo EMI`,
      target: 'Full Cash',
      passed: payingCash,
    },
    {
      id: 'phone-cashflow',
      label: 'Monthly Cashflow After Purchase',
      actual: formatINR(cashflowAfter),
      target: '≥ ₹0',
      passed: cashflowAfter >= 0,
      criticalFailure: cashflowAfter < 0,
    },
    {
      id: 'phone-score',
      label: 'Health Score After Purchase',
      actual: `${after.score}/100 (${after.band})`,
      target: '≥ 55/100',
      passed: after.score >= 55,
    },
  ];

  const phoneDecisionScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (priceRatio <= 0.5
          ? 30
          : priceRatio <= 1.0
            ? 18
            : priceRatio <= 1.5
              ? 8
              : 0) +
          (payingCash ? 25 : inputs.tenureMonths <= 6 ? 12 : 5) +
          (cashflowAfter >= salary * 0.1 ? 25 : cashflowAfter >= 0 ? 15 : 0) +
          (after.score >= 70 ? 20 : after.score >= 55 ? 14 : after.score >= 35 ? 6 : 0)
      )
    )
  );

  return {
    category: 'phone',
    verdict,
    verdictTitle: copy.title,
    verdictSummary: copy.summary,
    price,
    downPayment,
    loanAmount,
    tenureLabel: payingCash ? 'Full Cash' : `${inputs.tenureMonths} mo`,
    interestRate: payingCash ? 0 : inputs.interestRate,
    monthlyEmi,
    monthlyRunningCost: 0,
    totalMonthlyOutgo: monthlyEmi,
    safeMaxPrice,
    scoreBefore: before.score,
    scoreAfter: after.score,
    scoreDelta: after.score - before.score,
    bandAfter: after.band,
    cashflowAfter,
    liquidSavingsAfter,
    freedomDelayYears: estimateFreedomDelayYears(
      profile,
      downPayment,
      monthlyEmi,
      payingCash ? 1 : inputs.tenureMonths
    ),
    decisionScore: phoneDecisionScore,
    safeRecommendedDownPayment: safeMaxPrice,
    safeRecommendedEmi: 0,
    rules,
  };
}

export function evaluateOther(profile: FinancialProfile, inputs: OtherInputs): DecisionEvaluation {
  const before = computeHealthScore(profile);
  const salary = Math.max(0, profile.salary);
  const price = Math.max(0, inputs.price);
  const downPayment = Math.min(price, Math.max(0, inputs.downPaymentAmount));
  const loanAmount = Math.max(0, price - downPayment);
  const tenureMonths = Math.max(1, inputs.tenureMonths);
  const monthlyEmi = calculateEMI(loanAmount, inputs.interestRate, tenureMonths);

  const liquidSavingsAfter = Math.max(0, profile.liquidSavings - downPayment);
  const after = computeHealthScore({
    ...profile,
    existingEmis: profile.existingEmis + monthlyEmi,
    liquidSavings: liquidSavingsAfter,
  });

  const newEmiRatio = salary > 0 ? monthlyEmi / salary : monthlyEmi > 0 ? Infinity : 0;
  const totalEmiRatio = salary > 0 ? (profile.existingEmis + monthlyEmi) / salary : Infinity;
  const cashflowAfter = after.cashflow;

  // Safe max loan amount: keeps new EMI <= 10% of salary AND total EMIs <= 30% AND positive cashflow
  const maxByNewEmi = salary * 0.1;
  const maxByTotalEmi = Math.max(0, salary * 0.3 - profile.existingEmis);
  const maxByCashflow = Math.max(0, before.cashflow);
  const safeEmiBudget = Math.max(0, Math.min(maxByNewEmi, Math.max(maxByTotalEmi, 0), maxByCashflow > 0 ? maxByCashflow : maxByNewEmi));
  const safeLoanPrincipal = principalFromEMI(safeEmiBudget, inputs.interestRate, tenureMonths);
  const safeMaxPrice = Math.max(0, Math.round(safeLoanPrincipal + downPayment));
  const safeRecommendedEmi = calculateEMI(Math.max(0, safeLoanPrincipal), inputs.interestRate, tenureMonths);

  const isYes =
    newEmiRatio <= 0.1 &&
    totalEmiRatio <= 0.3 &&
    cashflowAfter >= 0 &&
    after.score >= 55;

  const isNo =
    cashflowAfter < 0 ||
    newEmiRatio > 0.25 ||
    totalEmiRatio > 0.45 ||
    after.score < 35;

  const verdict: Verdict = isYes ? 'YES' : isNo ? 'NO' : 'WAIT';
  const copy = getVerdictCopy(verdict, 'loan');

  const otherDecisionScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (newEmiRatio <= 0.1 ? 30 : newEmiRatio <= 0.15 ? 20 : newEmiRatio <= 0.25 ? 10 : 0) +
          (totalEmiRatio <= 0.25 ? 25 : totalEmiRatio <= 0.35 ? 16 : totalEmiRatio <= 0.45 ? 6 : 0) +
          (cashflowAfter >= salary * 0.1 ? 25 : cashflowAfter >= 0 ? 15 : 0) +
          (after.score >= 70 ? 20 : after.score >= 55 ? 13 : after.score >= 40 ? 6 : 0)
      )
    )
  );

  const tenureLabel =
    tenureMonths >= 12 && tenureMonths % 12 === 0
      ? `${tenureMonths / 12} ${tenureMonths === 12 ? 'yr' : 'yrs'}`
      : `${tenureMonths} mo`;

  const rules: RuleCheckItem[] = [
    {
      id: 'other-new-emi',
      label: 'New Loan EMI vs Salary',
      actual: salary > 0 ? `${(newEmiRatio * 100).toFixed(1)}% (${formatINR(monthlyEmi)}/mo)` : formatINR(monthlyEmi),
      target: '≤ 10% of salary',
      passed: newEmiRatio <= 0.1,
      criticalFailure: newEmiRatio > 0.25,
    },
    {
      id: 'other-total-emi',
      label: 'All EMIs Combined (Old + New)',
      actual:
        salary > 0
          ? `${(totalEmiRatio * 100).toFixed(1)}% (${formatINR(profile.existingEmis + monthlyEmi)}/mo)`
          : formatINR(profile.existingEmis + monthlyEmi),
      target: '≤ 30% of salary',
      passed: totalEmiRatio <= 0.3,
      criticalFailure: totalEmiRatio > 0.45,
    },
    {
      id: 'other-cashflow',
      label: 'Money Left After All Bills',
      actual: formatINR(cashflowAfter),
      target: '≥ ₹0/mo',
      passed: cashflowAfter >= 0,
      criticalFailure: cashflowAfter < 0,
    },
    {
      id: 'other-score',
      label: 'Health Score After Taking Loan',
      actual: `${after.score}/100 (${after.band})`,
      target: '≥ 55/100',
      passed: after.score >= 55,
      criticalFailure: after.score < 35,
    },
  ];

  return {
    category: 'other',
    verdict,
    verdictTitle: copy.title,
    verdictSummary: copy.summary,
    price,
    downPayment,
    loanAmount,
    tenureLabel,
    interestRate: inputs.interestRate,
    monthlyEmi,
    monthlyRunningCost: 0,
    totalMonthlyOutgo: monthlyEmi,
    safeMaxPrice,
    scoreBefore: before.score,
    scoreAfter: after.score,
    scoreDelta: after.score - before.score,
    bandAfter: after.band,
    cashflowAfter,
    liquidSavingsAfter,
    freedomDelayYears: estimateFreedomDelayYears(profile, downPayment, monthlyEmi, tenureMonths),
    decisionScore: otherDecisionScore,
    safeRecommendedDownPayment: downPayment,
    safeRecommendedEmi,
    rules,
  };
}
