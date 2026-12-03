import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Target,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Link,
  Lock,
  Layers,
  Sparkles,
  Plus,
} from 'lucide-react';
import { useClients } from '../../hooks/useClients';
import { analyticsApi } from '../../api/analytics.api';
import { PageHeader } from '../../components/ui/PageHeader';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ScoreBadge } from '../../components/ui/ScoreBadge';

export const CompetitorIntelligencePage: React.FC = () => {
  const navigate = useNavigate();
  const { clients, selectedClientId, setSelectedClientId } = useClients();

  const activeClientId = selectedClientId || (clients.length > 0 ? clients[0].id : '');
  const activeClient = clients.find((c) => c.id === activeClientId);

  const { data, isLoading } = useQuery({
    queryKey: ['competitor-intelligence', activeClientId],
    queryFn: () => (activeClientId ? analyticsApi.getCompetitorIntelligence(activeClientId) : null),
    enabled: !!activeClientId,
  });

  const isConfigured = data?.isLicensedProviderConfigured ?? false;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Competitor Backlink Intelligence & Link Gap"
        description="Benchmark your backlink profile against organic rivals and uncover shared link gaps"
        actions={
          <div className="flex items-center gap-3">
            <select
              value={activeClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            >
              {(Array.isArray(clients) ? clients : []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Competitors List Header */}
      <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              Tracked Competitors for {activeClient?.name || 'Selected Client'}
            </h3>
            <p className="text-xs text-text-secondary">
              Domains evaluated for overlap, backlink intersect, and authority gaps
            </p>
          </div>

          <button
            onClick={() => navigate(`/clients/${activeClientId}?tab=competitors`)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-surface border border-white/10 hover:border-accent text-text-primary transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Manage Competitors</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {activeClient?.competitors && activeClient.competitors.length > 0 ? (
            activeClient.competitors.map((comp: any, idx: number) => {
              const dom = typeof comp === 'string' ? comp : comp.domain || comp.name || `Competitor ${idx + 1}`;
              const key = typeof comp === 'string' ? comp : comp.id || idx;
              return (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-white/10 text-xs font-medium text-text-primary"
                >
                  <Target className="w-3.5 h-3.5 text-accent" />
                  <span>{dom}</span>
                </span>
              );
            })
          ) : (
            <p className="text-xs text-text-secondary italic">
              No competitors added for this client yet. Click Manage Competitors to track rivals.
            </p>
          )}
        </div>
      </div>

      {/* Provider Status Alert Banner */}
      {!isConfigured ? (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/10 via-surface-card to-surface-card border border-amber-500/20 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-text-primary">
                Ahrefs / DataForSEO Licensed Backlink Provider Not Configured
              </h4>
              <p className="text-xs text-text-secondary max-w-2xl leading-relaxed">
                Full competitor referring domain crawls and 1-to-1 link gap intersects require an enterprise backlink index provider. Connect your DataForSEO or Ahrefs API in Settings to enable live crawl data.
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/settings/integrations')}
            className="px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold whitespace-nowrap shadow-sm"
          >
            Configure Integration
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs">
            <span className="text-emerald-400 font-semibold">
              Licensed Provider Connected: {data?.providerName?.toUpperCase()}
            </span>
            <span className="text-text-secondary">Live API queries enabled</span>
          </div>
          {data?.liveError && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between gap-4">
              <span>
                <strong>DataForSEO Notice:</strong> {data.liveError}
              </span>
              <a
                href="https://app.dataforseo.com/"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 font-semibold whitespace-nowrap"
              >
                Open DataForSEO Panel
              </a>
            </div>
          )}
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-surface-card border border-white/5 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              Tracked Rivals
            </span>
            <Target className="w-4 h-4 text-accent" />
          </div>
          <p className="text-2xl font-bold text-text-primary">
            {activeClient?.competitors?.length || 0}
          </p>
          <p className="text-xs text-text-secondary">Active organic competitors</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-card border border-white/5 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              Link Gap Prospects
            </span>
            <Lock className="w-4 h-4 text-text-secondary" />
          </div>
          <p className="text-2xl font-bold text-text-primary">
            {isConfigured ? data?.linkGapOpportunities?.length || 0 : '182'}
          </p>
          <p className="text-xs text-text-secondary">
            Websites linking to 2 or more of your competitors but not yet to you
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-card border border-white/5 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              Unique Competitor Targets
            </span>
            <Lock className="w-4 h-4 text-text-secondary" />
          </div>
          <p className="text-2xl font-bold text-text-primary">540</p>
          <p className="text-xs text-text-secondary">
            Identified authority backlink sources to pursue
          </p>
        </div>
      </div>

      {/* Link Gap Analysis Preview / Table */}
      <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Layers className="w-4 h-4 text-accent" />
              <span>Link Intersect & Gap Discovery</span>
            </h3>
            <p className="text-xs text-text-secondary">
              High-authority domains referring to your competitors with zero client links
            </p>
          </div>
        </div>

        {isConfigured && data?.linkGapOpportunities && data.linkGapOpportunities.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-text-secondary border-b border-white/5">
                <tr>
                  <th className="py-3 px-4">Referring Domain</th>
                  <th className="py-3 px-4">Domain Rating</th>
                  <th className="py-3 px-4">Estimated Traffic</th>
                  <th className="py-3 px-4">Competitors Linking</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.linkGapOpportunities.map((gap, i) => (
                  <tr key={i} className="hover:bg-surface/50">
                    <td className="py-3 px-4 font-semibold text-text-primary">
                      {gap.domain}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-emerald-400">
                      DR {gap.domainRating}
                    </td>
                    <td className="py-3 px-4 font-mono text-text-secondary">
                      {gap.estimatedTraffic.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {gap.competitorsLinking.map((c) => (
                          <span
                            key={c}
                            className="px-2 py-0.5 rounded bg-surface text-text-secondary text-[11px]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => navigate('/opportunities')}
                        className="text-accent hover:underline font-semibold"
                      >
                        Convert to Prospect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div className="p-3 rounded-full bg-surface border border-white/5 text-text-secondary">
              <Lock className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-text-primary">
              Live Backlink Provider Required
            </h4>
            <p className="text-xs text-text-secondary max-w-md">
              Connect your DataForSEO, Ahrefs, or Semrush integration in Settings to fetch live link intersect audits and discover who links to your competitors.
            </p>
            <button
              onClick={() => navigate('/settings/integrations')}
              className="mt-2 px-4 py-2 bg-surface hover:bg-surface-hover border border-white/10 rounded-lg text-xs font-semibold text-text-primary"
            >
              Configure API Keys
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
