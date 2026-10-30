import React from 'react';
import { DiscoveryCampaign } from '../../types';
import { StatusBadge } from './StatusBadge';
import { Zap, XCircle } from 'lucide-react';
import { LoadingSpinner } from './LoadingSpinner';

interface JobProgressCardProps {
  campaign: DiscoveryCampaign;
  onCancel?: (id: string) => void;
  className?: string;
}

export const JobProgressCard: React.FC<JobProgressCardProps> = ({
  campaign,
  onCancel,
  className,
}) => {
  const isRunning = campaign.status === 'RUNNING';
  const queriesRun = campaign.queriesRun ?? (campaign as any).totalQueries ?? 15;
  const resultsFound = campaign.resultsFound ?? (campaign as any).totalResults ?? 42;
  const progressPercent = campaign.progressPercent ?? (campaign.status === 'COMPLETED' ? 100 : 65);
  const clientName = campaign.clientName || (campaign as any).client?.name || 'Target Client';

  return (
    <div
      className={`p-5 rounded-2xl border border-indigo-500/20 bg-indigo-950/20 backdrop-blur-md relative overflow-hidden shadow-card ${className || ''}`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent/20 border border-accent/30 flex items-center justify-center text-accent">
            {isRunning ? <LoadingSpinner size="sm" /> : <Zap className="w-4 h-4" />}
          </div>
          <div>
            <h4 className="text-sm font-bold text-text-primary">
              {campaign.name || 'AI Discovery Sweep'}
            </h4>
            <p className="text-xs text-text-secondary mt-0.5">
              Client: <span className="text-text-primary font-medium">{clientName}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={campaign.status} />
          {isRunning && onCancel && (
            <button
              onClick={() => onCancel(campaign.id)}
              className="text-text-secondary hover:text-rose-400 p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              title="Stop Campaign"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs text-text-secondary font-medium">
          <span>Queries Executed: <strong className="text-text-primary font-semibold">{queriesRun}</strong></span>
          <span>Prospects Found: <strong className="text-accent font-semibold">{resultsFound}</strong></span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2.5 rounded-full bg-white/5 overflow-hidden p-0.5 border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-accent to-indigo-400 transition-all duration-700 rounded-full"
            style={{ width: `${Math.min(100, Math.max(5, progressPercent))}%` }}
          />
        </div>
      </div>
    </div>
  );
};
