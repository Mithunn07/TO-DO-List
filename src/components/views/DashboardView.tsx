import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Layers,
  RotateCw,
  Sparkles,
  Star,
} from 'lucide-react';
import type { Category, Task, TaskFilter, TaskSort } from '../../types';
import { computeAnalytics } from '../../lib/analyticsUtils';
import { formatShortDate, getTodayISO } from '../../lib/dateUtils';
import { useTheme } from '../../context/ThemeContext';
import { TaskItem } from '../tasks/TaskItem';
import { TaskListToolbar } from '../tasks/TaskListToolbar';
import { EmptyState } from '../ui/EmptyState';
import { TaskListSkeleton } from '../ui/Skeleton';
import { Button } from '../ui/Button';
import FlipCard from '../ui/FlipCard';

interface DashboardViewProps {
  tasks: Task[];
  filteredTasks: Task[];
  categories: Category[];
  loading: boolean;
  filter: TaskFilter;
  onFilterChange: (f: TaskFilter) => void;
  sort: TaskSort;
  onSortChange: (s: TaskSort) => void;
  categoryFilter: string;
  onCategoryFilterChange: (c: string) => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onSelectAllVisible: () => void;
  onClearSelection: () => void;
  onBulkComplete: () => void;
  onBulkDelete: () => void;
  onExportCSV: () => void;
  onToggleComplete: (task: Task) => void;
  onToggleImportant: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDuplicateTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onOpenCreateTask: () => void;
  onLoadStarterTasks: () => Promise<void>;
  onReorderTasks: (dragId: string, dropId: string) => void;
  onNavigateView: (view: 'today' | 'analytics' | 'upcoming') => void;
}

