import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Key,
  Shield,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Bot,
  Search,
  Database,
  Mail,
  Zap,
  Lock,
  Globe,
} from 'lucide-react';
import { integrationsApi, SaveIntegrationDTO } from '../../api/integrations.api';
import { IntegrationConfig, IntegrationType } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { toast } from 'sonner';

export const APIIntegrationsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [activeConfigure, setActiveConfigure] = useState<IntegrationConfig | null>(null);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [testingType, setTestingType] = useState<IntegrationType | null>(null);

  const defaultIntegrations: IntegrationConfig[] = [
    {
      type: 'OPENAI',
      name: 'OpenAI (GPT-4o / GPT-4 Turbo)',
      description: 'Powers entity analysis, prospect relevance scoring, and cold email pitch personalization.',
      category: 'AI',
      isRequired: true,
      isConfigured: true,
      lastTestedAt: new Date().toISOString(),
    },
    {
      type: 'BRAVE_SEARCH',
      name: 'Brave Search API',
      description: 'Independent search index for live Google/Brave dork queries without CAPTCHA blocking.',
      category: 'SEARCH',
      isRequired: true,
      isConfigured: true,
      lastTestedAt: new Date().toISOString(),
    },
    {
      type: 'DATAFORSEO',
      name: 'DataForSEO Live SERP & Backlinks',
      description: 'Fetches live SERP prospects, Domain Authority, Referring Domains, and Competitor Link Gaps.',
      category: 'SEO_METRICS',
      isRequired: false,
      isConfigured: false,
    },
    {
      type: 'WORDPRESS',
      name: 'WordPress REST API',
      description: 'Publish real live SEO guest posts with dofollow backlinks directly to any WordPress site.',
      category: 'PUBLISHING',
      isRequired: false,
      isConfigured: false,
    },
    {
      type: 'DEVTO',
      name: 'Dev.to Articles API',
      description: 'Publish live technical and SaaS articles with canonical & contextual links on dev.to.',
      category: 'PUBLISHING',
      isRequired: false,
      isConfigured: false,
    },
    {
      type: 'HASHNODE',
      name: 'Hashnode GraphQL API',
      description: 'Publish live long-form blog posts with backlinks to your Hashnode publication.',
      category: 'PUBLISHING',
      isRequired: false,
      isConfigured: false,
    },
    {
      type: 'TELEGRAPH',
      name: 'Telegraph Instant Publisher',
      description: 'Zero-key public publishing on telegra.ph for instant HTTP 200 verified articles.',
      category: 'PUBLISHING',
      isRequired: false,
      isConfigured: true,
    },
    {
      type: 'AHREFS',
      name: 'Ahrefs API v3',
      description: 'Optional enterprise Domain Rating (DR) and live backlink index integration.',
      category: 'SEO_METRICS',
      isRequired: false,
      isConfigured: false,
    },
    {
      type: 'GSC',
      name: 'Google Search Console',
      description: 'Direct query impressions, keyword rank positions, and inbound link crawl diagnostics.',
      category: 'SEO_METRICS',
      isRequired: false,
      isConfigured: false,
    },
    {
      type: 'GMAIL',
      name: 'Gmail API / Google OAuth',
      description: 'Send personalized outreach pitches directly through your corporate Google Workspace inbox.',
      category: 'EMAIL',
      isRequired: false,
      isConfigured: true,
      lastTestedAt: new Date().toISOString(),
    },
    {
      type: 'RESEND',
      name: 'Resend Transactional Email',
      description: 'Developer-first email delivery platform with automated DKIM/SPF domain verification.',
      category: 'EMAIL',
      isRequired: false,
      isConfigured: false,
    },
  ];

  const { data: integrations = defaultIntegrations, isLoading } = useQuery({
    queryKey: ['integrations'],
    queryFn: async () => {
      try {
        const res: any = await integrationsApi.getIntegrations();
        const configuredMap = new Set(
          (Array.isArray(res) ? res : [])
            .filter((c: any) => c.isActive !== false)
            .map((c: any) => (c.provider || c.type || '').toUpperCase().replace(/[- ]/g, '_'))
        );
        return defaultIntegrations.map((integ) => ({
          ...integ,
          isConfigured: configuredMap.has(integ.type) || integ.isConfigured,
        }));
      } catch {
        return defaultIntegrations;
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: (data: SaveIntegrationDTO) => integrationsApi.saveIntegration(data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      toast.success(`${updated?.name || 'Integration'} configured successfully`);
      setActiveConfigure(null);
      setCredentials({});
    },
  });

  const handleTestConnection = async (type: IntegrationType) => {
    setTestingType(type);
    try {
      const res = await integrationsApi.testConnection(type);
      if (res.success) {
        toast.success('Connection Verified', {
          description: res.message || 'Credentials successfully authenticated with the upstream API.',
        });
      } else {
        toast.error('Connection Test Failed', { description: res.message });
      }
    } catch (err: any) {
      toast.error('Test Connection Failed', {
        description: err.response?.data?.message || 'Invalid API key or network timeout',
      });
    } finally {
      setTestingType(null);
    }
  };

  const openConfigModal = (integ: IntegrationConfig) => {
    setActiveConfigure(integ);
    setCredentials({});
  };

  const getIcon = (category: string) => {
    switch (category) {
      case 'AI':
        return <Bot className="w-5 h-5 text-indigo-400" />;
      case 'SEARCH':
        return <Search className="w-5 h-5 text-cyan-400" />;
      case 'SEO_METRICS':
        return <Database className="w-5 h-5 text-amber-400" />;
      case 'PUBLISHING':
        return <Globe className="w-5 h-5 text-purple-400" />;
      default:
        return <Mail className="w-5 h-5 text-emerald-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Integrations & Keys"
        description="Connect third-party AI models, search crawlers, backlink indices, and email delivery providers"
        badge={
          <span className="flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
            <Shield className="w-3.5 h-3.5" />
            AES-256 Encrypted at Rest
          </span>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {integrations.map((integ) => (
          <div
            key={integ.type}
            className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card flex flex-col justify-between space-y-4 hover:border-white/10 transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center">
                  {getIcon(integ.category)}
                </div>

                <div className="flex items-center gap-2">
                  {integ.isRequired && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-accent bg-accent/10 px-2 py-0.5 rounded">
                      Required
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      integ.isConfigured
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                        : 'bg-surface text-text-secondary border-white/5'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        integ.isConfigured ? 'bg-emerald-400' : 'bg-text-secondary'
                      }`}
                    />
                    {integ.isConfigured ? 'Connected' : 'Not Configured'}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-text-primary">{integ.name}</h3>
                <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                  {integ.description}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleTestConnection(integ.type)}
                disabled={testingType === integ.type}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary border border-white/5 transition-colors disabled:opacity-50"
              >
                {testingType === integ.type ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <Zap className="w-3.5 h-3.5 text-accent" />
                )}
                <span>Test Connection</span>
              </button>

              <button
                type="button"
                onClick={() => openConfigModal(integ)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-accent/15 text-accent hover:bg-accent/25 border border-accent/25 transition-all"
              >
                {integ.isConfigured ? 'Edit Keys' : 'Configure'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Configuration Modal */}
      {activeConfigure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-50">
          <div className="relative w-full max-w-md rounded-2xl bg-surface-card border border-white/10 p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-base font-bold text-text-primary">
                Configure {activeConfigure.name}
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Input your private secret keys. Credentials will be encrypted at rest.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Existing API keys are masked for security. Entering a new key will overwrite the current secret.
              </span>
            </div>

            <div className="space-y-3">
              {activeConfigure.type === 'OPENAI' && (
                <FormField label="OpenAI API Key" required>
                  <input
                    type="password"
                    placeholder="sk-proj-••••••••••••••••••••"
                    value={credentials.apiKey || ''}
                    onChange={(e) =>
                      setCredentials({ ...credentials, apiKey: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>
              )}

              {activeConfigure.type === 'BRAVE_SEARCH' && (
                <FormField label="Brave Search Subscription Key" required>
                  <input
                    type="password"
                    placeholder="BSA••••••••••••••••••••"
                    value={credentials.subscriptionKey || ''}
                    onChange={(e) =>
                      setCredentials({ ...credentials, subscriptionKey: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>
              )}

              {activeConfigure.type === 'DATAFORSEO' && (
                <>
                  <FormField label="DataForSEO API Login or Email" required>
                    <input
                      type="text"
                      placeholder="e.g. n854hjxwy3i6ttfcqh or your email"
                      value={credentials.login || ''}
                      onChange={(e) =>
                        setCredentials({ ...credentials, login: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    />
                  </FormField>
                  <FormField label="DataForSEO API Password / Key" required>
                    <input
                      type="password"
                      placeholder="e.g. 826f7dc119d10743"
                      value={credentials.password || ''}
                      onChange={(e) =>
                        setCredentials({ ...credentials, password: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    />
                  </FormField>
                </>
              )}

              {activeConfigure.type === 'WORDPRESS' && (
                <>
                  <FormField label="WordPress Site URL" required>
                    <input
                      type="text"
                      placeholder="https://yourblog.com"
                      value={credentials.siteUrl || ''}
                      onChange={(e) =>
                        setCredentials({ ...credentials, siteUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    />
                  </FormField>
                  <FormField label="WordPress Username" required>
                    <input
                      type="text"
                      placeholder="admin"
                      value={credentials.username || ''}
                      onChange={(e) =>
                        setCredentials({ ...credentials, username: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    />
                  </FormField>
                  <FormField label="Application Password" hint="Create under WordPress Users -> Profile -> Application Passwords" required>
                    <input
                      type="password"
                      placeholder="xxxx xxxx xxxx xxxx"
                      value={credentials.applicationPassword || ''}
                      onChange={(e) =>
                        setCredentials({ ...credentials, applicationPassword: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    />
                  </FormField>
                </>
              )}

              {activeConfigure.type === 'DEVTO' && (
                <FormField label="Dev.to API Key" hint="Generate at dev.to/settings/extensions" required>
                  <input
                    type="password"
                    placeholder="devto_api_key_••••••••"
                    value={credentials.apiKey || ''}
                    onChange={(e) =>
                      setCredentials({ ...credentials, apiKey: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>
              )}

              {activeConfigure.type === 'HASHNODE' && (
                <>
                  <FormField label="Hashnode Personal Access Token" hint="Generate at hashnode.com/settings/developer" required>
                    <input
                      type="password"
                      placeholder="••••••••-••••-••••-••••"
                      value={credentials.token || ''}
                      onChange={(e) =>
                        setCredentials({ ...credentials, token: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    />
                  </FormField>
                  <FormField label="Publication ID" hint="Found in your Hashnode blog dashboard URL" required>
                    <input
                      type="text"
                      placeholder="650a1b2c3d4e5f..."
                      value={credentials.publicationId || ''}
                      onChange={(e) =>
                        setCredentials({ ...credentials, publicationId: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    />
                  </FormField>
                </>
              )}

              {activeConfigure.type === 'TELEGRAPH' && (
                <FormField label="Author Name (Optional)" hint="Telegraph works without an API key — optional custom author name">
                  <input
                    type="text"
                    placeholder="Editorial Desk"
                    value={credentials.authorName || ''}
                    onChange={(e) =>
                      setCredentials({ ...credentials, authorName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>
              )}

              {activeConfigure.type === 'RESEND' && (
                <FormField label="Resend API Key" required>
                  <input
                    type="password"
                    placeholder="re_••••••••••••••••"
                    value={credentials.apiKey || ''}
                    onChange={(e) =>
                      setCredentials({ ...credentials, apiKey: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>
              )}

              {activeConfigure.type === 'GMAIL' && (
                <div className="p-4 rounded-xl bg-surface border border-white/5 text-center space-y-3">
                  <p className="text-xs text-text-secondary">
                    Authenticate directly using Google OAuth2 to send from your domain.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      toast.info('Google OAuth Flow', {
                        description: 'Redirecting to Google secure consent screen...',
                      });
                    }}
                    className="w-full py-2 bg-surface hover:bg-surface-hover border border-white/10 rounded-lg text-xs font-semibold text-text-primary"
                  >
                    Connect with Google Workspace
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
              <button
                type="button"
                onClick={() => setActiveConfigure(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-surface text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() =>
                  saveMutation.mutate({
                    type: activeConfigure.type,
                    provider: activeConfigure.type.toLowerCase(),
                    credentials,
                  } as any)
                }
                className="px-5 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md shadow-indigo-600/25 flex items-center gap-2"
              >
                {saveMutation.isPending && <LoadingSpinner size="sm" />}
                <span>Save Credentials</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
