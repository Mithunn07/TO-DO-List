import React, { useMemo } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import type { Category, Task } from '../../types';
import {
  addDaysISO,
  classifyUpcomingBucket,
  getTodayISO,
} from '../../lib/dateUtils';
import { TaskItem } from '../tasks/TaskItem';
import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';

interface UpcomingViewProps {
  tasks: Task[];
  categories: Category[];
  onToggleComplete: (task: Task) => void;
  onToggleImportant: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDuplicateTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onOpenCreateTask: (defaultDate?: string) => void;
}

export function UpcomingView({
  tasks,
  categories,
  onToggleComplete,
  onToggleImportant,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
  onOpenCreateTask,
}: UpcomingViewProps) {
  const pendingTasks = useMemo(
    () =>
      tasks
        .filter((t) => !t.is_completed)
        .sort((a, b) => (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31')),
    [tasks]
  );

  const todayISO = getTodayISO();
  const tomorrowISO = addDaysISO(todayISO, 1);

  const groups = useMemo(() => {
    const map: Record<string, Task[]> = {
      overdue: [],
      today: [],
      tomorrow: [],
      this_week: [],
      next_week: [],
      later: [],
    };
    for (const task of pendingTasks) {
      const bucket = classifyUpcomingBucket(task.due_date);
      if (bucket !== 'unscheduled') {
        map[bucket].push(task);
      }
    }
    return map;
  }, [pendingTasks]);

  const sections: Array<{
    key: keyof typeof groups;
    title: string;
    subtitle: string;
    defaultDate?: string;
    highlightColor?: string;
  }> = [
    {
      key: 'overdue',
      title: 'Overdue',
      subtitle: 'Past scheduled due date',
      highlightColor: 'text-[#E45B64]',
    },
    {
      key: 'today',
      title: 'Today',
      subtitle: 'Due within the day',
      defaultDate: todayISO,
      highlightColor: 'text-[#6C63FF] dark:text-[#9385FF]',
    },
    {
      key: 'tomorrow',
      title: 'Tomorrow',
      subtitle: 'Approaching deadline (within 24–48h)',
      defaultDate: tomorrowISO,
      highlightColor: 'text-[#F2A541]',
    },
    {
      key: 'this_week',
      title: 'This Week',
      subtitle: 'Next 2 to 6 days',
      defaultDate: addDaysISO(todayISO, 3),
    },
    {
      key: 'next_week',
      title: 'Next Week',
      subtitle: '7 to 13 days out',
      defaultDate: addDaysISO(todayISO, 7),
    },
    {
      key: 'later',
      title: 'Later',
      subtitle: 'Beyond two weeks',
      defaultDate: addDaysISO(todayISO, 14),
    },
  ];

  const totalScheduled = Object.values(groups).reduce((sum, list) => sum + list.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#9385FF]">
            <CalendarClock className="h-4 w-4" />
            <span>Schedule Timeline</span>
          </div>
          <h2 className="mt-0.5 text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">
            Upcoming Tasks
          </h2>
          <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
            Future deadlines organized across tomorrow, this week, next week, and beyond.
          </p>
        </div>

        <Button type="button" onClick={() => onOpenCreateTask(tomorrowISO)}>
          <Plus className="h-4 w-4" />
          <span>Schedule Task</span>
        </Button>
      </div>

      {totalScheduled === 0 ? (
        <EmptyState
          title="No upcoming scheduled tasks"
          description="Assign due dates to your tasks to organize them into Tomorrow, This Week, and Next Week timelines."
          actionLabel="Schedule a Task"
          onAction={() => onOpenCreateTask(tomorrowISO)}
        />
      ) : (
        <div className="relative space-y-6">
          {sections.map((section) => {
            const list = groups[section.key];
            if (list.length === 0) return null;

            return (
              <div key={section.key} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-baseline gap-2.5">
                    <h3
                      className={`text-sm font-semibold ${
                        section.highlightColor || 'text-[#17191F] dark:text-[#F4F5F7]'
                      }`}
                    >
                      {section.title}
                    </h3>
                    <span className="text-xs text-[#858B98] dark:text-[#9298A5]">
                      {section.subtitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono-tabular text-[#858B98]">
                      {list.length}
                    </span>
                    {section.defaultDate && (
                      <button
                        type="button"
                        onClick={() => onOpenCreateTask(section.defaultDate)}
                        className="text-xs font-medium text-[#6C63FF] dark:text-[#9385FF] hover:underline cursor-pointer"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] divide-y divide-[#E9EBF0] dark:divide-[#272B36] overflow-hidden">
                  {list.map((task) => (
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
