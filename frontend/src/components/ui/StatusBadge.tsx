import React from 'react';
import { cn, getStatusBadgeConfig } from '../../lib/utils';
import { OpportunityStatus, BacklinkStatus, JobStatus, CampaignStatus } from '../../types';

interface StatusBadgeProps {
  status: OpportunityStatus | BacklinkStatus | JobStatus | CampaignStatus | string;
  className?: string;
  showDot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  className,
  showDot = true,
}) => {
  const { label, className: badgeClasses } = getStatusBadgeConfig(status);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border backdrop-blur-sm transition-colors',
        badgeClasses,
        className
      )}
    >
      {showDot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full',
            status === 'RUNNING' ? 'animate-ping bg-indigo-400' : 'bg-current opacity-80'
          )}
        />
      )}
      {label}
    </span>
  );
};
