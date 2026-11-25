import React, { useState } from 'react';
import { CheckSquare, Plus } from 'lucide-react';
import { emptyDeskUrl } from '../../lib/assets';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  compact = false,
}: EmptyStateProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] ${
        compact ? 'py-10 px-6' : 'py-14 px-6'
      }`}
    >
      {!compact && (
        <div className="mb-5 w-44 h-32 rounded-lg overflow-hidden border border-[#E9EBF0] dark:border-[#272B36] bg-[#F7F8FA] dark:bg-[#14171D] flex items-center justify-center">
          {!imgFailed ? (
            <img
              src={emptyDeskUrl}
              alt="Clean studio workspace desk"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <CheckSquare className="h-8 w-8 text-[#6C63FF] dark:text-[#9385FF]" />
          )}
        </div>
      )}

      <h3 className="text-base font-semibold text-[#17191F] dark:text-[#F4F5F7] text-balance">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#858B98] dark:text-[#9298A5] leading-relaxed">
        {description}
      </p>

      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button onClick={onAction} size="md">
              <Plus className="h-4 w-4" />
              {actionLabel}
            </Button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Button variant="secondary" onClick={onSecondaryAction} size="md">
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
