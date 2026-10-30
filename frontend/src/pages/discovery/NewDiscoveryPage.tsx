import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Zap,
  Flame,
  Calendar,
  Layers,
  Sparkles,
  CheckCircle2,
  Sliders,
  X,
  Play,
  Clock,
} from 'lucide-react';
import { useClients } from '../../hooks/useClients';
import { useDiscoveryCampaigns } from '../../hooks/useDiscovery';
import { OpportunityType, DiscoveryCampaign } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
import { JobProgressCard } from '../../components/ui/JobProgressCard';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export const NewDiscoveryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedClientId = searchParams.get('clientId');

  const { clients } = useClients();
  const { launchCampaign, isLaunching } = useDiscoveryCampaigns();

  const [activeRunningJob, setActiveRunningJob] = useState<DiscoveryCampaign | null>(null);

  const [clientId, setClientId] = useState<string>(preselectedClientId || '');
  const [name, setName] = useState<string>('Autonomous Discovery Sweep');
  const [selectedTypes, setSelectedTypes] = useState<OpportunityType[]>([
    'GUEST_POST',
    'RESOURCE_PAGE',
    'BUSINESS_DIRECTORY',
    'BROKEN_LINK',
    'UNLINKED_MENTION',
  ]);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState('');
  const [maxQueries, setMaxQueries] = useState<number>(30);
  const [maxProspects, setMaxProspects] = useState<number>(100);
  const [minRelevanceScore, setMinRelevanceScore] = useState<number>(60);
  const [isScheduled, setIsScheduled] = useState<boolean>(false);
  const [scheduleFrequency, setScheduleFrequency] = useState<'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'>('WEEKLY');
  const [startDate, setStartDate] = useState<string>('');

  const [error, setError] = useState<string>('');

  // When client changes, auto-populate keywords and name
  useEffect(() => {
    if (clientId) {
      const selected = clients.find((c) => c.id === clientId);
      if (selected) {
        setName(`${selected.name} - Multi-Channel Discovery`);
        const allKeywords = [
          ...(selected.primaryKeywords || []),
          ...(selected.secondaryKeywords || []),
        ];
        if (allKeywords.length > 0) {
          setKeywords(allKeywords);
        }
      }
    } else if (clients.length > 0 && !clientId) {
      setClientId(clients[0].id);
    }
  }, [clientId, clients]);

  const toggleType = (type: OpportunityType) => {
    if (selectedTypes.includes(type)) {
      if (selectedTypes.length > 1) {
        setSelectedTypes(selectedTypes.filter((t) => t !== type));
      }
    } else {
      setSelectedTypes([...selectedTypes, type]);
    }
  };

  const handleAddKeyword = () => {
    if (keywordInput.trim() && !keywords.includes(keywordInput.trim())) {
      setKeywords([...keywords, keywordInput.trim()]);
      setKeywordInput('');
    }
  };

  const handleRemoveKeyword = (kw: string) => {
    setKeywords(keywords.filter((k) => k !== kw));
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      setError('Please select a target client first.');
      return;
    }
    if (keywords.length === 0) {
      setError('Please provide at least one search keyword.');
      return;
    }
    setError('');

    try {
      const campaign = await launchCampaign({
        clientId,
        name,
        types: selectedTypes,
        keywords,
        maxQueries,
        maxProspects,
        minRelevanceScore,
        isScheduled,
        scheduleFrequency: isScheduled ? scheduleFrequency : undefined,
        startDate: isScheduled ? startDate : undefined,
      });

      if (!isScheduled) {
        setActiveRunningJob(campaign);
      } else {
        navigate('/discovery/scheduled');
      }
    } catch {
      // handled
    }
  };

  const opportunityOptions: Array<{ type: OpportunityType; label: string; desc: string }> = [
    {
      type: 'GUEST_POST',
      label: 'Guest Posting',
      desc: 'Editorial pitch targets, "write for us", contributor pages',
    },
    {
      type: 'RESOURCE_PAGE',
      label: 'Resource Pages',
      desc: 'Curated links lists, industry toolkits, roundups',
    },
    {
      type: 'BUSINESS_DIRECTORY',
      label: 'Business Directories',
      desc: 'Niche authority industry citations & catalogues',
    },
    {
      type: 'BROKEN_LINK',
      label: 'Broken Links',
      desc: 'Pages linking to defunct/dead competitor domains (404s)',
    },
    {
      type: 'UNLINKED_MENTION',
      label: 'Unlinked Mentions',
      desc: 'Articles mentioning your brand or products without a hyperlink',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Launch AI Discovery Campaign"
        description="Autonomous Google & Brave search operator dorking with LLM prospect scoring"
        badge={
          <span className="flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-accent/15 text-accent text-xs font-semibold">
            <Zap className="w-3.5 h-3.5" />
            AI Query Generator
          </span>
        }
      />

      {/* Real-time Job Progress if campaign launched */}
      {activeRunningJob && (
        <div className="space-y-3">
          <JobProgressCard
            campaign={activeRunningJob}
            onCancel={() => setActiveRunningJob(null)}
          />
          <div className="flex justify-end">
            <button
              onClick={() => navigate(`/discovery/campaigns/${activeRunningJob.id}`)}
              className="text-xs text-accent hover:underline font-semibold"
            >
              View Full Execution Log & Results &rarr;
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleLaunch} className="space-y-6">
        <div className="rounded-2xl bg-surface-card border border-white/5 p-6 sm:p-8 shadow-card space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-medium">
              {error}
            </div>
          )}

          {/* Client & Campaign Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Target Client" required>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
              >
                <option value="">Select Client...</option>
                {(Array.isArray(clients) ? clients : []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.website})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Campaign Name" required>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
              />
            </FormField>
          </div>

          {/* Opportunity Types */}
          <div className="space-y-3">
            <label className="text-xs font-medium text-text-secondary block">
              Channels & Discovery Operators (Select at least one)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {opportunityOptions.map((opt) => {
                const isChecked = selectedTypes.includes(opt.type);
                return (
                  <div
                    key={opt.type}
                    onClick={() => toggleType(opt.type)}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isChecked
                        ? 'bg-accent/10 border-accent/40 shadow-sm'
                        : 'bg-surface border-white/5 hover:border-white/15'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center transition-colors ${
                        isChecked ? 'bg-accent text-white' : 'border border-white/30'
                      }`}
                    >
                      {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-text-primary">{opt.label}</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">{opt.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Keywords Chips */}
          <div className="space-y-2">
            <FormField
              label="Keywords To Intersect in Queries"
              hint="Press Enter or click Add to add custom keywords for this run"
              required
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. b2b marketing automation, seo reporting"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddKeyword();
                    }
                  }}
                  className="flex-1 px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={handleAddKeyword}
                  className="px-4 py-2 bg-surface hover:bg-surface-hover text-text-primary border border-white/10 rounded-lg text-xs font-medium"
                >
                  Add
                </button>
              </div>
            </FormField>

            <div className="flex flex-wrap gap-2 pt-1 max-h-32 overflow-y-auto">
              {keywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-accent/15 text-accent border border-accent/25 text-xs font-medium"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveKeyword(kw)}
                    className="hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Sliders & Thresholds */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 border-t border-white/5">
            <FormField label={`Min Relevance Score (${minRelevanceScore}/100)`}>
              <input
                type="range"
                min="30"
                max="95"
                step="5"
                value={minRelevanceScore}
                onChange={(e) => setMinRelevanceScore(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <span className="text-[11px] text-text-secondary/70">
                Prospects below this threshold are discarded
              </span>
            </FormField>

            <FormField label="Max Search Queries">
              <input
                type="number"
                min="5"
                max="100"
                value={maxQueries}
                onChange={(e) => setMaxQueries(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
              />
            </FormField>

            <FormField label="Max Prospects to Harvest">
              <input
                type="number"
                min="10"
                max="500"
                value={maxProspects}
                onChange={(e) => setMaxProspects(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
              />
            </FormField>
          </div>

          {/* Schedule vs Run Now */}
          <div className="pt-4 border-t border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-text-primary">
                  Recurring Scheduled Search
                </p>
                <p className="text-[11px] text-text-secondary">
                  Automatically rerun queries on a schedule to discover new opportunities continuously
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isScheduled}
                  onChange={(e) => setIsScheduled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-surface peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent border border-white/10"></div>
              </label>
            </div>

            {isScheduled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-surface border border-white/5 animate-in fade-in-50">
                <FormField label="Frequency">
                  <select
                    value={scheduleFrequency}
                    onChange={(e) => setScheduleFrequency(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm bg-surface-card rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                  >
                    <option value="DAILY">Every Day</option>
                    <option value="WEEKLY">Every Week</option>
                    <option value="BIWEEKLY">Every 2 Weeks</option>
                    <option value="MONTHLY">Every Month</option>
                  </select>
                </FormField>

                <FormField label="Start Date">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-surface-card rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>
              </div>
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/discovery/history')}
            className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-surface text-text-secondary hover:text-text-primary border border-white/5 hover:bg-surface-hover transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isLaunching}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
          >
            {isLaunching ? (
              <LoadingSpinner size="sm" />
            ) : isScheduled ? (
              <Calendar className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 fill-white" />
            )}
            <span>{isScheduled ? 'Schedule Campaign' : 'Launch Campaign Now'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
