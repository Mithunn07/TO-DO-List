import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Category, Task } from '../../types';
import {
  buildMonthGrid,
  buildWeekDays,
  formatLocalDateISO,
  formatTime12h,
  getTodayISO,
  parseLocalDate,
} from '../../lib/dateUtils';
import { TaskItem } from '../tasks/TaskItem';
import { Button } from '../ui/Button';

type CalendarMode = 'month' | 'week' | 'day';

interface CalendarViewProps {
  tasks: Task[];
  categories: Category[];
  onToggleComplete: (task: Task) => void;
  onToggleImportant: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDuplicateTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onCreateTaskForDate: (isoDate: string) => void;
}

export function CalendarView({
  tasks,
  categories,
  onToggleComplete,
  onToggleImportant,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
  onCreateTaskForDate,
}: CalendarViewProps) {
  const todayISO = getTodayISO();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDateISO, setSelectedDateISO] = useState<string>(todayISO);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.due_date) continue;
      const list = map.get(t.due_date) || [];
      list.push(t);
      map.set(t.due_date, list);
    }
    return map;
  }, [tasks]);

  const monthGrid = useMemo(
    () => buildMonthGrid(cursorDate.getFullYear(), cursorDate.getMonth()),
    [cursorDate]
  );

  const weekDays = useMemo(() => buildWeekDays(cursorDate), [cursorDate]);

  const navigate = (direction: -1 | 1) => {
    const next = new Date(cursorDate);
    if (mode === 'month') {
      next.setMonth(next.getMonth() + direction);
    } else if (mode === 'week') {
      next.setDate(next.getDate() + direction * 7);
    } else {
      next.setDate(next.getDate() + direction);
      setSelectedDateISO(formatLocalDateISO(next));
    }
    setCursorDate(next);
  };

  const jumpToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDateISO(formatLocalDateISO(now));
  };

  const headerTitle =
    mode === 'month'
      ? cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : mode === 'week'
        ? `Week of ${weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
        : parseLocalDate(selectedDateISO).toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          });

  const selectedTasks = tasksByDate.get(selectedDateISO) || [];

  const priorityDotColor = (p: Task['priority']) =>
    p === 'high' ? 'bg-[#E45B64]' : p === 'medium' ? 'bg-[#F2A541]' : 'bg-[#25B47E]';

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">
            {headerTitle}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Previous period"
              className="h-8 w-8 rounded-lg bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] flex items-center justify-center text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={jumpToday}
              className="h-8 px-3 rounded-lg bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] hover:bg-[#F7F8FA] dark:hover:bg-[#232732] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Next period"
              className="h-8 w-8 rounded-lg bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] flex items-center justify-center text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E9EBF0]/60 dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
            {(['month', 'week', 'day'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  if (m === 'day') {
                    setCursorDate(parseLocalDate(selectedDateISO));
                  }
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-white dark:bg-[#262A35] text-[#17191F] dark:text-[#F4F5F7] shadow-xs'
                    : 'text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <Button type="button" size="sm" onClick={() => onCreateTaskForDate(selectedDateISO)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Task</span>
          </Button>
        </div>
      </div>

      {/* Calendar + Agenda Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className={mode === 'day' ? 'xl:col-span-12' : 'xl:col-span-8'}>
          {mode === 'month' && (
            <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] overflow-hidden">
              <div className="grid grid-cols-7 border-b border-[#E9EBF0] dark:border-[#272B36] bg-[#F7F8FA]/70 dark:bg-[#14171D]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div
                    key={d}
                    className="py-2.5 text-center text-[11px] font-semibold text-[#858B98] dark:text-[#9298A5]"
                  >
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 divide-x divide-y divide-[#E9EBF0] dark:divide-[#272B36]">
                {monthGrid.map((dateObj) => {
                  const iso = formatLocalDateISO(dateObj);
                  const inMonth = dateObj.getMonth() === cursorDate.getMonth();
                  const isToday = iso === todayISO;
                  const isSelected = iso === selectedDateISO;
                  const dayTasks = tasksByDate.get(iso) || [];

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDateISO(iso)}
                      className={`min-h-24 sm:min-h-28 p-2 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#6C63FF]/[0.07] dark:bg-[#9385FF]/[0.12]'
                          : 'hover:bg-[#F7F8FA]/80 dark:hover:bg-[#232732]/40'
                      } ${!inMonth ? 'opacity-45' : ''}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`h-6 w-6 rounded-full text-xs font-mono-tabular flex items-center justify-center ${
                            isToday
                              ? 'bg-[#6C63FF] dark:bg-[#9385FF] text-white dark:text-[#111318] font-semibold'
                              : isSelected
                                ? 'font-bold text-[#6C63FF] dark:text-[#9385FF]'
                                : 'text-[#17191F] dark:text-[#F4F5F7]'
                          }`}
                        >
                          {dateObj.getDate()}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="text-[10px] font-mono-tabular text-[#858B98]">
                            {dayTasks.length}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 space-y-1 w-full">
                        {dayTasks.slice(0, 2).map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center gap-1.5 text-[11px] truncate text-[#17191F] dark:text-[#F4F5F7]"
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${priorityDotColor(t.priority)}`}
                            />
                            <span className={t.is_completed ? 'line-through opacity-60 truncate' : 'truncate'}>
                              {t.title}
                            </span>
                          </div>
                        ))}
                        {dayTasks.length > 2 && (
                          <div className="text-[10px] text-[#858B98] font-mono-tabular">
                            +{dayTasks.length - 2} more
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'week' && (
            <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] divide-y sm:divide-y-0 sm:divide-x divide-[#E9EBF0] dark:divide-[#272B36] grid grid-cols-1 sm:grid-cols-7 overflow-hidden">
              {weekDays.map((dateObj) => {
                const iso = formatLocalDateISO(dateObj);
                const isToday = iso === todayISO;
                const isSelected = iso === selectedDateISO;
                const dayTasks = tasksByDate.get(iso) || [];

                return (
                  <div
                    key={iso}
                    onClick={() => setSelectedDateISO(iso)}
                    className={`min-h-48 p-3 flex flex-col gap-2.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#6C63FF]/[0.06] dark:bg-[#9385FF]/[0.10]'
                        : 'hover:bg-[#F7F8FA]/70 dark:hover:bg-[#232732]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#E9EBF0] dark:border-[#272B36]">
                      <div>
                        <p className="text-[11px] font-medium text-[#858B98]">
                          {dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                        </p>
                        <p
                          className={`text-sm font-bold font-mono-tabular ${
                            isToday
                              ? 'text-[#6C63FF] dark:text-[#9385FF]'
                              : 'text-[#17191F] dark:text-[#F4F5F7]'
                          }`}
                        >
                          {dateObj.getDate()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCreateTaskForDate(iso);
                        }}
                        aria-label={`Add task on ${iso}`}
                        className="p-1 rounded hover:bg-[#E9EBF0] dark:hover:bg-[#272B36] text-[#858B98] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2 flex-1">
                      {dayTasks.length === 0 ? (
                        <p className="text-[11px] text-[#858B98]/70">No tasks</p>
                      ) : (
                        dayTasks.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTask(t);
                            }}
                            className="w-full text-left p-2 rounded-lg bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] hover:border-[#6C63FF]/50 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${priorityDotColor(t.priority)}`}
                              />
                              <span
                                className={`text-xs font-medium truncate ${
                                  t.is_completed
                                    ? 'line-through text-[#858B98]'
                                    : 'text-[#17191F] dark:text-[#F4F5F7]'
                                }`}
                              >
                                {t.title}
                              </span>
                            </div>
                            {t.due_time && (
                              <p className="mt-1 text-[10px] font-mono-tabular text-[#858B98]">
                                {formatTime12h(t.due_time)}
                              </p>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'day' && (
            <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E9EBF0] dark:border-[#272B36] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
                    Scheduled for {selectedDateISO}
                  </h3>
                  <p className="text-xs text-[#858B98]">
                    {selectedTasks.length} {selectedTasks.length === 1 ? 'task' : 'tasks'}
                  </p>
                </div>
                <Button type="button" size="sm" onClick={() => onCreateTaskForDate(selectedDateISO)}>
                  <Plus className="h-3.5 w-3.5" />
                  New Task
                </Button>
              </div>
              {selectedTasks.length === 0 ? (
                <div className="py-12 px-6 text-center text-sm text-[#858B98]">
                  No tasks scheduled on this date.
                </div>
              ) : (
                <div className="divide-y divide-[#E9EBF0] dark:divide-[#272B36]">
                  {selectedTasks.map((task) => (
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
            </div>
          )}
        </div>

        {/* Selected Date Agenda Side Panel (in Month / Week modes) */}
        {mode !== 'day' && (
          <div className="xl:col-span-4 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E9EBF0] dark:border-[#272B36] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
                  Selected Date
                </p>
                <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7] truncate">
                  {parseLocalDate(selectedDateISO).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h3>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onCreateTaskForDate(selectedDateISO)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>

            {selectedTasks.length === 0 ? (
              <div className="px-5 py-10 text-center space-y-3">
                <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
                  No tasks scheduled for this date.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onCreateTaskForDate(selectedDateISO)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create task on this date
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-[#E9EBF0] dark:divide-[#272B36]">
                {selectedTasks.map((task) => (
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
          </div>
        )}
      </div>
    </div>
  );
}
