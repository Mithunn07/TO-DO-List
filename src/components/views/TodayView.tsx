import React from 'react';
import { AnimatePresence } from 'motion/react';
import { CheckCircle2, Plus, SunMedium } from 'lucide-react';
import type { Category, Task } from '../../types';
import { formatDisplayDate, getTodayISO } from '../../lib/dateUtils';
import { TaskItem } from '../tasks/TaskItem';
import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';

interface TodayViewProps {
  tasks: Task[];
  categories: Category[];
  onToggleComplete: (task: Task) => void;
  onToggleImportant: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDuplicateTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onCreateTodayTask: () => void;
}

export function TodayView({
  tasks,
  categories,
  onToggleComplete,
  onToggleImportant,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
  onCreateTodayTask,
}: TodayViewProps) {
  const todayISO = getTodayISO();
  const todayTasks = tasks.filter((t) => t.due_date === todayISO);
  const completedCount = todayTasks.filter((t) => t.is_completed).length;
  const remainingCount = todayTasks.length - completedCount;
  const progressPct =
    todayTasks.length > 0 ? Math.round((completedCount / todayTasks.length) * 100) : 0;

  let encouragement = 'Plan your top priorities for today to build steady momentum.';
  if (todayTasks.length > 0) {
    if (progressPct === 100) {
      encouragement = 'Every task for today is complete. Enjoy the rest of your day!';
    } else if (progressPct >= 70) {
      encouragement = "You're almost across the finish line. Great focus today!";
    } else if (progressPct >= 30) {
      encouragement = "You're making great progress. Keep going!";
    } else {
      encouragement = 'Start with one high-impact task and let momentum carry you.';
    }
  }

  return (
    <div className="space-y-6">
      {/* Daily Progress Hero Card */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#9385FF]">
              <SunMedium className="h-4 w-4" />
              <span>Today&apos;s Agenda</span>
            </div>
            <h2 className="text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">
              {formatDisplayDate()}
            </h2>
            <p className="text-sm text-[#858B98] dark:text-[#9298A5]">{encouragement}</p>
          </div>

          <Button type="button" onClick={onCreateTodayTask}>
            <Plus className="h-4 w-4" />
            <span>Add Task for Today</span>
          </Button>
        </div>

        {/* Visual Daily Progress Indicator */}
        <div className="mt-6 pt-5 border-t border-[#E9EBF0] dark:border-[#272B36] grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
          <div className="sm:col-span-2 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#858B98] dark:text-[#9298A5]">
                Daily completion
              </span>
              <span className="font-semibold font-mono-tabular text-[#17191F] dark:text-[#F4F5F7]">
                {progressPct}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#25B47E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-6 sm:col-span-2 sm:justify-end text-sm">
            <div>
              <p className="text-xs text-[#858B98] dark:text-[#9298A5]">Completed</p>
              <p className="text-lg font-bold font-mono-tabular text-[#25B47E]">
                {completedCount}
              </p>
            </div>
            <div className="h-8 w-px bg-[#E9EBF0] dark:bg-[#272B36]" />
            <div>
              <p className="text-xs text-[#858B98] dark:text-[#9298A5]">Remaining</p>
              <p className="text-lg font-bold font-mono-tabular text-[#17191F] dark:text-[#F4F5F7]">
                {remainingCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Tasks List */}
      {todayTasks.length === 0 ? (
        <EmptyState
          title="Nothing due today"
          description="Tasks scheduled with today's due date appear here automatically. Add a task for today to start tracking your daily progress."
          actionLabel="Add Task for Today"
          onAction={onCreateTodayTask}
        />
      ) : (
        <div className="space-y-4">
          {/* Remaining */}
          {todayTasks.some((t) => !t.is_completed) && (
            <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] divide-y divide-[#E9EBF0] dark:divide-[#272B36] overflow-hidden">
              <AnimatePresence initial={false}>
                {todayTasks
                  .filter((t) => !t.is_completed)
                  .map((task) => (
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
              </AnimatePresence>
            </div>
          )}

          {/* Completed Today */}
          {completedCount > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#858B98] dark:text-[#9298A5] px-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#25B47E]" />
                <span>Completed Today ({completedCount})</span>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] divide-y divide-[#E9EBF0] dark:divide-[#272B36] overflow-hidden">
                {todayTasks
                  .filter((t) => t.is_completed)
                  .map((task) => (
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
          )}
        </div>
      )}
    </div>
  );
}
