import React from 'react';
import { cn, getScoreColor } from '../../lib/utils';
import { Sparkles } from 'lucide-react';

interface ScoreBadgeProps {
  score: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const ScoreBadge: React.FC<ScoreBadgeProps> = ({
  score,
  className,
  size = 'md',
  showIcon = false,
}) => {
  const color = getScoreColor(score);

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-0.5 font-semibold',
    lg: 'text-base px-3 py-1 font-bold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border font-mono tracking-tight shadow-sm',
        color.bg,
        color.text,
        color.border,
        sizeClasses[size],
        className
      )}
    >
      {showIcon && <Sparkles className="w-3.5 h-3.5 opacity-80" />}
      <span>{score}</span>
      <span className="text-[10px] opacity-60 font-sans">/100</span>
    </span>
  );
};
