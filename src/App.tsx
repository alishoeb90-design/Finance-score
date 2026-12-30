import React, { useEffect, useState } from 'react';
import {
  Calculator,
  LayoutDashboard,
  Moon,
  Scale,
  Sun,
} from 'lucide-react';
import { ChecksTab } from './components/ChecksTab';
import { CompareTab } from './components/CompareTab';
import { DashboardTab } from './components/DashboardTab';
import { FinancialProfile, SavedCheck, TabId } from './types';
import {
  loadProfile,
  loadSavedChecks,
  loadThemePreference,
  saveChecksList,
  saveProfile,
  saveThemePreference,
} from './utils/storage';

const NAV_ITEMS: { id: TabId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'loans', label: 'Loans', icon: Calculator },
  { id: 'compare', label: 'Compare', icon: Scale },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [profile, setProfile] = useState<FinancialProfile>(() => loadProfile());
  const [savedChecks, setSavedChecks] = useState<SavedCheck[]>(() => loadSavedChecks());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  const handleProfileChange = (next: FinancialProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const handleSaveCheck = (check: SavedCheck) => {
    const next = [check, ...savedChecks];
    setSavedChecks(next);
    saveChecksList(next);
    setActiveTab('compare');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteCheck = (id: string) => {
    const next = savedChecks.filter((item) => item.id !== id);
    setSavedChecks(next);
    saveChecksList(next);
  };

  const handleClearAllChecks = () => {
    setSavedChecks([]);
    saveChecksList([]);
  };

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Sticky Top App Bar (compact 56px on mobile to respect 15% sticky cap) */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleTabChange('dashboard');
            }}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            Salary Decision Engine
          </a>

          {/* Zone 2: Desktop Navigation links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const count = item.id === 'compare' && savedChecks.length > 0 ? savedChecks.length : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`relative py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span>
                    {item.label}
                    {count !== null ? ` (${count})` : ''}
                  </span>
                  {isActive && (
                    <span
                      className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-indigo-600 dark:bg-indigo-400 rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle Action */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            {activeTab === 'dashboard' && 'How healthy is your money?'}
            {activeTab === 'loans' && 'Can you safely afford this loan?'}
            {activeTab === 'compare' && 'Compare your saved options'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            {activeTab === 'dashboard' &&
              'Type in your monthly income and spending to see a simple visual snapshot of your safety cushion. Everything stays private on this device.'}
            {activeTab === 'loans' &&
              'Enter the amount, down payment, and years to get an instant decision score and a safe budget suggestion if it stretches your salary.'}
            {activeTab === 'compare' &&
              'Pick any two saved loan checks to visually compare their price, monthly cost, and impact on your savings.'}
          </p>
        </div>

        {activeTab === 'dashboard' && (
          <DashboardTab
            profile={profile}
            onChange={handleProfileChange}
            onGoToChecks={() => handleTabChange('loans')}
          />
        )}

        {activeTab === 'loans' && (
          <ChecksTab profile={profile} onSaveCheck={handleSaveCheck} />
        )}

        {activeTab === 'compare' && (
          <CompareTab
            checks={savedChecks}
            onDelete={handleDeleteCheck}
            onClearAll={handleClearAllChecks}
            onGoToChecks={() => handleTabChange('loans')}
          />
        )}

        {/* Educational Disclaimer Footer */}
        <footer className="mt-10 pt-6 border-t border-slate-200/80 dark:border-slate-800/80">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-3xl">
            All calculations, health scores, safe maximum prices, and freedom delay estimates are rule-of-thumb financial education tools stored locally in your browser. They do not constitute SEBI-registered investment, tax, or lending advice.
          </p>
        </footer>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (Material 3 3-tab bar, 64px height) */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-3 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const showCount = item.id === 'compare' && savedChecks.length > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className="flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer"
              >
                <span
                  className={`relative flex items-center justify-center w-14 h-7 rounded-full transition-colors ${
                    isActive
                      ? 'bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  {showCount && (
                    <span className="absolute -top-0.5 right-2 text-[10px] font-bold font-mono text-indigo-700 dark:text-indigo-200 tabular-nums">
                      {savedChecks.length}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[11px] leading-none tracking-tight ${
                    isActive
                      ? 'font-semibold text-indigo-700 dark:text-indigo-300'
                      : 'font-medium text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
