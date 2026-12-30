import { CustomExpense, FinancialProfile, SavedCheck } from '../types';
import { DEFAULT_PROFILE } from './finance';

const PROFILE_KEY = 'sde_financial_profile_v2';
const CHECKS_KEY = 'sde_saved_checks_v1';
const THEME_KEY = 'sde_theme_preference_v1';

export function loadProfile(): FinancialProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    const rawExpenses: unknown[] = Array.isArray(parsed.customExpenses) ? parsed.customExpenses : [];
    const customExpenses: CustomExpense[] = rawExpenses
      .filter((item): item is CustomExpense => {
        if (!item || typeof item !== 'object') return false;
        const candidate = item as Partial<CustomExpense>;
        return (
          typeof candidate.id === 'string' &&
          typeof candidate.name === 'string' &&
          typeof candidate.amount === 'number' &&
          Number.isFinite(candidate.amount) &&
          (candidate.type === 'need' || candidate.type === 'want')
        );
      })
      .map((item) => ({
        id: item.id,
        name: item.name.slice(0, 48),
        amount: Math.max(0, Math.round(item.amount)),
        type: item.type,
      }));
    return {
      salary: typeof parsed.salary === 'number' && parsed.salary >= 0 ? parsed.salary : DEFAULT_PROFILE.salary,
      fixedNeeds: typeof parsed.fixedNeeds === 'number' && parsed.fixedNeeds >= 0 ? parsed.fixedNeeds : DEFAULT_PROFILE.fixedNeeds,
      existingEmis: typeof parsed.existingEmis === 'number' && parsed.existingEmis >= 0 ? parsed.existingEmis : DEFAULT_PROFILE.existingEmis,
      wants: typeof parsed.wants === 'number' && parsed.wants >= 0 ? parsed.wants : DEFAULT_PROFILE.wants,
      liquidSavings: typeof parsed.liquidSavings === 'number' && parsed.liquidSavings >= 0 ? parsed.liquidSavings : DEFAULT_PROFILE.liquidSavings,
      customExpenses,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: FinancialProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedChecks(): SavedCheck[] {
  try {
    const raw = localStorage.getItem(CHECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChecksList(checks: SavedCheck[]): void {
  try {
    localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}
