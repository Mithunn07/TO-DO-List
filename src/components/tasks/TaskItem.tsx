import React from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Calendar,
  Check,
  Copy,
  Flag,
  GripVertical,
  Pencil,
  Repeat,
  Star,
  Trash2,
} from 'lucide-react';
import type { Category, Task } from '../../types';
import {
  formatShortDate,
  formatTime12h,
  isApproachingDeadline,
  isTaskOverdue,
} from '../../lib/dateUtils';

interface TaskItemProps {
  task: Task;
  categories: Category[];
  selected: boolean;
  selectionMode: boolean;
  draggableEnabled: boolean;
  onToggleSelect: (id: string) => void;
  onToggleComplete: (task: Task) => void;
  onToggleImportant: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onDelete: (task: Task) => void;
  onDragStart?: (id: string) => void;
  onDragOver?: (e: React.DragEvent, id: string) => void;
  onDrop?: (id: string) => void;
}

export function TaskItem({
  task,
  categories,
  selected,
  selectionMode,
  draggableEnabled,
  onToggleSelect,
  onToggleComplete,
  onToggleImportant,
  onEdit,
  onDuplicate,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
}: TaskItemProps) {
  const overdue = isTaskOverdue(task);
  const approaching = isApproachingDeadline(task);
  const catObj = categories.find(
    (c) => c.name.toLowerCase() === (task.category || '').toLowerCase()
  );
  const catColor = catObj?.color || '#6C63FF';

  const priorityMeta = {
    high: { label: 'High', color: 'text-[#E45B64]' },
    medium: { label: 'Medium', color: 'text-[#F2A541]' },
    low: { label: 'Low', color: 'text-[#25B47E]' },
  }[task.priority];

  const dueDateLabel = formatShortDate(task.due_date);
  const dueTimeLabel = formatTime12h(task.due_time);

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
      draggable={draggableEnabled}
      onDragStart={() => onDragStart?.(task.id)}
      onDragOver={(e) => {
        if (draggableEnabled) {
          e.preventDefault();
          onDragOver?.(e, task.id);
        }
      }}
      onDrop={() => onDrop?.(task.id)}
      className={`group flex items-start gap-3 px-4 sm:px-5 py-3.5 transition-colors duration-150 ${
        selected
          ? 'bg-[#6C63FF]/[0.06] dark:bg-[#9385FF]/[0.09]'
          : 'hover:bg-[#F7F8FA]/80 dark:hover:bg-[#232732]/50'
      }`}
    >
      {/* Drag handle + Optional Bulk Selection */}
      <div className="flex items-center gap-1.5 pt-0.5 shrink-0">
        {draggableEnabled && (
          <span
            title="Drag to reorder"
            className="text-[#858B98]/50 group-hover:text-[#858B98] cursor-grab active:cursor-grabbing hidden sm:inline-flex"
          >
            <GripVertical className="h-4 w-4" />
          </span>
        )}

        {selectionMode && (
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(task.id)}
            aria-label={`Select ${task.title}`}
            className="h-4 w-4 rounded border-[#E9EBF0] dark:border-[#272B36] accent-[#6C63FF] cursor-pointer"
          />
        )}

        {/* Completion Checkbox */}
        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          aria-label={task.is_completed ? `Mark "${task.title}" as pending` : `Complete "${task.title}"`}
          className={`h-[18px] w-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0 ${
            task.is_completed
              ? 'bg-[#25B47E] border-[#25B47E] text-white'
              : 'border-[#858B98]/50 dark:border-[#9298A5]/50 hover:border-[#6C63FF] dark:hover:border-[#9385FF] bg-white dark:bg-[#111318]'
          }`}
        >
          {task.is_completed && <Check className="h-3 w-3 stroke-[2.8]" />}
        </button>
      </div>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="text-left min-w-0 flex-1 cursor-pointer focus-visible:outline-none"
          >
            <p
              className={`text-sm font-medium leading-snug transition-colors ${
                task.is_completed
                  ? 'line-through text-[#858B98] dark:text-[#9298A5]'
                  : 'text-[#17191F] dark:text-[#F4F5F7]'
              }`}
            >
              {task.title}
            </p>
            {task.description && (
              <p className="mt-0.5 text-xs text-[#858B98] dark:text-[#9298A5] line-clamp-1">
                {task.description}
              </p>
            )}
          </button>

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleImportant(task)}
              aria-label={task.is_important ? 'Remove from important' : 'Mark as important'}
              title={task.is_important ? 'Starred' : 'Mark important'}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                task.is_important
                  ? 'text-[#F2A541]'
                  : 'text-[#858B98]/70 sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#F2A541]'
              }`}
            >
              <Star className={`h-4 w-4 ${task.is_important ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => onDuplicate(task)}
              aria-label={`Duplicate ${task.title}`}
              title="Duplicate task"
              className="p-1.5 rounded-md text-[#858B98] sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#E9EBF0]/60 dark:hover:bg-[#272B36] transition-all cursor-pointer hidden sm:inline-flex"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit ${task.title}`}
              title="Edit task"
              className="p-1.5 rounded-md text-[#858B98] sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#E9EBF0]/60 dark:hover:bg-[#272B36] transition-all cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`Delete ${task.title}`}
              title="Delete task"
              className="p-1.5 rounded-md text-[#858B98] sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#E45B64] hover:bg-[#E45B64]/10 transition-all cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Unboxed Metadata Row (Zero-Pill Discipline) */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#858B98] dark:text-[#9298A5]">
          <span className={`inline-flex items-center gap-1 font-medium ${priorityMeta.color}`}>
            <Flag className="h-3 w-3" />
            <span>{priorityMeta.label}</span>
          </span>

          <span aria-hidden="true">·</span>

          <span className="inline-flex items-center gap-1.5 text-[#17191F]/80 dark:text-[#F4F5F7]/80">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: catColor }}
              aria-hidden="true"
            />
            <span>{task.category || 'Personal'}</span>
          </span>

          {dueDateLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-mono-tabular ${
                  overdue
                    ? 'text-[#E45B64] font-medium'
                    : approaching
                      ? 'text-[#F2A541] font-medium'
                      : ''
                }`}
              >
                <Calendar className="h-3 w-3" />
                <span>
                  {dueDateLabel}
                  {dueTimeLabel ? `, ${dueTimeLabel}` : ''}
                  {overdue ? ' (Overdue)' : ''}
                </span>
              </span>
            </>
          )}

          {task.recurrence && task.recurrence !== 'none' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 capitalize">
                <Repeat className="h-3 w-3" />
                <span>{task.recurrence}</span>
              </span>
            </>
          )}

          {task.reminder_at && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Bell className="h-3 w-3" />
                <span>Reminder</span>
              </span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
