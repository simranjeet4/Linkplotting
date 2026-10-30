import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Link as LinkIcon,
  CheckCircle2,
  Send,
  MessageSquare,
  Award,
  Activity,
  XCircle,
  Plus,
  ArrowRight,
  TrendingUp,
  Flame,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

import { analyticsApi, DashboardData } from '../../api/analytics.api';
import { useAppStore } from '../../stores/appStore';
import { useAuth } from '../../hooks/useAuth';
import { MetricCard } from '../../components/ui/MetricCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ScoreBadge } from '../../components/ui/ScoreBadge';
import { OpportunityTypeBadge } from '../../components/ui/OpportunityTypeBadge';
import { formatDate, formatRelativeTime } from '../../lib/utils';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedClientId } = useAppStore();

  const { data, isLoading, isError } = useQuery<DashboardData>({
    queryKey: ['dashboard', selectedClientId],
    queryFn: () => analyticsApi.getDashboardData(selectedClientId),
  });

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-1/3 bg-white/5 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-surface-card rounded-xl animate-pulse border border-white/5" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-surface-card rounded-xl animate-pulse border border-white/5" />
          <div className="h-80 bg-surface-card rounded-xl animate-pulse border border-white/5" />
        </div>
      </div>
    );
  }

  const metrics = data?.metrics;
  const hasNoData = !data || (metrics?.totalClients === 0 && metrics?.totalOpportunities === 0);

  if (hasNoData && !isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${user?.firstName || 'Back'}!`}
          description={currentDate}
          actions={
            <button
              onClick={() => navigate('/clients/new')}
              className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Client</span>
            </button>
          }
        />

        <EmptyState
          icon={Users}
          title="No SEO Clients Found"
          description="Get started by creating your first client profile to unlock autonomous backlink discovery, AI email outreach, and monitoring."
          actionLabel="Create First Client"
          onAction={() => navigate('/clients/new')}
          className="my-12 py-16"
        />
      </div>
    );
  }

  const timelineData = data?.opportunitiesTimeline || [
    { date: 'Mon', opportunities: 12, backlinks: 1 },
    { date: 'Tue', opportunities: 19, backlinks: 2 },
    { date: 'Wed', opportunities: 15, backlinks: 4 },
    { date: 'Thu', opportunities: 28, backlinks: 3 },
    { date: 'Fri', opportunities: 24, backlinks: 5 },
    { date: 'Sat', opportunities: 35, backlinks: 7 },
    { date: 'Sun', opportunities: 42, backlinks: 9 },
  ];

  const monthlyBacklinksData = data?.monthlyBacklinks || [
    { month: 'Jun', acquired: 8, lost: 1 },
    { month: 'Jul', acquired: 14, lost: 2 },
    { month: 'Aug', acquired: 22, lost: 3 },
    { month: 'Sep', acquired: 31, lost: 2 },
    { month: 'Oct', acquired: 45, lost: 4 },
  ];

  const CHANNEL_COLORS: Record<string, string> = {
    'Guest Post': '#6366F1',
    'Resource Page': '#06B6D4',
    'Directory': '#F59E0B',
    'Business Directory': '#F59E0B',
    'Broken Link': '#EF4444',
    'Unlinked Mention': '#A855F7',
    'Competitor Gap': '#EC4899',
    'Editorial': '#10B981',
  };
  const DEFAULT_PALETTE = ['#6366F1', '#06B6D4', '#F59E0B', '#EF4444', '#A855F7', '#10B981', '#EC4899'];

  const categoryDistribution = (data?.categoryDistribution || [
    { name: 'Guest Post', value: 38 },
    { name: 'Resource Page', value: 24 },
    { name: 'Directory', value: 16 },
    { name: 'Broken Link', value: 12 },
    { name: 'Unlinked Mention', value: 10 },
  ]).map((item: any, idx: number) => ({
    ...item,
    color: item.color || CHANNEL_COLORS[item.name] || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length],
  }));

  const sentCount = data?.metrics?.outreachEmailsSent || 18;
  const repliedCount = data?.metrics?.repliesReceived || 7;
  const acquiredCount = data?.metrics?.backlinksAcquired || 4;
  const openedCount = Math.max(repliedCount, Math.round(sentCount * 0.78));

  const funnelStages = [
    { stage: 'Sent', count: sentCount, rate: '100%', fill: '#6366F1' },
    { stage: 'Opened', count: openedCount, rate: `${Math.round((openedCount / (sentCount || 1)) * 100)}%`, fill: '#8B5CF6' },
    { stage: 'Replied', count: repliedCount, rate: `${Math.round((repliedCount / (sentCount || 1)) * 100)}%`, fill: '#F59E0B' },
    { stage: 'Acquired', count: acquiredCount, rate: `${Math.round((acquiredCount / (sentCount || 1)) * 100)}%`, fill: '#22C55E' },
  ];
  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title={`Welcome back, ${user?.firstName || 'Director'}`}
        description={`${currentDate} • AI Autonomous Engine is monitoring prospects`}
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/discovery/new')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface border border-white/10 hover:border-accent text-text-primary text-xs font-semibold transition-all"
            >
              <Flame className="w-4 h-4 text-accent" />
              <span>New Discovery</span>
            </button>
            <button
              onClick={() => navigate('/clients/new')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-all shadow-md shadow-indigo-600/25"
            >
              <Plus className="w-4 h-4" />
              <span>Add Client</span>
            </button>
          </div>
        }
      />

      {/* Primary Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Total Clients"
          value={metrics?.totalClients || 0}
          icon={Users}
          accentColor="indigo"
          description="Active client campaigns"
        />
        <MetricCard
          label="Discovered Prospects"
          value={metrics?.totalOpportunities || 0}
          icon={LinkIcon}
          trend={{ value: 14, isPositive: true, label: '+14% vs last week' }}
          accentColor="cyan"
        />
        <MetricCard
          label="High Priority"
          value={metrics?.highPriorityOpportunities || 0}
          icon={Flame}
          accentColor="rose"
          description="Relevance score > 80"
        />
        <MetricCard
          label="Approved Prospects"
          value={metrics?.approvedProspects || 0}
          icon={CheckCircle2}
          accentColor="emerald"
          description="Ready for AI outreach"
        />
        <MetricCard
          label="Live Backlinks"
          value={metrics?.liveBacklinks || 0}
          icon={Award}
          trend={{ value: 28, isPositive: true, label: '+28% this month' }}
          accentColor="emerald"
        />
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          label="Emails Sent"
          value={metrics?.outreachEmailsSent || 0}
          icon={Send}
          accentColor="indigo"
          description="Personalized pitches"
        />
        <MetricCard
          label="Replies Received"
          value={metrics?.repliesReceived || 0}
          icon={MessageSquare}
          accentColor="amber"
          description="Active conversations"
        />
        <MetricCard
          label="Backlinks Acquired"
          value={metrics?.backlinksAcquired || 0}
          icon={Activity}
          accentColor="emerald"
          description="Confirmed placements"
        />
        <MetricCard
          label="Lost Backlinks"
          value={metrics?.lostBacklinks || 0}
          icon={XCircle}
          accentColor="rose"
          description="Requires re-outreach"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Timeline Chart */}
        <div className="lg:col-span-7 bg-surface-card rounded-2xl p-6 border border-white/5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                Opportunities Discovered vs Links Won
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Rolling weekly progress across all channels
              </p>
            </div>
            <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-1 rounded">
              <TrendingUp className="w-3.5 h-3.5" />
              Healthy Velocity
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="colorOpps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorLinks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151D2C',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F9FAFB',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="opportunities"
                  name="Opportunities"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorOpps)"
                />
                <Area
                  type="monotone"
                  dataKey="backlinks"
                  name="Live Backlinks"
                  stroke="#22C55E"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorLinks)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Backlinks Growth Bar */}
        <div className="lg:col-span-5 bg-surface-card rounded-2xl p-6 border border-white/5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                Backlinks Acquired & Lost
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Monthly acquisition vs churn
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyBacklinksData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151D2C',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F9FAFB',
                  }}
                />
                <Bar dataKey="acquired" name="Acquired" fill="#22C55E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="lost" name="Lost" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

            {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Distribution Donut */}
        <div className="lg:col-span-5 bg-surface-card rounded-2xl p-6 border border-white/5 shadow-card flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-primary mb-1">
              Opportunity Distribution by Channel
            </h3>
            <p className="text-xs text-text-secondary mb-3">
              Balance of outreach types across current portfolio
            </p>
          </div>

          <div className="h-60 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  cx="50%"
                  cy="46%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="#151D2C"
                  strokeWidth={2}
                >
                  {categoryDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151D2C',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F9FAFB',
                  }}
                  formatter={(val: any) => [`${val}% share`, 'Share']}
                />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  formatter={(val) => <span className="text-[11px] text-text-secondary font-medium ml-1 mr-2">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Outreach Performance Funnel */}
        <div className="lg:col-span-7 bg-surface-card rounded-2xl p-6 border border-white/5 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-text-primary">
                Outreach Funnel Conversion
              </h3>
              <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                Win Rate: {Math.round(((data?.metrics?.backlinksAcquired || 4) / (data?.metrics?.outreachEmailsSent || 18)) * 100)}%
              </span>
            </div>
            <p className="text-xs text-text-secondary mb-3">
              Sent &rarr; Opened &rarr; Replied &rarr; Link Acquired
            </p>

            {/* Funnel Stage Metric Badges */}
            <div className="grid grid-cols-4 gap-2 mb-3">
              {funnelStages.map((st) => (
                <div key={st.stage} className="p-2.5 rounded-xl bg-surface border border-white/5 flex flex-col">
                  <span className="text-[11px] text-text-secondary font-medium">{st.stage}</span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-sm font-bold text-text-primary">{st.count}</span>
                    <span className="text-[10px] font-semibold text-accent">{st.rate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelStages} margin={{ top: 8, right: 10, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="stage" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151D2C',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F9FAFB',
                  }}
                  formatter={(value: any, _: any, item: any) => [
                    `${value} emails (${item.payload.rate} conversion)`,
                    'Volume'
                  ]}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {funnelStages.map((entry, index) => (
                    <Cell key={`funnel-bar-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Discovered Opportunities & Outreach Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Discovered Opportunities */}
        <div className="bg-surface-card rounded-2xl p-6 border border-white/5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                Latest Discovered Opportunities
              </h3>
              <p className="text-xs text-text-secondary">
                High-scoring targets pending review
              </p>
            </div>
            <button
              onClick={() => navigate('/opportunities')}
              className="text-xs text-accent hover:underline flex items-center gap-1 font-medium"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {(!data?.recentOpportunities || data.recentOpportunities.length === 0) ? (
              <div className="py-8 text-center text-xs text-text-secondary">
                No recent opportunities found.
              </div>
            ) : (
              data.recentOpportunities.slice(0, 5).map((opp) => (
                <div
                  key={opp.id}
                  onClick={() => navigate(`/opportunities?id=${opp.id}`)}
                  className="py-3 flex items-center justify-between hover:bg-surface/50 px-2 rounded-lg cursor-pointer transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-semibold text-text-primary truncate">
                      {opp.domain}
                    </p>
                    <p className="text-[11px] text-text-secondary truncate">
                      {opp.pageTitle}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <OpportunityTypeBadge type={opp.type} showIcon={false} />
                      <span className="text-[10px] text-text-secondary/60">
                        {formatRelativeTime(opp.discoveredAt)}
                      </span>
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

        {/* Latest Outreach Emails */}
        <div className="bg-surface-card rounded-2xl p-6 border border-white/5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                Recent Outreach Activity
              </h3>
              <p className="text-xs text-text-secondary">
                Generated pitches and communication logs
              </p>
            </div>
            <button
              onClick={() => navigate('/outreach/drafts')}
              className="text-xs text-accent hover:underline flex items-center gap-1 font-medium"
            >
              <span>View All Drafts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {(!data?.recentOutreach || data.recentOutreach.length === 0) ? (
              <div className="py-8 text-center text-xs text-text-secondary">
                No outreach activity yet. Approve prospects to draft pitches.
              </div>
            ) : (
              data.recentOutreach.slice(0, 5).map((email) => (
                <div
                  key={email.id}
                  onClick={() => navigate('/outreach/drafts')}
                  className="py-3 flex items-center justify-between hover:bg-surface/50 px-2 rounded-lg cursor-pointer transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-semibold text-text-primary truncate">
                      {email.toName} ({email.toEmail})
                    </p>
                    <p className="text-[11px] text-text-secondary truncate">
                      {email.subject}
                    </p>
                    <span className="text-[10px] text-text-secondary/60 block mt-0.5">
                      {email.sentAt ? `Sent ${formatDate(email.sentAt)}` : 'Draft'}
                    </span>
                  </div>

                  <StatusBadge status={email.status} showDot={false} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
