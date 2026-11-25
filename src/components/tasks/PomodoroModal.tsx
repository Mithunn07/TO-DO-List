import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { Task } from '../../types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

export type PomodoroMode = 'focus' | 'short' | 'long';

interface PomodoroModalProps {
  open: boolean;
  onClose: () => void;
  mode: PomodoroMode;
  secondsLeft: number;
  running: boolean;
  linkedTaskId: string;
  pendingTasks: Task[];
  onSwitchMode: (mode: PomodoroMode) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onLinkTask: (id: string) => void;
}

export function PomodoroModal({
  open,
  onClose,
  mode,
  secondsLeft,
  running,
  linkedTaskId,
  pendingTasks,
  onSwitchMode,
  onToggleRun,
  onReset,
  onLinkTask,
}: PomodoroModalProps) {
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const totalSeconds = mode === 'focus' ? 25 * 60 : mode === 'short' ? 5 * 60 : 15 * 60;
  const progress = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Focus Timer"
      subtitle="Stay locked in on a single task with structured intervals."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36]">
          {(
            [
              { id: 'focus', label: 'Focus 25m' },
              { id: 'short', label: 'Short 5m' },
              { id: 'long', label: 'Long 15m' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSwitchMode(item.id)}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === item.id
                  ? 'bg-white dark:bg-[#1B1E25] text-[#17191F] dark:text-[#F4F5F7] shadow-xs'
                  : 'text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="py-6 text-center rounded-xl bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36]">
          <div className="text-5xl font-semibold font-mono-tabular tracking-tight text-[#17191F] dark:text-[#F4F5F7]">
            {mins}:{secs}
          </div>
          <div className="mt-4 mx-auto max-w-[220px] h-1.5 rounded-full bg-[#E9EBF0] dark:bg-[#272B36] overflow-hidden">
            <div
              className="h-full bg-[#6C63FF] dark:bg-[#9385FF] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
            Focus Task (optional)
          </label>
          <select
            value={linkedTaskId}
            onChange={(e) => onLinkTask(e.target.value)}
            className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
          >
            <option value="">No task linked</option>
            {pendingTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button type="button" onClick={onToggleRun} size="lg" className="min-w-32">
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{running ? 'Pause' : 'Start Focus'}</span>
          </Button>
          <Button type="button" variant="secondary" size="lg" onClick={onReset}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
