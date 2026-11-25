import React from 'react';
import { CheckCheck, CheckSquare, Download, Trash2 } from 'lucide-react';
import type { Category, TaskFilter, TaskSort } from '../../types';
import { Button } from '../ui/Button';

interface TaskListToolbarProps {
  filter: TaskFilter;
  onFilterChange: (filter: TaskFilter) => void;
  sort: TaskSort;
  onSortChange: (sort: TaskSort) => void;
  categoryFilter: string;
  onCategoryFilterChange: (category: string) => void;
  categories: Category[];
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  selectedCount: number;
  totalVisibleCount: number;
  onSelectAllVisible: () => void;
  onClearSelection: () => void;
  onBulkComplete: () => void;
  onBulkDelete: () => void;
  onExportCSV: () => void;
  hideStatusFilters?: boolean;
}

const FILTER_OPTIONS: Array<{ id: TaskFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'completed', label: 'Completed' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

export function TaskListToolbar({
  filter,
  onFilterChange,
  sort,
  onSortChange,
  categoryFilter,
  onCategoryFilterChange,
  categories,
  selectionMode,
  onToggleSelectionMode,
  selectedCount,
  totalVisibleCount,
  onSelectAllVisible,
  onClearSelection,
  onBulkComplete,
  onBulkDelete,
  onExportCSV,
  hideStatusFilters = false,
}: TaskListToolbarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Interactive segmented filter bar */}
        {!hideStatusFilters && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E9EBF0]/60 dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] overflow-x-auto">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onFilterChange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === opt.id
                    ? 'bg-white dark:bg-[#262A35] text-[#17191F] dark:text-[#F4F5F7] shadow-xs'
                    : 'text-[#858B98] dark:text-[#9298A5] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Right controls: Category, Sort, Select, Export */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            aria-label="Filter by category"
            className="h-9 px-3 rounded-lg text-xs font-medium bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF] cursor-pointer"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as TaskSort)}
            aria-label="Sort tasks"
            className="h-9 px-3 rounded-lg text-xs font-medium bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF] cursor-pointer"
          >
            <option value="manual">Manual order</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="due_date">Due date</option>
            <option value="priority">Priority</option>
          </select>

          <Button
            type="button"
            variant={selectionMode ? 'primary' : 'secondary'}
            size="sm"
            onClick={onToggleSelectionMode}
            className="h-9"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span>{selectionMode ? 'Done selecting' : 'Select'}</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onExportCSV}
            disabled={totalVisibleCount === 0}
            className="h-9"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
        </div>
      </div>

      {/* Bulk actions bar */}
      {selectionMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-white dark:bg-[#1B1E25] border border-[#6C63FF]/30 dark:border-[#9385FF]/30">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-[#17191F] dark:text-[#F4F5F7] font-mono-tabular">
              {selectedCount} selected
            </span>
            <button
              type="button"
              onClick={selectedCount === totalVisibleCount ? onClearSelection : onSelectAllVisible}
              className="text-[#6C63FF] dark:text-[#9385FF] hover:underline cursor-pointer"
            >
              {selectedCount === totalVisibleCount && totalVisibleCount > 0
                ? 'Deselect all'
                : 'Select all visible'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={selectedCount === 0}
              onClick={onBulkComplete}
            >
              <CheckCheck className="h-3.5 w-3.5 text-[#25B47E]" />
              <span>Mark completed</span>
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={selectedCount === 0}
              onClick={onBulkDelete}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
