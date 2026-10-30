import React from 'react';
import { X, CheckCircle2, XCircle, Download } from 'lucide-react';
import { cn } from '../../lib/utils';

interface BulkActionBarProps {
  selectedCount: number;
  onClear: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onExport?: () => void;
  extraActions?: React.ReactNode;
  className?: string;
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedCount,
  onClear,
  onApprove,
  onReject,
  onExport,
  extraActions,
  className,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div
      className={cn(
        'fixed bottom-8 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-5 py-3 rounded-2xl bg-surface-card/95 border border-white/15 backdrop-blur-xl shadow-2xl animate-in slide-in-from-bottom-5 duration-200',
        className
      )}
    >
      <div className="flex items-center gap-2 pr-3 border-r border-white/10">
        <span className="w-5 h-5 rounded-full bg-accent text-white text-[11px] font-bold flex items-center justify-center">
          {selectedCount}
        </span>
        <span className="text-xs font-medium text-text-primary">Selected</span>
        <button
          type="button"
          onClick={onClear}
          className="text-text-secondary hover:text-text-primary ml-1 p-0.5 rounded transition-colors"
          title="Deselect all"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        {onApprove && (
          <button
            type="button"
            onClick={onApprove}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 transition-all"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Approve Selected</span>
          </button>
        )}

        {onReject && (
          <button
            type="button"
            onClick={onReject}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 transition-all"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Reject Selected</span>
          </button>
        )}

        {onExport && (
          <button
            type="button"
            onClick={onExport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-surface hover:bg-surface-hover text-text-primary border border-white/10 transition-all"
          >
            <Download className="w-3.5 h-3.5 text-text-secondary" />
            <span>Export CSV</span>
          </button>
        )}

        {extraActions}
      </div>
    </div>
  );
};
