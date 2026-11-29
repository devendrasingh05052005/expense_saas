import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  Legend
} from 'recharts';
import { PieChart as PieIcon, Users, BarChart3, TrendingUp, Tags } from 'lucide-react';
import { DashboardAnalytics } from '../../types';
import { useTheme } from '../../context/ThemeContext';

interface AnalyticsChartsProps {
  analytics: DashboardAnalytics;
}

const CATEGORY_COLORS: Record<string, string> = {
  Groceries: '#10B981',     // Emerald
  Utilities: '#06B6D4',     // Cyan
  Household: '#8B5CF6',     // Purple
  Rent: '#6366F1',          // Indigo
  Food: '#F59E0B',          // Amber
  Dining: '#F97316',        // Orange
  Travel: '#3B82F6',        // Blue
  Transportation: '#0EA5E9',// Sky
  Entertainment: '#EC4899', // Pink
  Healthcare: '#EF4444',    // Red
  General: '#64748B',       // Slate
  Other: '#94A3B8',         // Gray
};

const PALETTE = [
  '#6366F1', // Indigo
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#8B5CF6', // Purple
  '#3B82F6', // Blue
  '#F43F5E', // Rose
  '#14B8A6', // Teal
  '#EAB308', // Yellow
];

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ analytics }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const gridColor = isDark ? '#1F293D' : '#E2E8F0';
  const textColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#161F30' : '#FFFFFF';
  const tooltipBorder = isDark ? '#1F293D' : '#E2E8F0';

  // 1. Prepare Category Pie Data (Filtered to active categories with >0 spend)
  const categoryPieData = analytics.category_distribution
    .filter((c) => c.amount > 0)
    .map((c, idx) => ({
      name: c.category,
      value: c.amount,
      percentage: c.percentage,
      color: CATEGORY_COLORS[c.category] || PALETTE[idx % PALETTE.length],
    }));

  // 2. Prepare Member Donut Data (Filtered to members with >0 spend for clean chart slices)
  const activeMembersWithSpend = analytics.member_contributions.filter((m) => m.total_spent > 0);
  const memberDonutData = (activeMembersWithSpend.length > 0 ? activeMembersWithSpend : analytics.member_contributions).map((m, idx) => ({
    name: m.user_name,
    value: m.total_spent,
    percentage: m.percentage,
    color: m.avatar_color || PALETTE[idx % PALETTE.length],
  }));

  // 3. Prepare Daily / Monthly Trend Data
  const trendData = analytics.daily_trends.length > 0
    ? analytics.daily_trends.map((d) => {
        const parts = d.date.split('-');
        const dateObj = parts.length === 3
          ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
          : new Date(d.date);
        return {
          label: dateObj.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
          amount: d.amount,
          count: d.count,
        };
      })
    : analytics.monthly_trends.map((m) => ({
        label: m.month,
        amount: m.amount,
        count: m.count,
      }));

  // 4. Member Comparison Bar Data
  const memberBarData = analytics.member_contributions.map((m) => ({
    name: m.user_name.split(' ')[0], // First name for clean axis
    fullName: m.user_name,
    amount: m.total_spent,
    percentage: m.percentage,
  }));

  // Unique chart key based on filter dates and spend to trigger visual re-render on filter change
  const filterKey = `${analytics.from_date || 'all'}_${analytics.to_date || 'all'}_${analytics.total_individual_expenses}`;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div
          style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
          className="p-3 rounded-xl shadow-xl border text-xs"
        >
          <div className="font-semibold text-gray-900 dark:text-white mb-1">
            {label || data.name || data.payload?.fullName}
          </div>
          <div className="text-brand-600 dark:text-brand-400 font-bold text-sm">
            ₹{Number(data.value).toLocaleString('en-IN')}
          </div>
          {data.payload?.percentage !== undefined && (
            <div className="text-gray-500 dark:text-gray-400 text-[11px] mt-0.5">
              {data.payload.percentage}% of filtered total
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 w-full min-w-0 overflow-hidden" key={`analytics-charts-${filterKey}`}>
      {/* Top Grid: Two Dynamic Pie / Donut Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full min-w-0">
        {/* Chart 1: Category Spending (Pie Chart) */}
        <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-4 sm:p-5 shadow-card dark:shadow-card-dark w-full min-w-0 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                  <PieIcon className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                  Spending by Category
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Expense share across different categories
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-gray-400 block uppercase font-semibold">Total Category Spend</span>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                ₹{analytics.total_individual_expenses.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {categoryPieData.length === 0 || analytics.total_individual_expenses === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-xs text-gray-400 bg-gray-50/50 dark:bg-dark-surface/40 rounded-xl border border-dashed border-gray-200 dark:border-dark-border">
              <Tags className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No categorized expenses found in this date range.</span>
            </div>
          ) : (
            <div className="h-68 w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart key={`pie-cat-${filterKey}`}>
                  <Pie
                    data={categoryPieData}
                    cx="50%"
                    cy="45%"
                    outerRadius={80}
                    innerRadius={30}
                    paddingAngle={3}
                    dataKey="value"
                    animationDuration={600}
                  >
                    {categoryPieData.map((entry, index) => (
                      <Cell key={`cat-cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val, entry: any) => (
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300 ml-1">
                        {val} ({entry.payload.percentage}%)
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 2: Roommate Out-of-Pocket Share (Donut Chart) */}
        <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-4 sm:p-5 shadow-card dark:shadow-card-dark w-full min-w-0 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                  Roommate Expense Share
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Who paid what in this period
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-gray-400 block uppercase font-semibold">Total Paid</span>
              <span className="text-sm font-bold text-brand-600 dark:text-brand-400">
                ₹{analytics.total_individual_expenses.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {analytics.total_individual_expenses === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-xs text-gray-400 bg-gray-50/50 dark:bg-dark-surface/40 rounded-xl border border-dashed border-gray-200 dark:border-dark-border">
              <Users className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No member expenses recorded in this date range.</span>
            </div>
          ) : (
            <div className="h-68 w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart key={`donut-member-${filterKey}`}>
                  <Pie
                    data={memberDonutData}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    animationDuration={600}
                  >
                    {memberDonutData.map((entry, index) => (
                      <Cell key={`member-cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val, entry: any) => (
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300 ml-1">
                        {val} ({entry.payload.percentage}%)
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Middle Grid: Member Comparison Bar Chart & Spending Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full min-w-0">
        {/* Bar Chart: Member Comparison */}
        <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-4 sm:p-5 shadow-card dark:shadow-card-dark w-full min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                  Member Expense Comparison
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Total amount spent by each roommate
                </p>
              </div>
            </div>
          </div>

          {memberBarData.length === 0 || analytics.total_individual_expenses === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-gray-400">
              No expenses to compare in this period.
            </div>
          ) : (
            <div className="h-64 w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={memberBarData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} key={`bar-${filterKey}`}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={textColor} fontSize={12} tickLine={false} />
                  <YAxis
                    stroke={textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="amount" fill="#6366F1" radius={[8, 8, 0, 0]} animationDuration={600} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Area Chart: Spending Timeline */}
        <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-4 sm:p-5 shadow-card dark:shadow-card-dark w-full min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                  Spending Timeline & Trends
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Expense distribution across selected time period
                </p>
              </div>
            </div>
          </div>

          {trendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-gray-400">
              No spending trend data available for this range.
            </div>
          ) : (
            <div className="h-64 w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} key={`area-${filterKey}`}>
                  <defs>
                    <linearGradient id="spendingGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" stroke={textColor} fontSize={12} tickLine={false} />
                  <YAxis
                    stroke={textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#spendingGradient)"
                    animationDuration={600}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Category Breakdown Progress Bars */}
      {analytics.category_distribution.length > 0 && (
        <div className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-4 sm:p-5 shadow-card dark:shadow-card-dark w-full min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
              Category Spending Breakdown
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {analytics.category_distribution.length} categories active
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analytics.category_distribution.map((cat, idx) => (
              <div key={cat.category} className="space-y-1.5 p-2 rounded-xl bg-gray-50/50 dark:bg-dark-surface/50 border border-gray-100 dark:border-dark-border">
                <div className="flex justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[cat.category] || PALETTE[idx % PALETTE.length] }}
                    />
                    <span className="font-medium text-gray-700 dark:text-gray-300 truncate">
                      {cat.category}
                    </span>
                  </div>
                  <span className="font-bold text-gray-900 dark:text-white shrink-0 ml-2">
                    ₹{cat.amount.toLocaleString('en-IN')} ({cat.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-gray-200/70 dark:bg-dark-card rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(cat.percentage, 100)}%`,
                      backgroundColor: CATEGORY_COLORS[cat.category] || PALETTE[idx % PALETTE.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
