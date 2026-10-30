import React from 'react';
import { RotateCcw } from 'lucide-react';
import { cn } from '../../lib/utils';

interface FilterBarProps {
  children: React.ReactNode;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  className?: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  children,
  onReset,
  hasActiveFilters = false,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-surface/50 border border-white/5 backdrop-blur-md',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 flex-1">{children}</div>

      {hasActiveFilters && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary rounded-lg border border-white/5 hover:bg-surface transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Filters</span>
        </button>
      )}
    </div>
  );
};
