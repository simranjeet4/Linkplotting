import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Zap,
  RotateCw,
  Download,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useDiscoveryDetail, useDiscoveryCampaigns } from '../../hooks/useDiscovery';
import { useOpportunities } from '../../hooks/useOpportunities';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { MetricCard } from '../../components/ui/MetricCard';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScoreBadge } from '../../components/ui/ScoreBadge';
import { OpportunityTypeBadge } from '../../components/ui/OpportunityTypeBadge';
import { formatDate } from '../../lib/utils';

export const CampaignDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { campaign, isLoading } = useDiscoveryDetail(id);
  const { rerunCampaign } = useDiscoveryCampaigns();

  const { opportunities, isLoading: isLoadingOpps } = useOpportunities({
    clientId: campaign?.clientId,
    limit: 20,
  });

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner size="lg" text="Loading campaign results..." />
      </div>
    );
  }

  if (!campaign) {
    return (
      <EmptyState
        icon={Zap}
        title="Campaign Not Found"
        description="The discovery campaign could not be located."
        actionLabel="Back to History"
        onAction={() => navigate('/discovery/history')}
      />
    );
  }

  const executionLogs = campaign.executionLogs || [
    {
      query: `intitle:"write for us" "marketing automation"`,
      resultsCount: 28,
      status: 'SUCCESS' as const,
      timestamp: '10:42:12',
    },
    {
      query: `inurl:resources "b2b saas tools"`,
      resultsCount: 19,
      status: 'SUCCESS' as const,
      timestamp: '10:42:25',
    },
    {
      query: `site:medium.com "backlink management" "linkplotting"`,
      resultsCount: 8,
      status: 'SUCCESS' as const,
      timestamp: '10:42:41',
    },
    {
      query: `"dead link" OR "broken link" "seo analytics software"`,
      resultsCount: 14,
      status: 'SUCCESS' as const,
      timestamp: '10:42:58',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={campaign.name}
        description={`Client: ${campaign.clientName || 'General'} • Started: ${formatDate(campaign.startedAt || campaign.createdAt)}`}
        badge={<StatusBadge status={campaign.status} />}
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={() => rerunCampaign(campaign.id)}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-surface border border-white/10 hover:border-accent text-text-primary transition-all"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rerun Campaign</span>
            </button>

            <button
              onClick={() => navigate(`/opportunities?clientId=${campaign.clientId}`)}
              className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg shadow-md transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>View Harvested Prospects</span>
            </button>
          </div>
        }
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          label="Queries Executed"
          value={`${campaign.queriesRun} / ${campaign.maxQueries}`}
          icon={Zap}
          accentColor="indigo"
        />
        <MetricCard
          label="Raw Results Found"
          value={campaign.resultsFound}
          icon={Layers}
          accentColor="cyan"
        />
        <MetricCard
          label="Qualified Opportunities"
          value={campaign.newOpportunitiesCount}
          icon={CheckCircle2}
          accentColor="emerald"
        />
        <MetricCard
          label="Min Score Threshold"
          value={`${campaign.minRelevanceScore}/100`}
          icon={Clock}
          accentColor="amber"
        />
      </div>

      {/* Execution Logs Table */}
      <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
        <h3 className="text-sm font-bold text-text-primary">
          Google & Brave Dork Query Execution Log
        </h3>
        <p className="text-xs text-text-secondary">
          Audit of advanced Boolean search queries executed against live search APIs
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-text-secondary font-semibold uppercase tracking-wider">
                <th className="py-2.5 px-3">Search Operator Query</th>
                <th className="py-2.5 px-3">Yield Count</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {executionLogs.map((log, idx) => (
                <tr key={idx} className="hover:bg-surface/50 font-mono text-[11px]">
                  <td className="py-2.5 px-3 text-text-primary truncate max-w-md">
                    {log.query}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-400">
                    {log.resultsCount} links
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-sans text-[10px]">
                      {log.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-text-secondary font-sans">
                    {log.timestamp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Discovered Opportunities Preview */}
      <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              Harvested Backlink Prospects
            </h3>
            <p className="text-xs text-text-secondary">
              Qualified by LLM relevance scoring
            </p>
          </div>
          <button
            onClick={() => navigate(`/opportunities?clientId=${campaign.clientId}`)}
            className="text-xs text-accent hover:underline flex items-center gap-1 font-semibold"
          >
            <span>Open in Full Pipeline</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-white/5">
          {isLoadingOpps ? (
            <div className="py-8 flex justify-center">
              <LoadingSpinner size="md" />
            </div>
          ) : opportunities.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-secondary">
              No opportunities discovered in this run.
            </div>
          ) : (
            opportunities.slice(0, 5).map((opp) => (
              <div
                key={opp.id}
                onClick={() => navigate(`/opportunities?id=${opp.id}`)}
                className="py-3 flex items-center justify-between hover:bg-surface/50 px-2 rounded-lg cursor-pointer transition-colors"
              >
                <div className="min-w-0 pr-4">
                  <p className="text-xs font-semibold text-text-primary truncate">
                    {opp.domain}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate mt-0.5">
                    {opp.pageTitle}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <OpportunityTypeBadge type={opp.type} showIcon={false} />
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ScoreBadge score={opp.score} size="sm" />
                  <StatusBadge status={opp.status} showDot={false} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
