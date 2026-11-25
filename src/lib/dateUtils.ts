import type { Recurrence, Task } from '../types';

export function getTodayISO(): string {
  const now = new Date();
  return formatLocalDateISO(now);
}

export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = parseLocalDate(isoDate);
  d.setDate(d.getDate() + days);
  return formatLocalDateISO(d);
}

export function getNextRecurrenceDate(isoDate: string | null, recurrence: Recurrence): string | null {
  if (recurrence === 'none') return null;
  const base = isoDate ? parseLocalDate(isoDate) : new Date();
  if (recurrence === 'daily') {
    base.setDate(base.getDate() + 1);
  } else if (recurrence === 'weekly') {
    base.setDate(base.getDate() + 7);
  } else if (recurrence === 'monthly') {
    base.setMonth(base.getMonth() + 1);
  }
  return formatLocalDateISO(base);
}

export function getDynamicGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDisplayDate(now: Date = new Date()): string {
  return now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate: string | null): string {
  if (!isoDate) return '';
  const today = getTodayISO();
  const tomorrow = addDaysISO(today, 1);
  const yesterday = addDaysISO(today, -1);

  if (isoDate === today) return 'Today';
  if (isoDate === tomorrow) return 'Tomorrow';
  if (isoDate === yesterday) return 'Yesterday';

  const d = parseLocalDate(isoDate);
  const currentYear = new Date().getFullYear();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== currentYear ? { year: 'numeric' } : {}),
  });
}

export function formatTime12h(timeStr: string | null): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return '';
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function isTaskOverdue(task: Task): boolean {
  if (task.is_completed || !task.due_date) return false;
  const today = getTodayISO();
  if (task.due_date < today) return true;
  if (task.due_date === today && task.due_time) {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return task.due_time.slice(0, 5) < currentTime;
  }
  return false;
}

export function isApproachingDeadline(task: Task): boolean {
  if (task.is_completed || !task.due_date) return false;
  const today = getTodayISO();
  const tomorrow = addDaysISO(today, 1);
  return (task.due_date === today || task.due_date === tomorrow) && !isTaskOverdue(task);
}

export function classifyUpcomingBucket(
  isoDate: string | null
): 'overdue' | 'today' | 'tomorrow' | 'this_week' | 'next_week' | 'later' | 'unscheduled' {
  if (!isoDate) return 'unscheduled';
  const today = getTodayISO();
  const tomorrow = addDaysISO(today, 1);
  const endOfThisWeek = addDaysISO(today, 6);
  const endOfNextWeek = addDaysISO(today, 13);

  if (isoDate < today) return 'overdue';
  if (isoDate === today) return 'today';
  if (isoDate === tomorrow) return 'tomorrow';
  if (isoDate <= endOfThisWeek) return 'this_week';
  if (isoDate <= endOfNextWeek) return 'next_week';
  return 'later';
}

export function buildMonthGrid(year: number, month: number): Date[] {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay(); // 0 = Sun
  const gridStart = new Date(year, month, 1 - startOffset);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push(d);
  }
  return days;
}

export function buildWeekDays(anchorDate: Date): Date[] {
  const dayOfWeek = anchorDate.getDay();
  const start = new Date(anchorDate);
  start.setDate(anchorDate.getDate() - dayOfWeek);
  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
}

export function exportTasksToCSV(tasks: Task[]): void {
  const headers = [
    'Title',
    'Description',
    'Due Date',
    'Due Time',
    'Priority',
    'Category',
    'Completed',
    'Important',
    'Recurrence',
    'Created At',
  ];

  const escapeCsv = (val: string | boolean | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = tasks.map((t) =>
    [
      t.title,
      t.description,
      t.due_date || '',
      t.due_time || '',
      t.priority,
      t.category,
      t.is_completed ? 'Yes' : 'No',
      t.is_important ? 'Yes' : 'No',
      t.recurrence,
      t.created_at,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `taskflow-export-${getTodayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
