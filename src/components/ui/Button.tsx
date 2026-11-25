import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C63FF] dark:focus-visible:ring-[#9385FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F8FA] dark:focus-visible:ring-offset-[#111318] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#6C63FF] hover:bg-[#5B52EE] dark:bg-[#9385FF] dark:hover:bg-[#8272F8] text-white dark:text-[#111318] shadow-xs',
    secondary:
      'bg-white dark:bg-[#1B1E25] text-[#17191F] dark:text-[#F4F5F7] border border-[#E9EBF0] dark:border-[#272B36] hover:bg-[#F7F8FA] dark:hover:bg-[#232732]',
    ghost:
      'bg-transparent text-[#858B98] dark:text-[#9298A5] hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#E9EBF0]/60 dark:hover:bg-[#232732]',
    danger:
      'bg-[#E45B64] hover:bg-[#D24A53] text-white shadow-xs',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}
