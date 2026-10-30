import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Check,
  Zap,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Users,
  Activity,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { apiClient } from '../../lib/api';
import { toast } from 'sonner';

interface SubscriptionData {
  organizationId: string;
  organizationName: string;
  plan: 'starter' | 'agency' | 'enterprise';
  planName: string;
  priceMonthly: number;
  status: string;
  usage: {
    clients: { current: number; max: number; percentage: number };
    backlinks: { current: number; max: number; percentage: number };
    discoveryQueries: { current: number; max: number; percentage: number };
  };
}

export const BillingPage: React.FC = () => {
  const [sub, setSub] = useState<SubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);

  useEffect(() => {
    loadSubscription();
  }, []);

  const loadSubscription = async () => {
    try {
      setIsLoading(true);
      const res = await apiClient.get<any>('/billing/subscription');
      if (res.data?.data) {
        setSub(res.data.data);
      } else if (res.data) {
        setSub(res.data);
      }
    } catch (e) {
      toast.error('Failed to load subscription status');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpgrade = async (newPlan: 'starter' | 'agency' | 'enterprise') => {
    try {
      setUpgradingPlan(newPlan);
      const res = await apiClient.post<any>('/billing/upgrade', { plan: newPlan });
      const msg = res.data?.message || `Upgraded to ${newPlan}!`;
      toast.success(msg);
      await loadSubscription();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Upgrade failed');
    } finally {
      setUpgradingPlan(null);
    }
  };

  const tiers = [
    {
      id: 'starter',
      name: 'Starter Growth',
      price: 49,
      description: 'Ideal for boutique agencies managing up to 3 high-value clients.',
      maxClients: 3,
      maxBacklinks: 50,
      features: [
        'Up to 3 Active Client Workspaces',
        'Up to 50 Monitored Live Backlinks',
        '100 AI Discovery Searches / month',
        'Autonomous Zero-API Search Engine',
        'Automated Directory & Citation Submissions',
        'Email Outreach Pitch Generator',
        'Standard Email Support',
      ],
    },
    {
      id: 'agency',
      name: 'Agency Pro',
      price: 149,
      isPopular: true,
      description: 'Designed for scaling digital agencies handling multiple client portfolios.',
      maxClients: 15,
      maxBacklinks: 250,
      features: [
        'Up to 15 Active Client Workspaces',
        'Up to 250 Monitored Live Backlinks',
        '500 AI Discovery Searches / month',
        'Full AI Auto-Poster Engine Access',
        'White-Label PDF & CSV Client Reports',
        'Multi-Tenant Team Member Accounts',
        'Daily 24/7 Automated Link Verification',
        'Priority Technical Support',
      ],
    },
    {
      id: 'enterprise',
      name: 'Enterprise Fleet',
      price: 399,
      description: 'For large performance marketing agencies and multi-brand enterprises.',
      maxClients: 'Unlimited',
      maxBacklinks: 'Unlimited',
      features: [
        'Unlimited Active Client Portfolios',
        'Unlimited Monitored Live Backlinks',
        'Unlimited AI Discovery Queries',
        'Dedicated AI Auto-Poster Queue',
        'Custom White-Label Client Portal Domain',
        'Dedicated IP Proxy Rotation',
        'Custom Webhooks & REST API Access',
        'Dedicated 1-on-1 Account Manager',
      ],
    },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in-50">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Subscription & Commercial Plan</h1>
            <p className="text-sm text-text-secondary">
              Manage your agency subscription tier, client capacity limits, and billing details.
            </p>
          </div>
        </div>
      </div>

      {/* Current Subscription Card */}
      {sub && (
        <div className="bg-surface-card rounded-2xl border border-white/10 p-6 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/5">
            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Current Active Organization
              </span>
              <h2 className="text-xl font-bold text-white mt-1">{sub.organizationName}</h2>
              <div className="flex items-center gap-2 mt-2">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-xs font-bold">
                  {sub.planName}
                </span>
                <span className="text-xs text-text-secondary">
                  ${sub.priceMonthly}/month • Renews on next monthly cycle
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Subscription Active</span>
              </span>
            </div>
          </div>

          {/* Usage Meters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
            {/* Client Limit */}
            <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-secondary font-medium flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-indigo-400" />
                  <span>Client Workspaces</span>
                </span>
                <span className="text-white font-bold">
                  {sub.usage.clients.current} / {sub.usage.clients.max >= 9999 ? '∞' : sub.usage.clients.max}
                </span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-indigo-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, sub.usage.clients.percentage)}%` }}
                />
              </div>
              <p className="text-[11px] text-text-secondary">
                {sub.usage.clients.max >= 9999
                  ? 'Unlimited client slots available'
                  : `${sub.usage.clients.max - sub.usage.clients.current} client slots remaining on this tier`}
              </p>
            </div>

            {/* Backlink Monitoring Limit */}
            <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-secondary font-medium flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>Active Monitored Backlinks</span>
                </span>
                <span className="text-white font-bold">
                  {sub.usage.backlinks.current} / {sub.usage.backlinks.max >= 9999 ? '∞' : sub.usage.backlinks.max}
                </span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, sub.usage.backlinks.percentage)}%` }}
                />
              </div>
              <p className="text-[11px] text-text-secondary">
                Continuous 24/7 uptime & anchor text verification
              </p>
            </div>

            {/* Discovery Queries */}
            <div className="p-4 rounded-xl bg-surface border border-white/5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-secondary font-medium flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span>AI Discovery Searches</span>
                </span>
                <span className="text-white font-bold">
                  {sub.usage.discoveryQueries.current} / {sub.usage.discoveryQueries.max >= 9999 ? '∞' : sub.usage.discoveryQueries.max}
                </span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-purple-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, sub.usage.discoveryQueries.percentage)}%` }}
                />
              </div>
              <p className="text-[11px] text-text-secondary">
                Live zero-API web engine searches included
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Pricing Tiers Comparison */}
      <div>
        <div className="text-center max-w-xl mx-auto mb-8">
          <h2 className="text-xl font-bold text-white">Choose the Right Plan for Your Agency</h2>
          <p className="text-xs text-text-secondary mt-1">
            Upgrade instantly to expand client workspace capacity and unlock automated publishing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tiers.map((tier) => {
            const isCurrent = sub?.plan === tier.id;
            return (
              <div
                key={tier.id}
                className={`rounded-2xl border p-6 flex flex-col justify-between transition-all relative ${
                  tier.isPopular
                    ? 'bg-gradient-to-b from-indigo-950/40 via-surface-card to-surface-card border-indigo-500 shadow-xl shadow-indigo-500/10'
                    : 'bg-surface-card border-white/10 hover:border-white/20 shadow-lg'
                }`}
              >
                {tier.isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-md">
                    Most Popular
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">{tier.name}</h3>
                    <p className="text-xs text-text-secondary mt-1 min-h-[32px]">{tier.description}</p>
                  </div>

                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">${tier.price}</span>
                    <span className="text-xs text-text-secondary">/month</span>
                  </div>

                  <div className="p-3 rounded-xl bg-surface border border-white/5 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">Client Capacity:</span>
                      <span className="font-bold text-white">{tier.maxClients} Clients</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">Monitored Links:</span>
                      <span className="font-bold text-white">{tier.maxBacklinks} Backlinks</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <span className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                      Included Capabilities
                    </span>
                    <ul className="space-y-2 text-xs text-gray-300">
                      {tier.features.map((feat, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-white/5">
                  <button
                    type="button"
                    disabled={isCurrent || upgradingPlan !== null}
                    onClick={() => handleUpgrade(tier.id as any)}
                    className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      isCurrent
                        ? 'bg-white/10 text-white cursor-default'
                        : tier.isPopular
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                        : 'bg-surface hover:bg-surface-card text-white border border-white/10'
                    }`}
                  >
                    {isCurrent ? (
                      <span>Current Plan</span>
                    ) : upgradingPlan === tier.id ? (
                      <span>Updating...</span>
                    ) : (
                      <>
                        <span>Switch to {tier.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default BillingPage;
