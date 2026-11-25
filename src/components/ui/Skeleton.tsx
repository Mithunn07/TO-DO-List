import React from 'react';

export function TaskListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] divide-y divide-[#E9EBF0] dark:divide-[#272B36]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse">
          <div className="h-4 w-4 rounded bg-[#E9EBF0] dark:bg-[#272B36]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/5 rounded bg-[#E9EBF0] dark:bg-[#272B36]" />
            <div className="h-3 w-1/3 rounded bg-[#F7F8FA] dark:bg-[#232732]" />
          </div>
          <div className="h-4 w-20 rounded bg-[#F7F8FA] dark:bg-[#232732]" />
        </div>
      ))}
    </div>
  );
}
