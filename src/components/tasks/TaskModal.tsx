import React, { useEffect, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import type { Category, Priority, Recurrence, Task, TaskInput } from '../../types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: TaskInput, existingId?: string) => Promise<void>;
  onCreateCategory: (name: string, color: string) => Promise<Category>;
  categories: Category[];
  editingTask: Task | null;
  defaultDate?: string | null;
  defaultPriority?: Priority;
}

export function TaskModal({
  open,
  onClose,
  onSave,
  onCreateCategory,
  categories,
  editingTask,
  defaultDate = null,
  defaultPriority = 'medium',
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<Priority>(defaultPriority);
  const [category, setCategory] = useState('Personal');
  const [reminderAt, setReminderAt] = useState('');
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [isImportant, setIsImportant] = useState(false);

  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#6C63FF');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAddingCat(false);
    setNewCatName('');

    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || '');
      setDueDate(editingTask.due_date || '');
      setDueTime(editingTask.due_time ? editingTask.due_time.slice(0, 5) : '');
      setPriority(editingTask.priority);
      setCategory(editingTask.category || categories[0]?.name || 'Personal');
      setReminderAt(
        editingTask.reminder_at ? editingTask.reminder_at.slice(0, 16) : ''
      );
      setRecurrence(editingTask.recurrence || 'none');
      setIsImportant(editingTask.is_important);
    } else {
      setTitle('');
      setDescription('');
      setDueDate(defaultDate || '');
      setDueTime('');
      setPriority(defaultPriority);
      setCategory(categories[0]?.name || 'Personal');
      setReminderAt('');
      setRecurrence('none');
      setIsImportant(false);
    }
  }, [open, editingTask, defaultDate, defaultPriority, categories]);

  const handleQuickAddCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    try {
      const created = await onCreateCategory(trimmed, newCatColor);
      setCategory(created.name);
      setAddingCat(false);
      setNewCatName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create category.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          due_date: dueDate || null,
          due_time: dueTime || null,
          priority,
          category: category || 'Personal',
          reminder_at: reminderAt ? new Date(reminderAt).toISOString() : null,
          recurrence,
          is_important: isImportant,
        },
        editingTask?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Edit Task' : 'Create New Task'}
      subtitle={
        editingTask
          ? 'Changes sync immediately to your workspace database.'
          : 'Schedule and organize your next action item.'
      }
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[#E45B64]/30 bg-[#E45B64]/10 px-3.5 py-2.5 text-xs text-[#E45B64]"
          >
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
            Task Title <span className="text-[#E45B64]">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Finalize Q4 product roadmap presentation"
            autoFocus
            className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Add context, links, or checklist notes..."
            className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-10 px-3 rounded-lg text-sm font-mono-tabular bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Due Time
            </label>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full h-10 px-3 rounded-lg text-sm font-mono-tabular bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Priority
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36]">
              {(['low', 'medium', 'high'] as const).map((level) => {
                const active = priority === level;
                const activeColor =
                  level === 'high'
                    ? 'text-[#E45B64]'
                    : level === 'medium'
                      ? 'text-[#F2A541]'
                      : 'text-[#25B47E]';
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                      active
                        ? `bg-white dark:bg-[#1B1E25] shadow-xs ${activeColor}`
                        : 'text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7]">
                Category
              </label>
              <button
                type="button"
                onClick={() => setAddingCat((v) => !v)}
                className="text-[11px] font-medium text-[#6C63FF] dark:text-[#9385FF] hover:underline cursor-pointer inline-flex items-center gap-0.5"
              >
                <Plus className="h-3 w-3" />
                {addingCat ? 'Cancel' : 'New category'}
              </button>
            </div>

            {!addingCat ? (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={newCatColor}
                  onChange={(e) => setNewCatColor(e.target.value)}
                  aria-label="Category color"
                  className="h-10 w-10 rounded-lg border border-[#E9EBF0] dark:border-[#272B36] bg-transparent p-1 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name"
                  className="flex-1 h-10 px-2.5 rounded-lg text-xs bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7]"
                />
                <Button type="button" size="sm" onClick={handleQuickAddCategory}>
                  Add
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Optional Reminder
            </label>
            <input
              type="datetime-local"
              value={reminderAt}
              onChange={(e) => setReminderAt(e.target.value)}
              className="w-full h-10 px-3 rounded-lg text-sm font-mono-tabular bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Recurring Schedule
            </label>
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as Recurrence)}
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            >
              <option value="none">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        <div className="pt-1 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIsImportant((v) => !v)}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              isImportant
                ? 'border-[#F2A541]/40 bg-[#F2A541]/10 text-[#F2A541]'
                : 'border-[#E9EBF0] dark:border-[#272B36] text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isImportant ? 'fill-current' : ''}`} />
            <span>{isImportant ? 'Marked as Important' : 'Mark as Important'}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingTask ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
