import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ size = 'md', label = '' }) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-10 w-10',
  };

  return (
    <div className="inline-flex items-center gap-2.5">
      <Loader2 className={`${sizes[size] || sizes.md} animate-spin text-indigo-500`} />
      {label && <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</span>}
    </div>
  );
}

export function FullPageLoader({ message = 'Loading workspace...' }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div className="relative flex items-center justify-center">
        <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        </div>
      </div>
      <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-300">{message}</p>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="mt-4 h-8 w-28 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-3 h-3 w-36 rounded bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}
