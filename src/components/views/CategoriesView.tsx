import React, { useState } from 'react';
import { ArrowRight, FolderKanban, Plus, Trash2 } from 'lucide-react';
import type { Category, Task } from '../../types';
import { Button } from '../ui/Button';

interface CategoriesViewProps {
  categories: Category[];
  tasks: Task[];
  onCreateCategory: (name: string, color: string) => Promise<Category>;
  onDeleteCategory: (category: Category) => Promise<void>;
  onOpenCategoryTasks: (categoryName: string) => void;
}

const PRESET_COLORS = ['#6C63FF', '#25B47E', '#F2A541', '#E45B64', '#3B82F6', '#EC4899', '#14B8A6'];

export function CategoriesView({
  categories,
  tasks,
  onCreateCategory,
  onDeleteCategory,
  onOpenCategoryTasks,
}: CategoriesViewProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6C63FF');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a category name.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateCategory(trimmed, color);
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#9385FF]">
          <FolderKanban className="h-4 w-4" />
          <span>Organization</span>
        </div>
        <h2 className="mt-0.5 text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">
          Categories
        </h2>
        <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
          Group tasks across Work, Personal, Study, Fitness, Shopping, or your own custom categories.
        </p>
      </div>

      {/* Create New Category Form */}
      <form
        onSubmit={handleSubmit}
        className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              New Category Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Side Project, Finance, Reading"
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Color Marker
            </label>
            <div className="flex items-center gap-1.5 h-10">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Select color ${c}`}
                  className={`h-6 w-6 rounded-full transition-transform cursor-pointer ${
                    color === c ? 'ring-2 ring-offset-2 ring-[#17191F] dark:ring-[#F4F5F7] scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                aria-label="Custom color"
                className="h-7 w-7 rounded border border-[#E9EBF0] dark:border-[#272B36] bg-transparent cursor-pointer ml-1"
              />
            </div>
          </div>

          <Button type="submit" loading={submitting}>
            <Plus className="h-4 w-4" />
            <span>Add Category</span>
          </Button>
        </div>

        {error && <p className="text-xs text-[#E45B64]">{error}</p>}
      </form>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const catTasks = tasks.filter(
            (t) => (t.category || '').toLowerCase() === cat.name.toLowerCase()
          );
          const completed = catTasks.filter((t) => t.is_completed).length;
          const pending = catTasks.length - completed;

          return (
            <div
              key={cat.id}
              className="p-5 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7] truncate">
                    {cat.name}
                  </h3>
                </div>

                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat)}
                    aria-label={`Delete category ${cat.name}`}
                    className="p-1.5 rounded-md text-[#858B98] hover:text-[#E45B64] hover:bg-[#E45B64]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#E9EBF0] dark:border-[#272B36] text-xs">
                <span className="text-[#858B98] dark:text-[#9298A5] font-mono-tabular">
                  {pending} pending · {completed} done
                </span>
                <button
                  type="button"
                  onClick={() => onOpenCategoryTasks(cat.name)}
                  className="inline-flex items-center gap-1 font-medium text-[#6C63FF] dark:text-[#9385FF] hover:underline cursor-pointer"
                >
                  <span>View</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
