export type TabId = 'dashboard' | 'loans' | 'compare';

export type PurchaseCategory = 'car' | 'phone' | 'house' | 'other';

export type Verdict = 'YES' | 'WAIT' | 'NO';

export type HealthBand = 'Strong' | 'Stable' | 'Fragile' | 'Critical';

export type CustomExpenseType = 'need' | 'want';

export interface CustomExpense {
  id: string;
  name: string;
  amount: number;
  type: CustomExpenseType;
}

export interface FinancialProfile {
  salary: number;
  fixedNeeds: number;
  existingEmis: number;
  wants: number;
  liquidSavings: number;
  customExpenses: CustomExpense[];
}

export interface ScoreBreakdownItem {
  label: string;
  metric: string;
  points: number;
  maxPoints: number;
  hint: string;
  currentAmountLabel: string;
  targetAmountLabel: string;
  actionText: string;
  isMet: boolean;
}

export interface HealthScoreResult {
  score: number;
  band: HealthBand;
  breakdown: ScoreBreakdownItem[];
  totalNeeds: number;
  totalExpenses: number;
  cashflow: number;
  savingsRate: number;
  emiBurden: number;
  emergencyMonths: number;
  fixedNeedsRatio: number;
}

export interface AllocationItem {
  label: string;
  currentAmount: number;
  targetAmount: number;
  currentPct: number;
  targetPct: number;
  gapAmount: number; // positive = over target (or ahead for investments), negative = under/short
  statusText: string;
  isHealthy: boolean;
}

export interface RuleCheckItem {
  id: string;
  label: string;
  actual: string;
  target: string;
  passed: boolean;
  criticalFailure?: boolean;
}

export interface DecisionEvaluation {
  category: PurchaseCategory;
  verdict: Verdict;
  verdictTitle: string;
  verdictSummary: string;
  price: number;
  downPayment: number;
  loanAmount: number;
  tenureLabel: string;
  interestRate: number;
  monthlyEmi: number;
  monthlyRunningCost: number;
  totalMonthlyOutgo: number;
  safeMaxPrice: number;
  scoreBefore: number;
  scoreAfter: number;
  scoreDelta: number;
  bandAfter: HealthBand;
  cashflowAfter: number;
  liquidSavingsAfter: number;
  freedomDelayYears: number;
  decisionScore: number;
  safeRecommendedDownPayment: number;
  safeRecommendedEmi: number;
  rules: RuleCheckItem[];
}

export interface SavedCheck {
  id: string;
  createdAt: string;
  category: PurchaseCategory;
  label: string;
  price: number;
  downPayment: number;
  tenureLabel: string;
  interestRate: number;
  monthlyEmi: number;
  totalMonthlyOutgo: number;
  verdict: Verdict;
  decisionScore?: number;
  scoreBefore: number;
  scoreAfter: number;
  freedomDelayYears: number;
  safeMaxPrice: number;
}

export interface CarInputs {
  price: number;
  downPaymentPct: number;
  interestRate: number;
  tenureYears: number;
  label: string;
}

export interface HouseInputs {
  price: number;
  downPaymentPct: number;
  interestRate: number;
  tenureYears: number;
  label: string;
}

export interface PhoneInputs {
  price: number;
  payingCash: boolean;
  tenureMonths: number;
  interestRate: number;
  label: string;
}

export interface OtherInputs {
  price: number;
  downPaymentAmount: number;
  interestRate: number;
  tenureMonths: number;
  label: string;
}