export function DashboardView({
  tasks,
  filteredTasks,
  categories,
  loading,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  categoryFilter,
  onCategoryFilterChange,
  selectionMode,
  onToggleSelectionMode,
  selectedIds,
  onToggleSelect,
  onSelectAllVisible,
  onClearSelection,
  onBulkComplete,
  onBulkDelete,
  onExportCSV,
  onToggleComplete,
  onToggleImportant,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
  onOpenCreateTask,
  onLoadStarterTasks,
  onReorderTasks,
  onNavigateView,
}: DashboardViewProps) {
  const { resolvedTheme } = useTheme();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showRecentlyCompleted, setShowRecentlyCompleted] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [cardFlipped, setCardFlipped] = useState(false);

  const analytics = useMemo(() => computeAnalytics(tasks, categories), [tasks, categories]);
  const todayISO = getTodayISO();
  const todayTasks = useMemo(() => tasks.filter((t) => t.due_date === todayISO), [tasks, todayISO]);
  const todayCompleted = todayTasks.filter((t) => t.is_completed).length;
  const dueTodayPending = todayTasks.length - todayCompleted;

  const weeklyCreated = useMemo(
    () => analytics.weeklySeries.reduce((acc, d) => acc + d.created, 0),
    [analytics.weeklySeries]
  );
  const weeklyCompleted = useMemo(
    () => analytics.weeklySeries.reduce((acc, d) => acc + d.completed, 0),
    [analytics.weeklySeries]
  );

  const nextPriorityTask = useMemo(
    () =>
      tasks
        .filter((t) => !t.is_completed)
        .sort((a, b) => {
          if (a.is_important !== b.is_important) return a.is_important ? -1 : 1;
          const weight = { high: 0, medium: 1, low: 2 };
          if (weight[a.priority] !== weight[b.priority]) {
            return weight[a.priority] - weight[b.priority];
          }
          return (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31');
        })[0] || null,
    [tasks]
  );

  const recentCompleted = useMemo(
    () =>
      tasks
        .filter((t) => t.is_completed)
        .sort((a, b) => (b.completed_at || b.updated_at).localeCompare(a.completed_at || a.updated_at))
        .slice(0, 5),
    [tasks]
  );

  const statCards = [
    {
      id: 'all' as TaskFilter,
      label: 'Total Tasks',
      value: analytics.totalTasks,
      sublabel: `${weeklyCreated} added this week`,
      icon: Layers,
      accent: 'text-[#6C63FF] dark:text-[#9385FF]',
    },
    {
      id: 'completed' as TaskFilter,
      label: 'Completed Tasks',
      value: analytics.completedTasks,
      sublabel: `${analytics.overallCompletionRate}% completion rate`,
      icon: CheckCircle2,
      accent: 'text-[#25B47E]',
    },
    {
      id: 'pending' as TaskFilter,
      label: 'Pending Tasks',
      value: analytics.pendingTasks,
      sublabel: dueTodayPending > 0 ? `${dueTodayPending} due today` : 'No tasks due today',
      icon: Clock,
      accent: 'text-[#F2A541]',
    },
    {
      id: 'overdue' as TaskFilter,
      label: 'Overdue Tasks',
      value: analytics.overdueTasks,
      sublabel: analytics.overdueTasks === 0 ? 'All schedules on track' : 'Needs immediate attention',
      icon: AlertCircle,
      accent: 'text-[#E45B64]',
    },
  ];

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onLoadStarterTasks();
    } finally {
      setSeeding(false);
    }
  };

  const isDark = resolvedTheme === 'dark';

  return (
    <div className="space-y-6">
      {/* Redesigned Asymmetric Bento Overview: Unified Metrics + Focus Card */}
      <section
        aria-label="Productivity overview"
        className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch"
      >
        {/* Left 8 Columns: Unified Single-Elevation Overview Surface */}
        <div className="xl:col-span-8 rounded-2xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] flex flex-col justify-between overflow-hidden">
          {/* Top Summary Header */}
          <div className="px-5 sm:px-6 py-4 border-b border-[#E9EBF0] dark:border-[#272B36] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
                Workspace Snapshot
              </h2>
              <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
                Select any metric to filter your task list below.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onNavigateView('today')}
              >
                Today
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onNavigateView('upcoming')}
              >
                Upcoming
              </Button>
            </div>
          </div>

          {/* 4-Column Hairline-Divided KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E9EBF0] dark:divide-[#272B36]">
            {statCards.map((card) => {
              const Icon = card.icon;
              const isActiveFilter = filter === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onFilterChange(card.id)}
                  className={`p-5 text-left transition-colors cursor-pointer ${
                    isActiveFilter
                      ? 'bg-[#6C63FF]/[0.04] dark:bg-[#9385FF]/[0.07]'
                      : 'hover:bg-[#F7F8FA]/80 dark:hover:bg-[#232732]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
                      {card.label}
                    </span>
                    <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
                  </div>
                  <div className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight font-mono-tabular text-[#17191F] dark:text-[#F4F5F7]">
                    {card.value}
                  </div>
                  <p className="mt-1 text-[11px] text-[#858B98] dark:text-[#9298A5] truncate">
                    {card.sublabel}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Today's Focus Progress Footer Strip */}
          <div className="px-5 sm:px-6 py-4 border-t border-[#E9EBF0] dark:border-[#272B36] bg-[#F7F8FA]/50 dark:bg-[#14171D]/60 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[#17191F] dark:text-[#F4F5F7]">
                  Today&apos;s Focus Progress
                </span>
                <span aria-hidden="true" className="text-[#858B98]">·</span>
                <span className="text-[#858B98] dark:text-[#9298A5]">
                  {todayTasks.length === 0
                    ? 'No tasks scheduled for today'
                    : `${todayCompleted} of ${todayTasks.length} completed`}
                </span>
              </div>
              <span className="text-sm font-bold font-mono-tabular text-[#6C63FF] dark:text-[#9385FF]">
                {analytics.dailyCompletionRate}%
              </span>
            </div>

            <div className="h-2 rounded-full bg-white dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#6C63FF] dark:bg-[#9385FF] transition-all duration-300"
                style={{ width: `${analytics.dailyCompletionRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Interactive React Bits FlipCard */}
        <div className="xl:col-span-4 flex flex-col justify-between gap-2.5">
          <FlipCard
            width="100%"
            height={252}
            radius={16}
            axis="y"
            flipOnClick
            draggable
            tilt
            tiltMax={10}
            glare
            glareOpacity={isDark ? 0.14 : 0.18}
            hoverScale={1.015}
            background={isDark ? '#1B1E25' : '#17191F'}
            color="#F4F5F7"
            shadow
            shadowColor={isDark ? '#000000' : '#17191F'}
            shadowOpacity={isDark ? 0.45 : 0.22}
            flipped={cardFlipped}
            onFlipChange={setCardFlipped}
            ariaLabel="Interactive daily streak and weekly summary card"
            front={
              <div className="h-full p-5 sm:p-6 flex flex-col justify-between border border-white/10 rounded-2xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#9298A5]">Daily Streak</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-3xl font-bold font-mono-tabular text-white">
                        {analytics.streakDays}
                      </span>
                      <span className="text-xs text-[#9298A5]">
                        {analytics.streakDays === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-[#F2A541]/15 text-[#F2A541] flex items-center justify-center shrink-0">
                    <Flame className="h-5 w-5" />
                  </div>
                </div>

                <div className="py-3 border-y border-white/10 space-y-1">
                  <p className="text-[11px] font-medium text-[#9298A5]">Up Next Priority</p>
                  {nextPriorityTask ? (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-white truncate">
                        {nextPriorityTask.title}
                      </p>
                      <span className="text-[11px] font-mono-tabular text-[#9385FF] shrink-0">
                        {nextPriorityTask.due_date
                          ? formatShortDate(nextPriorityTask.due_date)
                          : nextPriorityTask.priority}
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-[#9298A5]">
                      All tasks complete — enjoy the clear queue.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#9298A5]">
                  <span className="font-mono-tabular">
                    {analytics.overallCompletionRate}% overall rate
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#9385FF] font-medium">
                    <RotateCw className="h-3 w-3" />
                    Click or drag to flip
                  </span>
                </div>
              </div>
            }
            back={
              <div className="h-full p-5 sm:p-6 flex flex-col justify-between border border-white/10 rounded-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#9298A5]">7-Day Pulse</p>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      Weekly Velocity
                    </h3>
                  </div>
                  <Star className="h-4 w-4 text-[#9385FF]" />
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-white/10">
                  <div>
                    <p className="text-[11px] text-[#9298A5]">Completed (7d)</p>
                    <p className="mt-0.5 text-2xl font-bold font-mono-tabular text-[#25B47E]">
                      {weeklyCompleted}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#9298A5]">Added (7d)</p>
                    <p className="mt-0.5 text-2xl font-bold font-mono-tabular text-white">
                      {weeklyCreated}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#9298A5]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#9385FF]" />
                    <span className="font-mono-tabular">{dueTodayPending} due today</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#9385FF] font-medium">
                    <RotateCw className="h-3 w-3" />
                    Flip back
                  </span>
                </div>
              </div>
            }
          />

          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] text-[#858B98] dark:text-[#9298A5]">
              Interactive focus card
            </span>
            <button
              type="button"
              onClick={() => onNavigateView('analytics')}
              className="text-xs font-medium text-[#6C63FF] dark:text-[#9385FF] hover:underline cursor-pointer"
            >
              Open full analytics →
            </button>
          </div>
        </div>
      </section>

      {/* Main Task List Workspace */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#17191F] dark:text-[#F4F5F7]">
              Task Workspace
            </h2>
            <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
              Showing <span className="font-mono-tabular">{filteredTasks.length}</span>{' '}
              {filteredTasks.length === 1 ? 'task' : 'tasks'}
              {sort === 'manual' && filteredTasks.length > 1 ? ' · Drag handle to reorder' : ''}
            </p>
          </div>
          {tasks.length === 0 && !loading && (
            <Button type="button" variant="secondary" size="sm" onClick={handleSeed} loading={seeding}>
              <Sparkles className="h-3.5 w-3.5 text-[#6C63FF] dark:text-[#9385FF]" />
              Load starter tasks
            </Button>
          )}
        </div>

        <TaskListToolbar
          filter={filter}
          onFilterChange={onFilterChange}
          sort={sort}
          onSortChange={onSortChange}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={onCategoryFilterChange}
          categories={categories}
          selectionMode={selectionMode}
          onToggleSelectionMode={onToggleSelectionMode}
          selectedCount={selectedIds.size}
          totalVisibleCount={filteredTasks.length}
          onSelectAllVisible={onSelectAllVisible}
          onClearSelection={onClearSelection}
          onBulkComplete={onBulkComplete}
          onBulkDelete={onBulkDelete}
          onExportCSV={onExportCSV}
        />

        {loading ? (
          <TaskListSkeleton rows={5} />
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            title={tasks.length === 0 ? 'Your workspace is clear' : 'No matching tasks'}
            description={
              tasks.length === 0
                ? 'Create your first task to start organizing priorities, due dates, and schedules—or load a starter set to explore.'
                : 'Try adjusting your search query, status filter, or category filter.'
            }
            actionLabel="Create Task"
            onAction={onOpenCreateTask}
            secondaryLabel={tasks.length === 0 ? 'Add starter tasks' : undefined}
            onSecondaryAction={tasks.length === 0 ? handleSeed : undefined}
          />
        ) : (
          <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] divide-y divide-[#E9EBF0] dark:divide-[#272B36] overflow-hidden">
            <AnimatePresence initial={false}>
              {filteredTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  categories={categories}
                  selected={selectedIds.has(task.id)}
                  selectionMode={selectionMode}
                  draggableEnabled={sort === 'manual'}
                  onToggleSelect={onToggleSelect}
                  onToggleComplete={onToggleComplete}
                  onToggleImportant={onToggleImportant}
                  onEdit={onEditTask}
                  onDuplicate={onDuplicateTask}
                  onDelete={onDeleteTask}
                  onDragStart={(id) => setDraggedId(id)}
                  onDrop={(dropId) => {
                    if (draggedId && draggedId !== dropId) {
                      onReorderTasks(draggedId, dropId);
                    }
                    setDraggedId(null);
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Recently Completed collapsible section */}
      {recentCompleted.length > 0 && filter !== 'completed' && (
        <section className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowRecentlyCompleted((v) => !v)}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F7F8FA]/70 dark:hover:bg-[#232732]/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#25B47E]" />
              <span className="text-xs font-semibold text-[#17191F] dark:text-[#F4F5F7]">
                Recently Completed
              </span>
              <span className="text-xs font-mono-tabular text-[#858B98]">
                ({recentCompleted.length})
              </span>
            </div>
            {showRecentlyCompleted ? (
              <ChevronUp className="h-4 w-4 text-[#858B98]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#858B98]" />
            )}
          </button>

          {showRecentlyCompleted && (
            <div className="border-t border-[#E9EBF0] dark:border-[#272B36] divide-y divide-[#E9EBF0] dark:divide-[#272B36]">
              {recentCompleted.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  categories={categories}
                  selected={false}
                  selectionMode={false}
                  draggableEnabled={false}
                  onToggleSelect={() => {}}
                  onToggleComplete={onToggleComplete}
                  onToggleImportant={onToggleImportant}
                  onEdit={onEditTask}
                  onDuplicate={onDuplicateTask}
                  onDelete={onDeleteTask}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
