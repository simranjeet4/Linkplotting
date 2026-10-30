import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn, formatNumber } from '../../lib/utils';

interface MetricCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
    label?: string;
  };
  description?: string;
  className?: string;
  isLoading?: boolean;
  accentColor?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  icon: Icon,
  trend,
  description,
  className,
  isLoading = false,
  accentColor = 'indigo',
}) => {
  const accentStyles = {
    indigo: {
      iconBg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      glow: 'hover:border-indigo-500/30',
    },
    emerald: {
      iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      glow: 'hover:border-emerald-500/30',
    },
    amber: {
      iconBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      glow: 'hover:border-amber-500/30',
    },
    rose: {
      iconBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      glow: 'hover:border-rose-500/30',
    },
    cyan: {
      iconBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      glow: 'hover:border-cyan-500/30',
    },
  }[accentColor];

  if (isLoading) {
    return (
      <div className="bg-surface-card rounded-xl p-5 border border-white/5 animate-pulse">
        <div className="flex items-center justify-between mb-3">
          <div className="h-4 w-24 bg-white/5 rounded" />
          <div className="w-9 h-9 bg-white/5 rounded-lg" />
        </div>
        <div className="h-8 w-16 bg-white/10 rounded mb-2" />
        <div className="h-3 w-32 bg-white/5 rounded" />
      </div>
    );
  }

  const displayValue = typeof value === 'number' ? formatNumber(value) : value;

  return (
    <div
      className={cn(
        'group bg-surface-card rounded-xl p-5 border border-white/5 hover:border-white/10 transition-all duration-200 shadow-card relative overflow-hidden',
        accentStyles.glow,
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-text-secondary">
          {label}
        </span>
        <div
          className={cn(
            'w-9 h-9 rounded-lg flex items-center justify-center border transition-transform group-hover:scale-105',
            accentStyles.iconBg
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-bold tracking-tight text-text-primary">
          {displayValue}
        </span>

        {trend && (
          <div
            className={cn(
              'flex items-center text-xs font-semibold px-1.5 py-0.5 rounded',
              trend.isPositive
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-rose-500/10 text-rose-400'
            )}
          >
            {trend.isPositive ? (
              <TrendingUp className="w-3 h-3 mr-0.5" />
            ) : (
              <TrendingDown className="w-3 h-3 mr-0.5" />
            )}
            {Math.abs(trend.value)}%
          </div>
        )}
      </div>

      {(description || trend?.label) && (
        <p className="mt-1 text-xs text-text-secondary truncate">
          {trend?.label || description}
        </p>
      )}
    </div>
  );
};
