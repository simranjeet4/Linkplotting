import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Globe,
  Tag,
  Target,
  Link as LinkIcon,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
  Building2,
  Trash2,
} from 'lucide-react';
import { useClients } from '../../hooks/useClients';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export const AddClientPage: React.FC = () => {
  const navigate = useNavigate();
  const { createClient, isCreating } = useClients();

  const [step, setStep] = useState<number>(1);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    website: '',
    industry: 'SaaS / B2B Software',
    country: 'United States',
    targetMarket: 'North America, Global',
    language: 'English',
    status: 'ACTIVE' as 'ACTIVE' | 'PAUSED',
    primaryKeywords: [] as string[],
    secondaryKeywords: [] as string[],
    competitors: [] as string[],
    targetUrls: [] as Array<{ url: string; label: string }>,
  });

  // Intermediate input states
  const [primaryInput, setPrimaryInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [competitorInput, setCompetitorInput] = useState('');
  const [targetUrlInput, setTargetUrlInput] = useState({ url: '', label: '' });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const industries = [
    'SaaS / B2B Software',
    'E-commerce & Retail',
    'Financial Services & Fintech',
    'Healthcare & MedTech',
    'Marketing & Advertising Agency',
    'Cybersecurity & IT',
    'Real Estate & PropTech',
    'Legal & Professional Services',
    'Education & EdTech',
    'Travel & Hospitality',
  ];

  const countries = [
    'United States',
    'United Kingdom',
    'Canada',
    'Australia',
    'Germany',
    'India',
    'France',
    'Singapore',
    'Global / International',
  ];

  const handleAddPrimaryKeyword = () => {
    if (primaryInput.trim() && !formData.primaryKeywords.includes(primaryInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        primaryKeywords: [...prev.primaryKeywords, primaryInput.trim()],
      }));
      setPrimaryInput('');
    }
  };

  const handleRemovePrimaryKeyword = (kw: string) => {
    setFormData((prev) => ({
      ...prev,
      primaryKeywords: prev.primaryKeywords.filter((k) => k !== kw),
    }));
  };

  const handleAddSecondaryKeyword = () => {
    if (secondaryInput.trim() && !formData.secondaryKeywords.includes(secondaryInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        secondaryKeywords: [...prev.secondaryKeywords, secondaryInput.trim()],
      }));
      setSecondaryInput('');
    }
  };

  const handleRemoveSecondaryKeyword = (kw: string) => {
    setFormData((prev) => ({
      ...prev,
      secondaryKeywords: prev.secondaryKeywords.filter((k) => k !== kw),
    }));
  };

  const handleAddCompetitor = () => {
    let domain = competitorInput.trim().toLowerCase();
    domain = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    if (domain && !formData.competitors.includes(domain)) {
      setFormData((prev) => ({
        ...prev,
        competitors: [...prev.competitors, domain],
      }));
      setCompetitorInput('');
    }
  };

  const handleRemoveCompetitor = (dom: string) => {
    setFormData((prev) => ({
      ...prev,
      competitors: prev.competitors.filter((d) => d !== dom),
    }));
  };

  const handleAddTargetUrl = () => {
    if (targetUrlInput.url.trim() && targetUrlInput.label.trim()) {
      setFormData((prev) => ({
        ...prev,
        targetUrls: [...prev.targetUrls, { ...targetUrlInput }],
      }));
      setTargetUrlInput({ url: '', label: '' });
    }
  };

  const handleRemoveTargetUrl = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      targetUrls: prev.targetUrls.filter((_, i) => i !== index),
    }));
  };

  const validateStep = (currentStep: number): boolean => {
    const newErrors: Record<string, string> = {};
    if (currentStep === 1) {
      if (!formData.name.trim()) newErrors.name = 'Client name is required';
      if (!formData.website.trim()) {
        newErrors.website = 'Website URL is required';
      } else if (!formData.website.includes('.')) {
        newErrors.website = 'Please enter a valid domain (e.g. acme.com)';
      }
    } else if (currentStep === 2) {
      if (formData.primaryKeywords.length === 0) {
        newErrors.primaryKeywords = 'Add at least one primary target keyword';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => Math.min(prev + 1, 5));
    }
  };

  const handleBack = () => {
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    try {
      const created = await createClient(formData);
      navigate(`/clients/${created.id}`);
    } catch {
      // handled by mutation error toast
    }
  };

  const steps = [
    { number: 1, title: 'Basic Info', icon: Building2 },
    { number: 2, title: 'Keywords', icon: Tag },
    { number: 3, title: 'Competitors', icon: Target },
    { number: 4, title: 'Target URLs', icon: LinkIcon },
    { number: 5, title: 'Review & Launch', icon: CheckCircle2 },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Add New Client"
        description="Configure target domain, keywords, competitors, and link landing pages"
        actions={
          <button
            type="button"
            onClick={() => navigate('/clients')}
            className="px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary rounded-lg border border-white/5 hover:bg-surface transition-colors"
          >
            Cancel
          </button>
        }
      />

      {/* Stepper Progress Bar */}
      <div className="grid grid-cols-5 gap-2 p-2 rounded-2xl bg-surface-card border border-white/5 shadow-card">
        {steps.map((s) => {
          const Icon = s.icon;
          const isActive = step === s.number;
          const isDone = step > s.number;

          return (
            <div
              key={s.number}
              onClick={() => isDone && setStep(s.number)}
              className={`flex items-center gap-2.5 p-2 rounded-xl transition-all ${
                isDone ? 'cursor-pointer hover:bg-surface' : ''
              } ${isActive ? 'bg-accent/10 border border-accent/30' : ''}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                  isDone
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : isActive
                    ? 'bg-accent text-white'
                    : 'bg-surface text-text-secondary'
                }`}
              >
                {isDone ? <CheckCircle2 className="w-4 h-4" /> : s.number}
              </div>
              <div className="hidden sm:flex flex-col truncate">
                <span
                  className={`text-xs font-semibold truncate ${
                    isActive ? 'text-accent' : isDone ? 'text-text-primary' : 'text-text-secondary'
                  }`}
                >
                  {s.title}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Step Content */}
      <div className="rounded-2xl bg-surface-card border border-white/5 p-6 sm:p-8 shadow-card min-h-[420px] flex flex-col justify-between">
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in-50">
            <h3 className="text-base font-bold text-text-primary">
              Step 1: Client & Domain Information
            </h3>
            <p className="text-xs text-text-secondary">
              Provide the fundamental parameters for this backlink generation campaign.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <FormField label="Client / Brand Name" error={errors.name} required>
                <input
                  type="text"
                  placeholder="e.g. Supabase, Vercel, Shopify"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
              </FormField>

              <FormField label="Website URL" error={errors.website} required>
                <div className="relative">
                  <Globe className="w-4 h-4 text-text-secondary absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="https://example.com"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                  />
                </div>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Industry Category" required>
                <select
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                >
                  {industries.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Primary Target Country" required>
                <select
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                >
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Target Market / Audience">
                <input
                  type="text"
                  placeholder="e.g. CTOs, B2B Marketers, Tech Startups"
                  value={formData.targetMarket}
                  onChange={(e) => setFormData({ ...formData, targetMarket: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
              </FormField>

              <FormField label="Language">
                <input
                  type="text"
                  placeholder="e.g. English"
                  value={formData.language}
                  onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
              </FormField>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-in fade-in-50">
            <h3 className="text-base font-bold text-text-primary">
              Step 2: Seed & Target Keywords
            </h3>
            <p className="text-xs text-text-secondary">
              The AI search engine will build multi-operator dork queries around these keywords.
            </p>

            {/* Primary Keywords */}
            <div className="space-y-2 pt-2">
              <FormField
                label="Primary Keywords (Core Pillars)"
                hint="Press Enter or click Add to save each keyword"
                error={errors.primaryKeywords}
                required
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. enterprise backlink monitoring, b2b saas marketing"
                    value={primaryInput}
                    onChange={(e) => setPrimaryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPrimaryKeyword();
                      }
                    }}
                    className="flex-1 px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={handleAddPrimaryKeyword}
                    className="px-4 py-2 bg-surface hover:bg-surface-hover text-text-primary border border-white/10 rounded-lg text-xs font-medium"
                  >
                    Add
                  </button>
                </div>
              </FormField>

              <div className="flex flex-wrap gap-2 pt-1 min-h-[36px]">
                {formData.primaryKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-accent/15 text-accent border border-accent/25 text-xs font-medium"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePrimaryKeyword(kw)}
                      className="hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Secondary Keywords */}
            <div className="space-y-2 pt-3">
              <FormField
                label="Secondary / Long-tail Keywords"
                hint="Optional: Add niche long-tail terms"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. how to build high authority backlinks, seo outreach templates"
                    value={secondaryInput}
                    onChange={(e) => setSecondaryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSecondaryKeyword();
                      }
                    }}
                    className="flex-1 px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={handleAddSecondaryKeyword}
                    className="px-4 py-2 bg-surface hover:bg-surface-hover text-text-primary border border-white/10 rounded-lg text-xs font-medium"
                  >
                    Add
                  </button>
                </div>
              </FormField>

              <div className="flex flex-wrap gap-2 pt-1 min-h-[36px]">
                {formData.secondaryKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface text-text-secondary border border-white/10 text-xs font-medium"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSecondaryKeyword(kw)}
                      className="hover:text-text-primary"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 animate-in fade-in-50">
            <h3 className="text-base font-bold text-text-primary">
              Step 3: Top Competitors
            </h3>
            <p className="text-xs text-text-secondary">
              Input competitor domains to reverse-engineer their backlink profiles and uncover link gaps.
            </p>

            <FormField
              label="Competitor Domains"
              hint="Enter domain only (e.g. ahrefs.com, semrush.com, moz.com)"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="competitor.com"
                  value={competitorInput}
                  onChange={(e) => setCompetitorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCompetitor();
                    }
                  }}
                  className="flex-1 px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={handleAddCompetitor}
                  className="px-4 py-2 bg-surface hover:bg-surface-hover text-text-primary border border-white/10 rounded-lg text-xs font-medium"
                >
                  Add Competitor
                </button>
              </div>
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {formData.competitors.length === 0 ? (
                <div className="col-span-2 p-6 rounded-xl border border-dashed border-white/10 text-center text-xs text-text-secondary">
                  No competitors added yet. Add at least 2-3 competitors for best Link Gap results.
                </div>
              ) : (
                formData.competitors.map((dom) => (
                  <div
                    key={dom}
                    className="flex items-center justify-between p-3 rounded-xl bg-surface border border-white/10"
                  >
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-accent" />
                      <span className="text-xs font-semibold text-text-primary">{dom}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCompetitor(dom)}
                      className="text-text-secondary hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 animate-in fade-in-50">
            <h3 className="text-base font-bold text-text-primary">
              Step 4: Target Link Landing Pages
            </h3>
            <p className="text-xs text-text-secondary">
              Which specific blog posts, guides, free tools, or product pages do you want to acquire links for?
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5">
                <input
                  type="text"
                  placeholder="Label (e.g. Free SEO Audit Tool)"
                  value={targetUrlInput.label}
                  onChange={(e) => setTargetUrlInput({ ...targetUrlInput, label: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-5">
                <input
                  type="text"
                  placeholder="URL (e.g. https://domain.com/tools/audit)"
                  value={targetUrlInput.url}
                  onChange={(e) => setTargetUrlInput({ ...targetUrlInput, url: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddTargetUrl}
                  className="w-full py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold transition-all"
                >
                  Add URL
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {formData.targetUrls.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-white/10 text-center text-xs text-text-secondary">
                  No target pages added yet. Defaults to root domain if none provided.
                </div>
              ) : (
                formData.targetUrls.map((target, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-surface border border-white/10"
                  >
                    <div>
                      <p className="text-xs font-semibold text-text-primary">{target.label}</p>
                      <p className="text-[11px] text-accent truncate mt-0.5">{target.url}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveTargetUrl(idx)}
                      className="text-text-secondary hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5 animate-in fade-in-50">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Step 5: Review & Save Campaign Profile
                </h3>
                <p className="text-xs text-text-secondary">
                  Confirm all details before initiating AI autonomous discovery.
                </p>
              </div>
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Ready to Deploy
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Client & Market
                </span>
                <p className="text-text-primary font-semibold text-sm">{formData.name}</p>
                <p className="text-text-secondary">{formData.website}</p>
                <p className="text-text-secondary">
                  {formData.industry} • {formData.country}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Keywords ({formData.primaryKeywords.length + formData.secondaryKeywords.length})
                </span>
                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                  {formData.primaryKeywords.map((k) => (
                    <span key={k} className="px-2 py-0.5 rounded bg-accent/20 text-accent font-medium">
                      {k}
                    </span>
                  ))}
                  {formData.secondaryKeywords.map((k) => (
                    <span key={k} className="px-2 py-0.5 rounded bg-white/5 text-text-secondary">
                      {k}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Competitors ({formData.competitors.length})
                </span>
                <p className="text-text-primary font-medium truncate">
                  {formData.competitors.join(', ') || 'None specified'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Target URLs ({formData.targetUrls.length})
                </span>
                <p className="text-text-primary font-medium">
                  {formData.targetUrls.length > 0
                    ? `${formData.targetUrls.length} landing pages configured`
                    : 'Using main domain root'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation Buttons */}
        <div className="pt-6 border-t border-white/5 flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 1 || isCreating}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md shadow-indigo-600/25 transition-all"
            >
              <span>Continue</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isCreating}
              className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50"
            >
              {isCreating && <LoadingSpinner size="sm" />}
              <span>Save & Launch Profile</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
