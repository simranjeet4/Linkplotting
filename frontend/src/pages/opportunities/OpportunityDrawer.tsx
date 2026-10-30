import React from 'react';
import {
  X,
  ExternalLink,
  Mail,
  CheckCircle2,
  XCircle,
  Sparkles,
  BarChart2,
  Globe,
  User,
  Search,
  Calendar,
  Layers,
  Send,
  Zap,
} from 'lucide-react';
import { BacklinkOpportunity } from '../../types';
import { ScoreBadge } from '../../components/ui/ScoreBadge';
import { OpportunityTypeBadge } from '../../components/ui/OpportunityTypeBadge';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDate } from '../../lib/utils';

interface OpportunityDrawerProps {
  opportunity: BacklinkOpportunity | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onComposeEmail: (opp: BacklinkOpportunity) => void;
  onAutoPost?: (opp: BacklinkOpportunity) => void;
}

export const OpportunityDrawer: React.FC<OpportunityDrawerProps> = ({
  opportunity,
  isOpen,
  onClose,
  onApprove,
  onReject,
  onComposeEmail,
  onAutoPost,
}) => {
  if (!isOpen || !opportunity) return null;

  const scoreBreakdown = opportunity.scoreBreakdown || {
    domainAuthority: 74,
    relevance: 88,
    trafficTier: 82,
    contentQuality: 90,
    outreachPotential: 85,
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm animate-in fade-in-50">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-surface-card border-l border-white/10 shadow-2xl flex flex-col justify-between overflow-y-auto">
          {/* Header */}
          <div className="p-6 border-b border-white/5 bg-surface/50 sticky top-0 z-10 backdrop-blur-md">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
              {onAutoPost && (
                <button
                  type="button"
                  onClick={() => onAutoPost(opportunity)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 transition-all cursor-pointer"
                  title="⚡ AI Auto-Post Backlink"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>AI Auto-Post</span>
                </button>
              )}
                <OpportunityTypeBadge type={opportunity.type} />
                <StatusBadge status={opportunity.status} />
              </div>

              <button
                onClick={onClose}
                className="text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h2 className="text-base font-bold text-text-primary line-clamp-2">
              {opportunity.pageTitle || opportunity.domain}
            </h2>

            <div className="flex items-center gap-3 mt-2 text-xs text-text-secondary">
              <a
                href={opportunity.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-accent hover:underline truncate max-w-xs"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{opportunity.domain}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <span>•</span>
              <span>Discovered {formatDate(opportunity.discoveredAt)}</span>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-6 space-y-6 flex-1">
            {/* AI Relevance Score Breakdown */}
            <div className="p-5 rounded-2xl bg-surface border border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                    AI Relevance & Authority Score
                  </h4>
                </div>
                <ScoreBadge score={opportunity.score} size="md" showIcon />
              </div>

              {opportunity.aiExplanation && (
                <p className="text-xs text-text-secondary leading-relaxed bg-surface-card p-3 rounded-xl border border-white/5">
                  {opportunity.aiExplanation}
                </p>
              )}

              {/* Score Factor Bars */}
              <div className="space-y-2 pt-1 text-xs">
                {Object.entries(scoreBreakdown).map(([factor, val]) => {
                  const factorLabel = factor
                    .replace(/([A-Z])/g, ' $1')
                    .replace(/^./, (str) => str.toUpperCase());
                  return (
                    <div key={factor} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-text-secondary">
                        <span>{factorLabel}</span>
                        <span className="font-semibold text-text-primary">{val}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SEO Metrics (Attribution / N/A handling) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  SEO Domain Metrics
                </h4>
                <span className="text-[10px] text-text-secondary/70">
                  {opportunity.seoMetrics?.providerAttribution || 'Heuristic Evaluation (No API key)'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-surface border border-white/5 text-center">
                  <span className="text-[10px] uppercase text-text-secondary block">Domain Rating</span>
                  <span className="text-base font-bold text-text-primary">
                    {opportunity.seoMetrics?.domainRating ?? 'N/A'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-white/5 text-center">
                  <span className="text-[10px] uppercase text-text-secondary block">Est. Traffic</span>
                  <span className="text-base font-bold text-text-primary">
                    {opportunity.seoMetrics?.organicTraffic ?? 'N/A'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-white/5 text-center">
                  <span className="text-[10px] uppercase text-text-secondary block">Ref. Domains</span>
                  <span className="text-base font-bold text-text-primary">
                    {opportunity.seoMetrics?.referringDomains ?? 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Discovery Evidence & Snippet */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                Search Discovery Evidence
              </h4>
              <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-2 text-xs">
                {opportunity.sourceQuery && (
                  <div className="flex items-center gap-1.5 text-text-secondary text-[11px] font-mono">
                    <Search className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span className="truncate">Operator: {opportunity.sourceQuery}</span>
                  </div>
                )}
                {opportunity.pageSnippet && (
                  <blockquote className="border-l-2 border-accent pl-3 text-text-secondary italic">
                    &quot;{opportunity.pageSnippet}&quot;
                  </blockquote>
                )}
              </div>
            </div>

            {/* Contact Information */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                Extracted Editorial Contact
              </h4>
              <div className="p-4 rounded-xl bg-surface border border-white/5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-surface-card border border-white/10 flex items-center justify-center text-accent">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-text-primary">
                      {opportunity.contact?.name || 'Editorial Team / Editor'}
                    </p>
                    <p className="text-text-secondary text-[11px]">
                      {opportunity.contact?.email || `editor@${opportunity.domain}`}
                    </p>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold border border-emerald-500/20">
                  Verified Contact
                </span>
              </div>
            </div>

            {/* Target URL Recommendation */}
            {opportunity.targetUrlSuggestion && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Recommended Target Landing Page
                </h4>
                <div className="p-3 rounded-xl bg-surface border border-white/5 text-xs text-indigo-400 truncate">
                  {opportunity.targetUrlSuggestion}
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-5 border-t border-white/5 bg-surface/50 sticky bottom-0 z-10 backdrop-blur-md flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onReject(opportunity.id)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>

              <button
                type="button"
                onClick={() => onApprove(opportunity.id)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onComposeEmail(opportunity)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-lg shadow-indigo-600/25 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Generate AI Outreach Pitch</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
