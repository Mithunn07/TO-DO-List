import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Plus } from 'lucide-react';
import type { Category, Task, TaskFilter, TaskSort } from '../../types';
import { TaskItem } from '../tasks/TaskItem';
import { TaskListToolbar } from '../tasks/TaskListToolbar';
import { EmptyState } from '../ui/EmptyState';
import { TaskListSkeleton } from '../ui/Skeleton';
import { Button } from '../ui/Button';

interface TasksViewProps {
  title: string;
  subtitle: string;
  tasks: Task[];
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
  onReorderTasks: (dragId: string, dropId: string) => void;
  hideStatusFilters?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function TasksView({
  title,
  subtitle,
  tasks,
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
  onReorderTasks,
  hideStatusFilters = false,
  emptyTitle = 'No tasks found',
  emptyDescription = 'Create a task or adjust your active filters.',
}: TasksViewProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">{title}</h2>
          <p className="text-xs text-[#858B98] dark:text-[#9298A5]">{subtitle}</p>
        </div>

        <Button type="button" onClick={onOpenCreateTask}>
          <Plus className="h-4 w-4" />
          <span>Add Task</span>
        </Button>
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
        totalVisibleCount={tasks.length}
        onSelectAllVisible={onSelectAllVisible}
        onClearSelection={onClearSelection}
        onBulkComplete={onBulkComplete}
        onBulkDelete={onBulkDelete}
        onExportCSV={onExportCSV}
        hideStatusFilters={hideStatusFilters}
      />

      {loading ? (
        <TaskListSkeleton rows={6} />
      ) : tasks.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          actionLabel="Create Task"
          onAction={onOpenCreateTask}
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] divide-y divide-[#E9EBF0] dark:divide-[#272B36] overflow-hidden">
          <AnimatePresence initial={false}>
            {tasks.map((task) => (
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
    </div>
  );
}
