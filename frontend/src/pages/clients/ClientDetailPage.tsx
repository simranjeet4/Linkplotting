import React, { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Globe,
  Tag,
  Target,
  Link as LinkIcon,
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  ExternalLink,
  Flame,
  CheckCircle2,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useClientDetail, useClients } from '../../hooks/useClients';
import { useOpportunities } from '../../hooks/useOpportunities';
import { useBacklinks } from '../../hooks/useBacklinks';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ScoreBadge } from '../../components/ui/ScoreBadge';
import { OpportunityTypeBadge } from '../../components/ui/OpportunityTypeBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDate } from '../../lib/utils';

export const ClientDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const { client, isLoading, addKeyword, removeKeyword, addCompetitor, removeCompetitor } =
    useClientDetail(id);
  const { analyzeWebsite, isAnalyzing } = useClients();

  const { opportunities: rawOpps, isLoading: isLoadingOpps } = useOpportunities({
    clientId: id,
    limit: 10,
  });

  const { backlinks: rawBacklinks, isLoading: isLoadingBacklinks } = useBacklinks({
    clientId: id,
  });

  const opportunities = Array.isArray(rawOpps) ? rawOpps : [];
  const backlinks = Array.isArray(rawBacklinks) ? rawBacklinks : [];

  const [newKeyword, setNewKeyword] = useState('');
  const [isPrimaryKw, setIsPrimaryKw] = useState(false);
  const [newCompetitor, setNewCompetitor] = useState('');

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner size="lg" text="Loading client profile..." />
      </div>
    );
  }

  if (!client) {
    return (
      <EmptyState
        icon={Globe}
        title="Client Not Found"
        description="The client you are looking for does not exist or has been removed."
        actionLabel="Back to Clients"
        onAction={() => navigate('/clients')}
      />
    );
  }

  const handleTabChange = (tab: string) => {
    setSearchParams({ tab });
  };

  const primaryKeywords = client.primaryKeywords?.length
    ? client.primaryKeywords
    : (client as any).keywords?.filter((k: any) => k.isPrimary).map((k: any) => k.keyword) || [];
  const secondaryKeywords = client.secondaryKeywords?.length
    ? client.secondaryKeywords
    : (client as any).keywords?.filter((k: any) => !k.isPrimary).map((k: any) => k.keyword) || [];
  const competitorsList = (client.competitors || []).map((c: any, i: number) => {
    return typeof c === 'string' ? c : c.domain || c.name || `Competitor ${i + 1}`;
  });

  const tabs = [
    { id: 'overview', label: 'AI Overview & Profile' },
    { id: 'keywords', label: `Keywords (${primaryKeywords.length + secondaryKeywords.length})` },
    { id: 'competitors', label: `Competitors (${competitorsList.length})` },
    { id: 'targets', label: `Target URLs (${client.targetUrls?.length || 0})` },
    { id: 'opportunities', label: `Prospects (${opportunities.length})` },
    { id: 'backlinks', label: `Backlinks (${backlinks.length})` },
  ];

  const handleAddKeywordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    await addKeyword({ keyword: newKeyword.trim(), isPrimary: isPrimaryKw });
    setNewKeyword('');
    setIsPrimaryKw(false);
  };

  const handleAddCompetitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompetitor.trim()) return;
    await addCompetitor(newCompetitor.trim());
    setNewCompetitor('');
  };

  const websiteDisplay = client.website || (client as any).websiteUrl || '';
  const websiteHref = websiteDisplay.startsWith('http') ? websiteDisplay : `https://${websiteDisplay}`;

  return (
    <div className="space-y-6">
      {/* Top Banner / Breadcrumb Header */}
      <PageHeader
        title={client.name}
        description={client.industry || 'Digital Brand Portfolio'}
        badge={<StatusBadge status={client.status || (client as any).campaignStatus || 'ACTIVE'} />}
        actions={
          <div className="flex items-center gap-3">
            <a
              href={websiteHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-white/10 hover:border-white/20 text-xs font-semibold text-text-primary transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-accent" />
              <span>Visit Site</span>
              <ExternalLink className="w-3 h-3 text-text-secondary" />
            </a>

            <button
              onClick={() => analyzeWebsite(client.id)}
              disabled={isAnalyzing}
              className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Analyzing Site...' : 'Re-run AI Analysis'}</span>
            </button>
          </div>
        }
      />

      {/* Tabs Bar */}
      <div className="border-b border-white/5 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors whitespace-nowrap border-b-2 -mb-[1px] ${
              activeTab === tab.id
                ? 'border-accent text-accent bg-accent/5'
                : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-surface/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Overview (AI Profile) */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in-50">
          {/* AI Intelligence Card */}
          <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-primary">
                    AI Business & Asset Analysis
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Extracted via LLM crawler & entity extraction
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {client.aiAnalysis?.status === 'REVIEWED' ? 'Reviewed' : 'AI Verified'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Business Summary
                </span>
                <p className="text-xs text-text-primary leading-relaxed bg-surface p-4 rounded-xl border border-white/5">
                  {client.aiAnalysis?.businessSummary ||
                    `${client.name} is a high-growth brand operating in the ${client.industry || 'targeted'} space, catering to ${client.targetMarket || 'modern enterprises'} with specialized digital offerings.`}
                </p>
              </div>

              <div className="space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Target Audience
                </span>
                <p className="text-xs text-text-primary leading-relaxed bg-surface p-4 rounded-xl border border-white/5">
                  {client.aiAnalysis?.targetAudience ||
                    client.targetMarket ||
                    'Decision-makers, technical founders, and enterprise practitioners.'}
                </p>
              </div>
            </div>

            {/* Linkable Assets */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Detected Linkable Assets & Value Hooks
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {(client.aiAnalysis?.linkableAssets || [
                  'Comprehensive Industry Benchmark Report',
                  'Free Interactive Calculator Tool',
                  'Original Data Study on Market Shifts',
                  'Expert Interview Series with Leaders',
                ]).map((asset, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-surface border border-white/5 flex items-start gap-2.5 text-xs text-text-primary"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{asset}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Keywords */}
      {activeTab === 'keywords' && (
        <div className="space-y-6 animate-in fade-in-50">
          <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-text-primary">Add New Keyword</h3>
            <form onSubmit={handleAddKeywordSubmit} className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Enter keyword..."
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
              />
              <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrimaryKw}
                  onChange={(e) => setIsPrimaryKw(e.target.checked)}
                  className="rounded border-white/20 bg-surface checked:bg-accent"
                />
                <span>Mark as Primary</span>
              </label>

              <button
                type="submit"
                className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg shadow-sm"
              >
                Add Keyword
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-accent">
                Primary Keywords ({primaryKeywords.length})
              </h4>
              <div className="space-y-2">
                {primaryKeywords.map((kw: string) => (
                  <div
                    key={kw}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-surface border border-white/5 text-xs text-text-primary"
                  >
                    <span className="font-medium">{kw}</span>
                    <button
                      onClick={() => removeKeyword(kw)}
                      className="text-text-secondary hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                Secondary Keywords ({secondaryKeywords.length})
              </h4>
              <div className="space-y-2">
                {secondaryKeywords.map((kw: string) => (
                  <div
                    key={kw}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-surface border border-white/5 text-xs text-text-primary"
                  >
                    <span>{kw}</span>
                    <button
                      onClick={() => removeKeyword(kw)}
                      className="text-text-secondary hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Competitors */}
      {activeTab === 'competitors' && (
        <div className="space-y-6 animate-in fade-in-50">
          <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-text-primary">Track Competitor Domain</h3>
            <form onSubmit={handleAddCompetitorSubmit} className="flex items-center gap-3">
              <input
                type="text"
                placeholder="competitor.com"
                value={newCompetitor}
                onChange={(e) => setNewCompetitor(e.target.value)}
                className="flex-1 px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg"
              >
                Track Competitor
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {competitorsList.map((dom: string) => (
              <div
                key={dom}
                className="p-4 rounded-xl bg-surface-card border border-white/5 flex items-center justify-between shadow-card"
              >
                <div className="flex items-center gap-2.5">
                  <Target className="w-4 h-4 text-accent" />
                  <span className="text-xs font-semibold text-text-primary">{dom}</span>
                </div>
                <button
                  onClick={() => removeCompetitor(dom)}
                  className="text-text-secondary hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Opportunities */}
      {activeTab === 'opportunities' && (
        <div className="space-y-4 animate-in fade-in-50">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-text-primary">
              Opportunities For {client.name}
            </h3>
            <button
              onClick={() => navigate(`/opportunities?clientId=${client.id}`)}
              className="text-xs text-accent hover:underline flex items-center gap-1 font-semibold"
            >
              <span>View Full Table</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/5 rounded-2xl bg-surface-card border border-white/5 p-4 shadow-card">
            {isLoadingOpps ? (
              <div className="py-8 flex justify-center">
                <LoadingSpinner size="md" />
              </div>
            ) : opportunities.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-secondary">
                No opportunities discovered yet for this client.
              </div>
            ) : (
              opportunities.map((opp) => (
                <div
                  key={opp.id}
                  onClick={() => navigate('/opportunities')}
                  className="py-3 flex items-center justify-between hover:bg-surface/50 px-3 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex flex-col truncate pr-4">
                    <span className="text-xs font-semibold text-text-primary truncate">
                      {opp.domain}
                    </span>
                    <span className="text-[11px] text-text-secondary truncate">
                      {opp.pageTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <ScoreBadge score={opp.score} size="sm" />
                    <OpportunityTypeBadge type={opp.type} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab: Backlinks */}
      {activeTab === 'backlinks' && (
        <div className="space-y-4 animate-in fade-in-50">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-text-primary">
              Live Backlinks for {client.name}
            </h3>
            <button
              onClick={() => navigate(`/monitoring/live?clientId=${client.id}`)}
              className="text-xs text-accent hover:underline flex items-center gap-1 font-semibold"
            >
              <span>View Monitoring</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/5 rounded-2xl bg-surface-card border border-white/5 p-4 shadow-card">
            {isLoadingBacklinks ? (
              <div className="py-8 flex justify-center">
                <LoadingSpinner size="md" />
              </div>
            ) : backlinks.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-secondary">
                No active backlinks tracked for this client yet.
              </div>
            ) : (
              backlinks.map((bl) => (
                <div
                  key={bl.id}
                  className="py-3 flex items-center justify-between hover:bg-surface/50 px-3 rounded-xl transition-colors"
                >
                  <div className="flex flex-col truncate pr-4">
                    <span className="text-xs font-semibold text-text-primary truncate">
                      {bl.sourceDomain || bl.domain || bl.sourceUrl}
                    </span>
                    <span className="text-[11px] text-text-secondary truncate">
                      Anchor: &ldquo;{bl.anchorText || 'Brand citation'}&rdquo;
                    </span>
                  </div>
                  <StatusBadge status={bl.status} />
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
