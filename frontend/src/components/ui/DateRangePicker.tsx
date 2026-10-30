import React, { useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

interface DateRangePickerProps {
  startDate?: string;
  endDate?: string;
  onChange: (start: string, end: string) => void;
  className?: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  startDate = '',
  endDate = '',
  onChange,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const setPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    onChange(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
    setIsOpen(false);
  };

  const clear = () => {
    onChange('', '');
    setIsOpen(false);
  };

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg bg-surface border border-white/10 hover:border-white/20 text-text-primary transition-colors"
      >
        <CalendarIcon className="w-3.5 h-3.5 text-text-secondary" />
        <span>
          {startDate && endDate ? `${startDate} to ${endDate}` : 'Filter by Date'}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 rounded-xl bg-surface-card border border-white/10 shadow-2xl p-4 z-50 animate-in fade-in-50">
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button
              type="button"
              onClick={() => setPreset(7)}
              className="px-2 py-1.5 text-xs rounded bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary"
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => setPreset(30)}
              className="px-2 py-1.5 text-xs rounded bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary"
            >
              Last 30 Days
            </button>
            <button
              type="button"
              onClick={() => setPreset(90)}
              className="px-2 py-1.5 text-xs rounded bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary"
            >
              Last 90 Days
            </button>
            <button
              type="button"
              onClick={clear}
              className="px-2 py-1.5 text-xs rounded bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary"
            >
              All Time
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/5">
            <div>
              <label className="text-[11px] text-text-secondary block mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => onChange(e.target.value, endDate)}
                className="w-full px-2 py-1.5 text-xs bg-surface border border-white/10 rounded text-text-primary"
              />
            </div>
            <div>
              <label className="text-[11px] text-text-secondary block mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => onChange(startDate, e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-surface border border-white/10 rounded text-text-primary"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
