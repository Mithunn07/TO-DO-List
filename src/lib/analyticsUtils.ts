import type { Category, Task } from '../types';
import { addDaysISO, formatLocalDateISO, getTodayISO, isTaskOverdue } from './dateUtils';

export interface WeeklyPoint {
  day: string;
  date: string;
  completed: number;
  created: number;
}

export interface MonthlyPoint {
  week: string;
  completed: number;
  created: number;
}

export interface PriorityPoint {
  priority: string;
  completed: number;
  pending: number;
}

export interface CategoryPoint {
  name: string;
  total: number;
  completed: number;
  color: string;
}

export interface AnalyticsSummary {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  dailyCompletionRate: number;
  overallCompletionRate: number;
  streakDays: number;
  weeklySeries: WeeklyPoint[];
  monthlySeries: MonthlyPoint[];
  statusBreakdown: Array<{ name: string; value: number; color: string }>;
  priorityBreakdown: PriorityPoint[];
  categoryBreakdown: CategoryPoint[];
  summaryMessage: string;
}

export function computeAnalytics(tasks: Task[], categories: Category[]): AnalyticsSummary {
  const today = getTodayISO();
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.is_completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t)).length;

  const todayTasks = tasks.filter((t) => t.due_date === today);
  const todayCompleted = todayTasks.filter((t) => t.is_completed).length;
  const dailyCompletionRate =
    todayTasks.length > 0 ? Math.round((todayCompleted / todayTasks.length) * 100) : 0;

  const overallCompletionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Completion date map (YYYY-MM-DD -> count)
  const completedByDay = new Map<string, number>();
  const createdByDay = new Map<string, number>();

  for (const task of tasks) {
    if (task.created_at) {
      const createdDay = formatLocalDateISO(new Date(task.created_at));
      createdByDay.set(createdDay, (createdByDay.get(createdDay) || 0) + 1);
    }
    if (task.is_completed) {
      const compSource = task.completed_at || task.updated_at || task.created_at;
      const compDay = formatLocalDateISO(new Date(compSource));
      completedByDay.set(compDay, (completedByDay.get(compDay) || 0) + 1);
    }
  }

  // Weekly series (last 7 days ending today)
  const weeklySeries: WeeklyPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const iso = addDaysISO(today, -i);
    const [y, m, d] = iso.split('-').map(Number);
    const label = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short' });
    weeklySeries.push({
      day: label,
      date: iso,
      completed: completedByDay.get(iso) || 0,
      created: createdByDay.get(iso) || 0,
    });
  }

  // Monthly series (last 4 weeks grouped in 7-day windows)
  const monthlySeries: MonthlyPoint[] = [];
  for (let w = 3; w >= 0; w--) {
    let compCount = 0;
    let createCount = 0;
    const startOffset = -(w * 7 + 6);
    const endOffset = -(w * 7);
    for (let offset = startOffset; offset <= endOffset; offset++) {
      const iso = addDaysISO(today, offset);
      compCount += completedByDay.get(iso) || 0;
      createCount += createdByDay.get(iso) || 0;
    }
    const label = w === 0 ? 'This week' : w === 1 ? 'Last week' : `${w}w ago`;
    monthlySeries.push({
      week: label,
      completed: compCount,
      created: createCount,
    });
  }

  // Status breakdown
  const statusBreakdown = [
    { name: 'Completed', value: completedTasks, color: '#25B47E' },
    { name: 'Pending', value: Math.max(0, pendingTasks - overdueTasks), color: '#6C63FF' },
    { name: 'Overdue', value: overdueTasks, color: '#E45B64' },
  ].filter((item) => item.value > 0);

  // Priority breakdown
  const priorityBreakdown: PriorityPoint[] = (['high', 'medium', 'low'] as const).map((p) => {
    const matching = tasks.filter((t) => t.priority === p);
    return {
      priority: p.charAt(0).toUpperCase() + p.slice(1),
      completed: matching.filter((t) => t.is_completed).length,
      pending: matching.filter((t) => !t.is_completed).length,
    };
  });

  // Category breakdown
  const categoryColors = new Map(categories.map((c) => [c.name.toLowerCase(), c.color]));
  const categoryMap = new Map<string, { total: number; completed: number }>();
  for (const t of tasks) {
    const cat = t.category || 'Personal';
    const current = categoryMap.get(cat) || { total: 0, completed: 0 };
    current.total += 1;
    if (t.is_completed) current.completed += 1;
    categoryMap.set(cat, current);
  }
  const categoryBreakdown: CategoryPoint[] = Array.from(categoryMap.entries()).map(
    ([name, counts]) => ({
      name,
      total: counts.total,
      completed: counts.completed,
      color: categoryColors.get(name.toLowerCase()) || '#6C63FF',
    })
  );

  // Streak days (consecutive days ending today or yesterday with >= 1 completed task)
  let streakDays = 0;
  let cursor = completedByDay.has(today) ? today : addDaysISO(today, -1);
  while ((completedByDay.get(cursor) || 0) > 0) {
    streakDays += 1;
    cursor = addDaysISO(cursor, -1);
    if (streakDays > 365) break;
  }

  // Friendly summary message strictly reflecting actual DB state
  let summaryMessage = 'Add tasks and complete them to unlock your personal productivity insights.';
  if (totalTasks > 0) {
    if (overallCompletionRate >= 80) {
      summaryMessage = `Outstanding momentum — you have completed ${completedTasks} of ${totalTasks} tasks (${overallCompletionRate}%).`;
    } else if (overdueTasks > 0) {
      summaryMessage = `You have ${completedTasks} completed tasks and ${overdueTasks} overdue ${overdueTasks === 1 ? 'item' : 'items'} needing attention.`;
    } else if (streakDays >= 2) {
      summaryMessage = `You are on a ${streakDays}-day completion streak with ${pendingTasks} tasks remaining.`;
    } else {
      summaryMessage = `${completedTasks} of ${totalTasks} tasks completed so far (${overallCompletionRate}% completion rate).`;
    }
  }

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    dailyCompletionRate,
    overallCompletionRate,
    streakDays,
    weeklySeries,
    monthlySeries,
    statusBreakdown,
    priorityBreakdown,
    categoryBreakdown,
    summaryMessage,
  };
}
