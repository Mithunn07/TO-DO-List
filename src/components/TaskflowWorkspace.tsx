import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../lib/dataService';
import {
  addDaysISO,
  exportTasksToCSV,
  getNextRecurrenceDate,
  getTodayISO,
  isApproachingDeadline,
  isTaskOverdue,
} from '../lib/dateUtils';
import type { Category, NavView, Task, TaskFilter, TaskInput, TaskSort } from '../types';
import { Sidebar } from './layout/Sidebar';
import { Header } from './layout/Header';
import { TaskModal } from './tasks/TaskModal';
import { PomodoroModal, type PomodoroMode } from './tasks/PomodoroModal';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { DashboardView } from './views/DashboardView';
import { TasksView } from './views/TasksView';
import { TodayView } from './views/TodayView';
import { UpcomingView } from './views/UpcomingView';
import { CalendarView } from './views/CalendarView';
import { AnalyticsView } from './views/AnalyticsView';
import { CategoriesView } from './views/CategoriesView';
import { SettingsView } from './views/SettingsView';

const PRIORITY_WEIGHT: Record<Task['priority'], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function TaskflowWorkspace() {
  const { user, profile } = useAuth();
  const { pushToast, addDeadlineNotification, sendBrowserNotification } = useToast();

  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [sort, setSort] = useState<TaskSort>('manual');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Task create/edit modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | null>(null);

  // Delete confirmations
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Pomodoro timer state
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [pomodoroMode, setPomodoroMode] = useState<PomodoroMode>('focus');
  const [pomodoroSeconds, setPomodoroSeconds] = useState(25 * 60);
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [pomodoroTaskId, setPomodoroTaskId] = useState('');

  const toastEnabled = profile?.notifications_enabled ?? true;

  const notify = useCallback(
    (
      title: string,
      message: string,
      variant: 'success' | 'info' | 'warning' | 'error' = 'success',
      notifType: 'created' | 'updated' | 'completed' | 'deleted' = 'updated'
    ) => {
      if (toastEnabled || variant === 'error') {
        pushToast({ title, message, variant }, true, notifType);
      }
    },
    [pushToast, toastEnabled]
  );

  const loadWorkspaceData = useCallback(async () => {
    if (!user) return;
    try {
      const [fetchedTasks, fetchedCategories] = await Promise.all([
        dataService.fetchTasks(user.id),
        dataService.fetchCategories(user.id),
      ]);
      setTasks(fetchedTasks);
      setCategories(fetchedCategories);
    } catch (err) {
      pushToast({
        title: 'Unable to load tasks',
        message: err instanceof Error ? err.message : 'Please refresh the page.',
        variant: 'error',
      });
    } finally {
      setLoadingData(false);
    }
  }, [user, pushToast]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Realtime sync when Supabase is active
  useEffect(() => {
    if (!user) return;
    return dataService.subscribeToRealtime(
      user.id,
      () => {
        dataService.fetchTasks(user.id).then(setTasks).catch(() => {});
      },
      () => {
        dataService.fetchCategories(user.id).then(setCategories).catch(() => {});
      }
    );
  }, [user]);

  // Upcoming deadline alerts
  useEffect(() => {
    if (profile?.deadline_alerts === false) return;
    for (const task of tasks) {
      if (isTaskOverdue(task)) {
        addDeadlineNotification(
          `deadline-overdue-${task.id}`,
          'Overdue task',
          `"${task.title}" was due on ${task.due_date}.`
        );
      } else if (isApproachingDeadline(task)) {
        addDeadlineNotification(
          `deadline-soon-${task.id}`,
          'Upcoming deadline',
          `"${task.title}" is due ${task.due_date === getTodayISO() ? 'today' : 'tomorrow'}.`
        );
      }
    }
  }, [tasks, profile?.deadline_alerts, addDeadlineNotification]);

  // Pomodoro tick
  useEffect(() => {
    if (!pomodoroRunning) return;
    const interval = setInterval(() => {
      setPomodoroSeconds((prev) => {
        if (prev <= 1) {
          setPomodoroRunning(false);
          const label =
            pomodoroMode === 'focus'
              ? 'Focus session complete! Take a short break.'
              : 'Break complete! Ready for another focus block.';
          pushToast({ title: 'Focus Timer', message: label, variant: 'success' }, true, 'updated');
          sendBrowserNotification('TASKFLOW Focus Timer', label);
          return pomodoroMode === 'focus' ? 25 * 60 : pomodoroMode === 'short' ? 5 * 60 : 15 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [pomodoroRunning, pomodoroMode, pushToast, sendBrowserNotification]);

  // Keyboard shortcuts (`n` to create task, `1`-`6` for views)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isInput || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'n') {
        e.preventDefault();
        setEditingTask(null);
        setModalDefaultDate(activeView === 'today' ? getTodayISO() : null);
        setTaskModalOpen(true);
      } else if (e.key === '1') setActiveView('dashboard');
      else if (e.key === '2') setActiveView('tasks');
      else if (e.key === '3') setActiveView('today');
      else if (e.key === '4') setActiveView('upcoming');
      else if (e.key === '5') setActiveView('calendar');
      else if (e.key === '6') setActiveView('analytics');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView]);

  // Counts for Sidebar
  const sidebarCounts = useMemo(() => {
    const todayISO = getTodayISO();
    const pending = tasks.filter((t) => !t.is_completed);
    return {
      allPending: pending.length,
      todayPending: pending.filter((t) => t.due_date === todayISO).length,
      upcomingPending: pending.filter((t) => Boolean(t.due_date)).length,
      importantPending: pending.filter((t) => t.is_important).length,
      completedTotal: tasks.filter((t) => t.is_completed).length,
    };
  }, [tasks]);

  // Filtered & sorted task list
  const applyFiltersAndSort = useCallback(
    (source: Task[], overrideFilter?: TaskFilter) => {
      const activeFilter = overrideFilter ?? filter;
      const q = searchQuery.trim().toLowerCase();

      const filtered = source.filter((task) => {
        if (q) {
          const matchesQuery =
            task.title.toLowerCase().includes(q) ||
            (task.description || '').toLowerCase().includes(q);
          if (!matchesQuery) return false;
        }

        if (categoryFilter !== 'all') {
          if ((task.category || '').toLowerCase() !== categoryFilter.toLowerCase()) {
            return false;
          }
        }

        if (activeFilter === 'pending') return !task.is_completed;
        if (activeFilter === 'completed') return task.is_completed;
        if (activeFilter === 'overdue') return isTaskOverdue(task);
        if (activeFilter === 'high') return task.priority === 'high';
        if (activeFilter === 'medium') return task.priority === 'medium';
        if (activeFilter === 'low') return task.priority === 'low';
        return true;
      });

      const sorted = [...filtered];
      if (sort === 'manual') {
        sorted.sort((a, b) => a.position - b.position);
      } else if (sort === 'newest') {
        sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
      } else if (sort === 'oldest') {
        sorted.sort((a, b) => a.created_at.localeCompare(b.created_at));
      } else if (sort === 'due_date') {
        sorted.sort((a, b) =>
          (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31')
        );
      } else if (sort === 'priority') {
        sorted.sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]);
      }

      return sorted;
    },
    [filter, searchQuery, categoryFilter, sort]
  );

  const visibleDashboardTasks = useMemo(
    () => applyFiltersAndSort(tasks),
    [tasks, applyFiltersAndSort]
  );

  const visibleCompletedTasks = useMemo(
    () => applyFiltersAndSort(tasks.filter((t) => t.is_completed), 'all'),
    [tasks, applyFiltersAndSort]
  );

  const visibleImportantTasks = useMemo(
    () => applyFiltersAndSort(tasks.filter((t) => t.is_important)),
    [tasks, applyFiltersAndSort]
  );

  // ==================== CRUD HANDLERS ====================

  const handleSaveTask = async (input: TaskInput, existingId?: string) => {
    if (!user) return;
    if (existingId) {
      const updated = await dataService.updateTask(user.id, existingId, input);
      setTasks((prev) => prev.map((t) => (t.id === existingId ? updated : t)));
      notify('Task updated', `"${updated.title}" saved.`, 'info', 'updated');
    } else {
      const created = await dataService.createTask(user.id, input);
      setTasks((prev) => [created, ...prev]);
      notify('Task created', `"${created.title}" added to your workspace.`, 'success', 'created');
    }
  };

  const handleToggleComplete = async (task: Task) => {
    if (!user) return;
    const nextCompleted = !task.is_completed;
    try {
      const updated = await dataService.updateTask(user.id, task.id, {
        is_completed: nextCompleted,
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));

      if (nextCompleted) {
        notify('Task completed', `"${task.title}" marked as done.`, 'success', 'completed');
        // Spawn next recurrence instance automatically when completing a recurring task
        if (task.recurrence && task.recurrence !== 'none') {
          const nextDate = getNextRecurrenceDate(task.due_date, task.recurrence);
          const nextTask = await dataService.createTask(user.id, {
            title: task.title,
            description: task.description,
            due_date: nextDate,
            due_time: task.due_time,
            priority: task.priority,
            category: task.category,
            is_important: task.is_important,
            recurrence: task.recurrence,
          });
          setTasks((prev) => [nextTask, ...prev]);
          notify(
            'Next recurring task scheduled',
            `Created next ${task.recurrence} occurrence for ${nextDate}.`,
            'info',
            'created'
          );
        }
      }
    } catch (err) {
      pushToast({
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Unable to update task.',
        variant: 'error',
      });
    }
  };

  const handleToggleImportant = async (task: Task) => {
    if (!user) return;
    try {
      const updated = await dataService.updateTask(user.id, task.id, {
        is_important: !task.is_important,
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      notify(
        updated.is_important ? 'Marked as important' : 'Removed from important',
        `"${task.title}" updated.`,
        'info',
        'updated'
      );
    } catch (err) {
      pushToast({
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Unable to update task.',
        variant: 'error',
      });
    }
  };

  const handleDuplicateTask = async (task: Task) => {
    if (!user) return;
    try {
      const duplicated = await dataService.createTask(user.id, {
        title: `${task.title} (Copy)`,
        description: task.description,
        due_date: task.due_date,
        due_time: task.due_time,
        priority: task.priority,
        category: task.category,
        is_important: task.is_important,
        recurrence: task.recurrence,
      });
      setTasks((prev) => [duplicated, ...prev]);
      notify('Task duplicated', `"${duplicated.title}" created.`, 'success', 'created');
    } catch (err) {
      pushToast({
        title: 'Duplicate failed',
        message: err instanceof Error ? err.message : 'Unable to duplicate task.',
        variant: 'error',
      });
    }
  };

  const confirmDeleteTask = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await dataService.deleteTask(user.id, deleteTarget.id);
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      notify('Task deleted', `"${deleteTarget.title}" removed.`, 'info', 'deleted');
      setDeleteTarget(null);
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unable to delete task.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkComplete = async () => {
    if (!user || selectedIds.size === 0) return;
    try {
      const updatedList = await dataService.bulkAction(
        user.id,
        Array.from(selectedIds),
        'complete'
      );
      setTasks(updatedList);
      notify(
        'Tasks completed',
        `${selectedIds.size} selected tasks marked completed.`,
        'success',
        'completed'
      );
      setSelectedIds(new Set());
      setSelectionMode(false);
    } catch (err) {
      pushToast({
        title: 'Bulk action failed',
        message: err instanceof Error ? err.message : 'Unable to update tasks.',
        variant: 'error',
      });
    }
  };

  const confirmBulkDelete = async () => {
    if (!user || selectedIds.size === 0) return;
    setDeleting(true);
    try {
      const count = selectedIds.size;
      const updatedList = await dataService.bulkAction(
        user.id,
        Array.from(selectedIds),
        'delete'
      );
      setTasks(updatedList);
      setSelectedIds(new Set());
      setSelectionMode(false);
      setBulkDeleteConfirmOpen(false);
      notify('Tasks deleted', `${count} selected tasks removed.`, 'info', 'deleted');
    } catch (err) {
      pushToast({
        title: 'Bulk delete failed',
        message: err instanceof Error ? err.message : 'Unable to delete selected tasks.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleReorderTasks = async (dragId: string, dropId: string) => {
    if (!user) return;
    const currentList = [...tasks];
    const dragIdx = currentList.findIndex((t) => t.id === dragId);
    const dropIdx = currentList.findIndex((t) => t.id === dropId);
    if (dragIdx === -1 || dropIdx === -1) return;

    const [moved] = currentList.splice(dragIdx, 1);
    currentList.splice(dropIdx, 0, moved);
    const reindexed = currentList.map((t, index) => ({ ...t, position: index }));
    setTasks(reindexed);

    try {
      await dataService.reorderTasks(
        user.id,
        reindexed.map((t) => t.id)
      );
    } catch {
      loadWorkspaceData();
    }
  };

  const handleCreateCategory = async (name: string, color: string): Promise<Category> => {
    if (!user) throw new Error('Not authenticated');
    const created = await dataService.createCategory(user.id, name, color);
    setCategories((prev) => [...prev, created]);
    notify('Category added', `"${created.name}" is ready to use.`, 'success', 'created');
    return created;
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!user) return;
    try {
      await dataService.deleteCategory(user.id, cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      if (categoryFilter === cat.name) setCategoryFilter('all');
      notify('Category deleted', `"${cat.name}" removed.`, 'info', 'deleted');
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unable to delete category.',
        variant: 'error',
      });
    }
  };

  const handleLoadStarterTasks = async () => {
    if (!user) return;
    const today = getTodayISO();
    const starterInputs: TaskInput[] = [
      {
        title: 'Review weekly sprint priorities',
        description: 'Align deliverables across engineering and design milestones.',
        due_date: today,
        due_time: '10:00',
        priority: 'high',
        category: 'Work',
        is_important: true,
        recurrence: 'weekly',
      },
      {
        title: 'Draft Q4 roadmap summary memo',
        description: 'Share key metrics and timeline checkpoints with stakeholders.',
        due_date: today,
        due_time: '15:30',
        priority: 'medium',
        category: 'Work',
        is_completed: true,
      },
      {
        title: '45-minute strength & mobility workout',
        description: 'Focus on core stability and evening recovery stretch.',
        due_date: addDaysISO(today, 1),
        due_time: '18:00',
        priority: 'medium',
        category: 'Fitness',
      },
      {
        title: 'Complete TypeScript concurrency notes',
        description: 'Summarize async patterns and error boundaries for team guide.',
        due_date: addDaysISO(today, 3),
        priority: 'low',
        category: 'Study',
      },
      {
        title: 'Pick up espresso beans and groceries',
        description: 'Whole bean roast, oat milk, fresh fruit, and greens.',
        due_date: addDaysISO(today, 1),
        priority: 'low',
        category: 'Shopping',
      },
      {
        title: 'Prepare monthly budget reconciliation',
        description: 'Audit recurring subscriptions and savings transfers.',
        due_date: addDaysISO(today, 8),
        priority: 'high',
        category: 'Personal',
        is_important: true,
        recurrence: 'monthly',
      },
    ];

    try {
      const created = await Promise.all(
        starterInputs.map((item) => dataService.createTask(user.id, item))
      );
      setTasks((prev) => [...created, ...prev]);
      notify('Starter tasks added', '6 sample tasks saved to your database.', 'success', 'created');
    } catch (err) {
      pushToast({
        title: 'Failed to add starter tasks',
        message: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  const openCreateModal = (defaultDate: string | null = null) => {
    setEditingTask(null);
    setModalDefaultDate(defaultDate);
    setTaskModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setModalDefaultDate(null);
    setTaskModalOpen(true);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const pomodoroTimeText = `${String(Math.floor(pomodoroSeconds / 60)).padStart(2, '0')}:${String(
    pomodoroSeconds % 60
  ).padStart(2, '0')}`;

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] dark:bg-[#111318] text-[#17191F] dark:text-[#F4F5F7]">
      <Sidebar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          setSelectedIds(new Set());
          setSelectionMode(false);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        counts={sidebarCounts}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            if (
              val.trim() &&
              !['dashboard', 'tasks', 'completed', 'important'].includes(activeView)
            ) {
              setActiveView('tasks');
            }
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCreateTask={() => openCreateModal(activeView === 'today' ? getTodayISO() : null)}
          onOpenPomodoro={() => setPomodoroOpen(true)}
          pomodoroRunning={pomodoroRunning}
          pomodoroTimeText={pomodoroTimeText}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'dashboard' && (
                <DashboardView
                  tasks={tasks}
                  filteredTasks={visibleDashboardTasks}
                  categories={categories}
                  loading={loadingData}
                  filter={filter}
                  onFilterChange={setFilter}
                  sort={sort}
                  onSortChange={setSort}
                  categoryFilter={categoryFilter}
                  onCategoryFilterChange={setCategoryFilter}
                  selectionMode={selectionMode}
                  onToggleSelectionMode={() => {
                    setSelectionMode((v) => !v);
                    setSelectedIds(new Set());
                  }}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelect}
                  onSelectAllVisible={() =>
                    setSelectedIds(new Set(visibleDashboardTasks.map((t) => t.id)))
                  }
                  onClearSelection={() => setSelectedIds(new Set())}
                  onBulkComplete={handleBulkComplete}
                  onBulkDelete={() => setBulkDeleteConfirmOpen(true)}
                  onExportCSV={() => exportTasksToCSV(visibleDashboardTasks)}
                  onToggleComplete={handleToggleComplete}
                  onToggleImportant={handleToggleImportant}
                  onEditTask={openEditModal}
                  onDuplicateTask={handleDuplicateTask}
                  onDeleteTask={setDeleteTarget}
                  onOpenCreateTask={() => openCreateModal(null)}
                  onLoadStarterTasks={handleLoadStarterTasks}
                  onReorderTasks={handleReorderTasks}
                  onNavigateView={(view) => setActiveView(view)}
                />
              )}

              {activeView === 'tasks' && (
                <TasksView
                  title="My Tasks"
                  subtitle="Filter, sort, reorder, and manage every task in your workspace."
                  tasks={visibleDashboardTasks}
                  categories={categories}
                  loading={loadingData}
                  filter={filter}
                  onFilterChange={setFilter}
                  sort={sort}
                  onSortChange={setSort}
                  categoryFilter={categoryFilter}
                  onCategoryFilterChange={setCategoryFilter}
                  selectionMode={selectionMode}
                  onToggleSelectionMode={() => {
                    setSelectionMode((v) => !v);
                    setSelectedIds(new Set());
                  }}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelect}
                  onSelectAllVisible={() =>
                    setSelectedIds(new Set(visibleDashboardTasks.map((t) => t.id)))
                  }
                  onClearSelection={() => setSelectedIds(new Set())}
                  onBulkComplete={handleBulkComplete}
                  onBulkDelete={() => setBulkDeleteConfirmOpen(true)}
                  onExportCSV={() => exportTasksToCSV(visibleDashboardTasks)}
                  onToggleComplete={handleToggleComplete}
                  onToggleImportant={handleToggleImportant}
                  onEditTask={openEditModal}
                  onDuplicateTask={handleDuplicateTask}
                  onDeleteTask={setDeleteTarget}
                  onOpenCreateTask={() => openCreateModal(null)}
                  onReorderTasks={handleReorderTasks}
                />
              )}

              {activeView === 'today' && (
                <TodayView
                  tasks={tasks}
                  categories={categories}
                  onToggleComplete={handleToggleComplete}
                  onToggleImportant={handleToggleImportant}
                  onEditTask={openEditModal}
                  onDuplicateTask={handleDuplicateTask}
                  onDeleteTask={setDeleteTarget}
                  onCreateTodayTask={() => openCreateModal(getTodayISO())}
                />
              )}

              {activeView === 'upcoming' && (
                <UpcomingView
                  tasks={tasks}
                  categories={categories}
                  onToggleComplete={handleToggleComplete}
                  onToggleImportant={handleToggleImportant}
                  onEditTask={openEditModal}
                  onDuplicateTask={handleDuplicateTask}
                  onDeleteTask={setDeleteTarget}
                  onOpenCreateTask={(date) => openCreateModal(date || null)}
                />
              )}

              {activeView === 'calendar' && (
                <CalendarView
                  tasks={tasks}
                  categories={categories}
                  onToggleComplete={handleToggleComplete}
                  onToggleImportant={handleToggleImportant}
                  onEditTask={openEditModal}
                  onDuplicateTask={handleDuplicateTask}
                  onDeleteTask={setDeleteTarget}
                  onCreateTaskForDate={(dateISO) => openCreateModal(dateISO)}
                />
              )}

              {activeView === 'analytics' && (
                <AnalyticsView
                  tasks={tasks}
                  categories={categories}
                  onOpenCreateTask={() => openCreateModal(null)}
                />
              )}

              {activeView === 'completed' && (
                <TasksView
                  title="Completed Tasks"
                  subtitle="Review everything you have accomplished."
                  tasks={visibleCompletedTasks}
                  categories={categories}
                  loading={loadingData}
                  filter={filter}
                  onFilterChange={setFilter}
                  sort={sort}
                  onSortChange={setSort}
                  categoryFilter={categoryFilter}
                  onCategoryFilterChange={setCategoryFilter}
                  selectionMode={selectionMode}
                  onToggleSelectionMode={() => {
                    setSelectionMode((v) => !v);
                    setSelectedIds(new Set());
                  }}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelect}
                  onSelectAllVisible={() =>
                    setSelectedIds(new Set(visibleCompletedTasks.map((t) => t.id)))
                  }
                  onClearSelection={() => setSelectedIds(new Set())}
                  onBulkComplete={handleBulkComplete}
                  onBulkDelete={() => setBulkDeleteConfirmOpen(true)}
                  onExportCSV={() => exportTasksToCSV(visibleCompletedTasks)}
                  onToggleComplete={handleToggleComplete}
                  onToggleImportant={handleToggleImportant}
                  onEditTask={openEditModal}
                  onDuplicateTask={handleDuplicateTask}
                  onDeleteTask={setDeleteTarget}
                  onOpenCreateTask={() => openCreateModal(null)}
                  onReorderTasks={handleReorderTasks}
                  hideStatusFilters
                  emptyTitle="No completed tasks yet"
                  emptyDescription="Check off tasks as you finish them to build your completion history."
                />
              )}

              {activeView === 'important' && (
                <TasksView
                  title="Important & Starred"
                  subtitle="High-focus items you flagged with a star."
                  tasks={visibleImportantTasks}
                  categories={categories}
                  loading={loadingData}
                  filter={filter}
                  onFilterChange={setFilter}
                  sort={sort}
                  onSortChange={setSort}
                  categoryFilter={categoryFilter}
                  onCategoryFilterChange={setCategoryFilter}
                  selectionMode={selectionMode}
                  onToggleSelectionMode={() => {
                    setSelectionMode((v) => !v);
                    setSelectedIds(new Set());
                  }}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelect}
                  onSelectAllVisible={() =>
                    setSelectedIds(new Set(visibleImportantTasks.map((t) => t.id)))
                  }
                  onClearSelection={() => setSelectedIds(new Set())}
                  onBulkComplete={handleBulkComplete}
                  onBulkDelete={() => setBulkDeleteConfirmOpen(true)}
                  onExportCSV={() => exportTasksToCSV(visibleImportantTasks)}
                  onToggleComplete={handleToggleComplete}
                  onToggleImportant={handleToggleImportant}
                  onEditTask={openEditModal}
                  onDuplicateTask={handleDuplicateTask}
                  onDeleteTask={setDeleteTarget}
                  onOpenCreateTask={() => openCreateModal(null)}
                  onReorderTasks={handleReorderTasks}
                  emptyTitle="No starred tasks"
                  emptyDescription="Click the star icon on any task to highlight it in your Important list."
                />
              )}

              {activeView === 'categories' && (
                <CategoriesView
                  categories={categories}
                  tasks={tasks}
                  onCreateCategory={handleCreateCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onOpenCategoryTasks={(catName) => {
                    setCategoryFilter(catName);
                    setFilter('all');
                    setActiveView('tasks');
                  }}
                />
              )}

              {activeView === 'settings' && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Create / Edit Task Modal */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        onCreateCategory={handleCreateCategory}
        categories={categories}
        editingTask={editingTask}
        defaultDate={modalDefaultDate}
        defaultPriority={profile?.default_priority || 'medium'}
      />

      {/* Pomodoro Focus Timer Modal */}
      <PomodoroModal
        open={pomodoroOpen}
        onClose={() => setPomodoroOpen(false)}
        mode={pomodoroMode}
        secondsLeft={pomodoroSeconds}
        running={pomodoroRunning}
        linkedTaskId={pomodoroTaskId}
        pendingTasks={tasks.filter((t) => !t.is_completed)}
        onSwitchMode={(nextMode) => {
          setPomodoroRunning(false);
          setPomodoroMode(nextMode);
          setPomodoroSeconds(
            nextMode === 'focus' ? 25 * 60 : nextMode === 'short' ? 5 * 60 : 15 * 60
          );
        }}
        onToggleRun={() => setPomodoroRunning((r) => !r)}
        onReset={() => {
          setPomodoroRunning(false);
          setPomodoroSeconds(
            pomodoroMode === 'focus' ? 25 * 60 : pomodoroMode === 'short' ? 5 * 60 : 15 * 60
          );
        }}
        onLinkTask={setPomodoroTaskId}
      />

      {/* Single Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteTask}
        title="Delete task?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Task"
        loading={deleting}
      />

      {/* Bulk Delete Confirmation */}
      <ConfirmDialog
        open={bulkDeleteConfirmOpen}
        onClose={() => setBulkDeleteConfirmOpen(false)}
        onConfirm={confirmBulkDelete}
        title={`Delete ${selectedIds.size} selected tasks?`}
        message="This will permanently remove all selected tasks from your workspace."
        confirmLabel="Delete Selected"
        loading={deleting}
      />
    </div>
  );
}
