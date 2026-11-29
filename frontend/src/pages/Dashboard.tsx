import React, { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Receipt,
  Layers,
  Users,
  Award,
  Calendar,
  RotateCcw,
  Filter,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { DashboardAnalytics } from '../types';
import { StatCard } from '../components/dashboard/StatCard';
import { AnalyticsCharts } from '../components/dashboard/AnalyticsCharts';
import { Button } from '../components/common/Button';

interface ContextType {
  openAddExpense: () => void;
  openAddFundExpense: () => void;
  openAddContribution: () => void;
}

const PRESET_OPTIONS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'last_30_days', label: 'Last 30 Days' },
];

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    currentGroup,
    fromDate,
    toDate,
    activePreset,
    setFilterRange,
    resetFilterRange,
    applyPreset,
  } = useGroup();
  const { openAddExpense } = useOutletContext<ContextType>();
  const { error, success } = useToast();

  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Local filter inputs for the custom range pickers
  const [localFrom, setLocalFrom] = useState(fromDate);
  const [localTo, setLocalTo] = useState(toDate);

  // Keep local inputs synchronized when global filter range changes
  useEffect(() => {
    setLocalFrom(fromDate);
    setLocalTo(toDate);
  }, [fromDate, toDate]);

  const fetchAnalytics = useCallback(async () => {
    if (!currentGroup) return;
    setIsLoading(true);
    try {
      const data = await api.getAnalytics(currentGroup.id, {
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      });
      setAnalytics(data);
    } catch (err: any) {
      error(err.message || 'Failed to load analytics.');
    } finally {
      setIsLoading(false);
    }
  }, [currentGroup, fromDate, toDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Listen to cross-component updates
  useEffect(() => {
    const handleRefresh = () => fetchAnalytics();
    window.addEventListener('expense-updated', handleRefresh);
    window.addEventListener('fund-updated', handleRefresh);
    return () => {
      window.removeEventListener('expense-updated', handleRefresh);
      window.removeEventListener('fund-updated', handleRefresh);
    };
  }, [fetchAnalytics]);

  const handleApplyCustomFilter = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!localFrom && !localTo) {
      resetFilterRange();
      return;
    }
    let f = localFrom;
    let t = localTo;
    if (f && t && f > t) {
      // Auto-swap start and end if user picked reversed dates
      const temp = f;
      f = t;
      t = temp;
      setLocalFrom(f);
      setLocalTo(t);
    }
    setFilterRange(f, t, 'custom');
    success('Date filter applied to all dashboard charts.');
  };

  const handleResetFilter = () => {
    resetFilterRange();
    success('Filter reset to All Time.');
  };

  const formattedToday = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const hasActiveFilter = Boolean(fromDate || toDate);

  if (isLoading && !analytics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <span className="text-xs text-gray-500">Calculating group analytics...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Hello, {user?.full_name?.split(' ')[0]} 👋
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {formattedToday} • Workspace: <strong className="text-brand-600 dark:text-brand-400">{currentGroup?.name}</strong>
          </p>
        </div>

        {/* Quick Actions Header */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={openAddExpense}
            leftIcon={<Receipt className="w-4 h-4 shrink-0" />}
            className="text-xs whitespace-nowrap shadow-sm"
          >
            Add Personal Expense
          </Button>
        </div>
      </div>

      {/* Date Range Filter Control Center */}
      <div className="p-4 sm:p-5 rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 dark:border-dark-border pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white block">
                Dashboard Date Filter
              </span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                Filter metrics, category pie chart, and roommate shares by date
              </span>
            </div>
          </div>

          {/* Active status indicator badge */}
          {hasActiveFilter ? (
            <div className="flex items-center gap-2 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800/80 px-2.5 py-1 rounded-xl text-xs text-brand-700 dark:text-brand-300 font-medium">
              <span className="inline-block w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
              <span>
                Filtered: {fromDate ? new Date(fromDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Start'}
                {' → '}
                {toDate ? new Date(toDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Today'}
              </span>
              <button
                onClick={handleResetFilter}
                className="hover:text-red-500 dark:hover:text-red-400 p-0.5 rounded transition-colors ml-1"
                title="Clear filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full font-medium">
              Showing All Time
            </span>
          )}
        </div>

        {/* Quick Presets Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
            Quick Presets:
          </span>
          {PRESET_OPTIONS.map((preset) => {
            const isSelected = activePreset === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => applyPreset(preset.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-brand-600 text-white shadow-xs font-semibold'
                    : 'bg-gray-100 dark:bg-dark-surface text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-dark-border border border-transparent'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Custom Date Pickers */}
        <form onSubmit={handleApplyCustomFilter} className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs flex-1 sm:flex-none">
            <span className="text-gray-500 dark:text-gray-400 font-medium shrink-0">From:</span>
            <input
              type="date"
              value={localFrom}
              onChange={(e) => setLocalFrom(e.target.value)}
              className="w-full sm:w-auto text-xs rounded-xl border border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-surface px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center gap-2 text-xs flex-1 sm:flex-none">
            <span className="text-gray-500 dark:text-gray-400 font-medium shrink-0">To:</span>
            <input
              type="date"
              value={localTo}
              onChange={(e) => setLocalTo(e.target.value)}
              className="w-full sm:w-auto text-xs rounded-xl border border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-surface px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto pt-1 sm:pt-0">
            <Button type="submit" size="sm" variant="secondary" leftIcon={<Filter className="w-3.5 h-3.5" />} className="flex-1 sm:flex-none text-xs">
              Apply Filter
            </Button>
            {hasActiveFilter && (
              <Button type="button" size="sm" variant="ghost" onClick={handleResetFilter} leftIcon={<RotateCcw className="w-3.5 h-3.5" />} className="flex-1 sm:flex-none text-xs">
                Reset
              </Button>
            )}
          </div>
        </form>
      </div>

      {/* Key Metric Stat Cards - Clean Personal Focus */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Total Personal Expenses"
            value={analytics.total_individual_expenses}
            isCurrency={true}
            subtitle={hasActiveFilter ? 'Filtered period personal spend' : 'Combined out-of-pocket spend'}
            icon={<Receipt className="w-4 h-4" />}
            iconBgColor="bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400"
            badge="Personal"
            badgeColor="indigo"
          />

          <StatCard
            title="Total Transactions"
            value={analytics.total_transactions}
            isCurrency={false}
            subtitle={hasActiveFilter ? 'Transactions in this range' : 'Individual expense logs'}
            icon={<Layers className="w-4 h-4 text-indigo-600" />}
            iconBgColor="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400"
          />

          <StatCard
            title="Group Roommates"
            value={analytics.member_count}
            isCurrency={false}
            subtitle={`Avg spend: ₹${analytics.average_spending_per_member.toLocaleString('en-IN')}`}
            icon={<Users className="w-4 h-4 text-blue-600" />}
            iconBgColor="bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
          />
        </div>
      )}

      {/* Highest Spender Highlight Callout */}
      {analytics?.highest_spender && analytics.highest_spender.total_spent > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-brand-500/10 via-indigo-500/10 to-transparent border border-brand-200 dark:border-brand-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center font-bold shadow-md shadow-brand-500/20">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-brand-700 dark:text-brand-300 font-semibold uppercase tracking-wider">
                Highest Spending Roommate {hasActiveFilter ? '(In Selected Range)' : ''}
              </div>
              <div className="text-base font-bold text-gray-900 dark:text-white">
                {analytics.highest_spender.user_name} has contributed the most individual expenses!
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-extrabold text-brand-600 dark:text-brand-400">
              ₹{analytics.highest_spender.total_spent.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              {analytics.highest_spender.percentage}% of filtered total
            </div>
          </div>
        </div>
      )}

      {/* Analytics Charts with dynamic Category and Member Pie Charts */}
      {analytics && <AnalyticsCharts analytics={analytics} />}
    </div>
  );
};
