import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CheckCircle2, Flame, Target, TrendingUp } from 'lucide-react';
import type { Category, Task } from '../../types';
import { computeAnalytics } from '../../lib/analyticsUtils';
import { useTheme } from '../../context/ThemeContext';
import { EmptyState } from '../ui/EmptyState';

interface AnalyticsViewProps {
  tasks: Task[];
  categories: Category[];
  onOpenCreateTask: () => void;
}

export function AnalyticsView({ tasks, categories, onOpenCreateTask }: AnalyticsViewProps) {
  const { resolvedTheme } = useTheme();
  const analytics = useMemo(() => computeAnalytics(tasks, categories), [tasks, categories]);

  const gridColor = resolvedTheme === 'dark' ? '#272B36' : '#E9EBF0';
  const tickColor = resolvedTheme === 'dark' ? '#9298A5' : '#858B98';
  const accentColor = resolvedTheme === 'dark' ? '#9385FF' : '#6C63FF';
  const tooltipStyle = {
    backgroundColor: resolvedTheme === 'dark' ? '#1B1E25' : '#FFFFFF',
    borderColor: resolvedTheme === 'dark' ? '#272B36' : '#E9EBF0',
    borderRadius: '10px',
    fontSize: '12px',
    color: resolvedTheme === 'dark' ? '#F4F5F7' : '#17191F',
  };

  if (tasks.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">
            Productivity Analytics
          </h2>
          <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
            Real-time charts computed directly from your saved tasks.
          </p>
        </div>
        <EmptyState
          title="No analytics data yet"
          description="Create and complete tasks to see weekly completion trends, priority breakdowns, category distribution, and your productivity streak."
          actionLabel="Create First Task"
          onAction={onOpenCreateTask}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Friendly Summary */}
      <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#9385FF]">
            <BarChart3 className="h-4 w-4" />
            <span>Productivity Analytics</span>
          </div>
          <h2 className="text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">
            Performance Overview
          </h2>
          <p className="text-sm text-[#858B98] dark:text-[#9298A5]">
            {analytics.summaryMessage}
          </p>
        </div>
      </div>

      {/* 4 Key Rate / Streak Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
              Daily Completion Rate
            </span>
            <Target className="h-4 w-4 text-[#6C63FF] dark:text-[#9385FF]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular text-[#17191F] dark:text-[#F4F5F7]">
            {analytics.dailyCompletionRate}%
          </div>
          <p className="mt-1 text-xs text-[#858B98]">Tasks due today</p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
              Overall Completion
            </span>
            <TrendingUp className="h-4 w-4 text-[#25B47E]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular text-[#17191F] dark:text-[#F4F5F7]">
            {analytics.overallCompletionRate}%
          </div>
          <p className="mt-1 text-xs text-[#858B98]">
            {analytics.completedTasks} of {analytics.totalTasks} tasks
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
              Productivity Streak
            </span>
            <Flame className="h-4 w-4 text-[#F2A541]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular text-[#17191F] dark:text-[#F4F5F7]">
            {analytics.streakDays} {analytics.streakDays === 1 ? 'day' : 'days'}
          </div>
          <p className="mt-1 text-xs text-[#858B98]">Consecutive active days</p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
              Tasks Completed
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#25B47E]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono-tabular text-[#17191F] dark:text-[#F4F5F7]">
            {analytics.completedTasks}
          </div>
          <p className="mt-1 text-xs text-[#858B98]">
            {analytics.pendingTasks} remaining
          </p>
        </div>
      </div>

      {/* Charts Row 1: Weekly Completion + Monthly Productivity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
              Weekly Task Completion
            </h3>
            <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
              Created vs completed tasks over the past 7 days
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weeklySeries} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="created" name="Created" fill={gridColor} radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill={accentColor} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
              Monthly Productivity Trend
            </h3>
            <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
              4-week rolling completion volume
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlySeries}>
                <defs>
                  <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#25B47E" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#25B47E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#25B47E"
                  strokeWidth={2}
                  fill="url(#completedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke={accentColor}
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Status Pie + Priority Bar + Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Completed vs Pending */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
              Completed vs Pending
            </h3>
            <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
              Current workload status mix
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {analytics.statusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            {analytics.statusBreakdown.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-[#858B98] dark:text-[#9298A5]">{item.name}</span>
                <span className="font-mono-tabular font-semibold text-[#17191F] dark:text-[#F4F5F7]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tasks Completed by Priority */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
              Tasks by Priority
            </h3>
            <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
              Completed vs pending across priority tiers
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.priorityBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="priority"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={26}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#25B47E" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pending" name="Pending" stackId="a" fill={accentColor} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category-wise Distribution */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
              Category Distribution
            </h3>
            <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
              Tasks grouped by workspace category
            </p>
          </div>
          <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
            {analytics.categoryBreakdown.map((cat) => {
              const pct = analytics.totalTasks > 0 ? Math.round((cat.total / analytics.totalTasks) * 100) : 0;
              return (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-medium text-[#17191F] dark:text-[#F4F5F7] truncate">
                        {cat.name}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[#858B98] shrink-0">
                      {cat.completed}/{cat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#F7F8FA] dark:bg-[#111318] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
