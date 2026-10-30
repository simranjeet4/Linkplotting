import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, Send, Award, CheckCircle2, Plus } from 'lucide-react';
import { outreachApi } from '../../api/outreach.api';
import { useClients } from '../../hooks/useClients';
import { PageHeader } from '../../components/ui/PageHeader';
import { MetricCard } from '../../components/ui/MetricCard';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { OutreachCampaign } from '../../types';
import { formatDate } from '../../lib/utils';

export const CampaignsPage: React.FC = () => {
  const { clients, selectedClientId } = useClients();

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ['outreach-campaigns', selectedClientId],
    queryFn: () => outreachApi.getCampaigns({ clientId: selectedClientId || undefined }),
  });

  const columns: Column<OutreachCampaign>[] = [
    {
      key: 'name',
      header: 'Campaign Name',
      cell: (row) => (
        <span className="font-semibold text-text-primary text-xs">{row.name}</span>
      ),
      sortable: true,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
      sortable: true,
    },
    {
      key: 'totalProspects',
      header: 'Prospects',
      cell: (row) => <span className="text-xs font-semibold">{row.totalProspects}</span>,
    },
    {
      key: 'emailsSent',
      header: 'Sent',
      cell: (row) => <span className="text-xs text-indigo-400 font-bold">{row.emailsSent}</span>,
    },
    {
      key: 'repliesCount',
      header: 'Replies',
      cell: (row) => <span className="text-xs text-amber-400 font-bold">{row.repliesCount}</span>,
    },
    {
      key: 'linksAcquired',
      header: 'Links Won',
      cell: (row) => <span className="text-xs text-emerald-400 font-bold">{row.linksAcquired}</span>,
    },
    {
      key: 'createdAt',
      header: 'Created',
      cell: (row) => <span className="text-[11px] text-text-secondary">{formatDate(row.createdAt)}</span>,
      sortable: true,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outreach Sequences & Campaigns"
        description="Multi-stage personalized pitch sequences and conversion analytics"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          label="Active Campaigns"
          value={campaigns?.filter((c) => c.status === 'ACTIVE').length || 0}
          icon={Mail}
          accentColor="indigo"
        />
        <MetricCard
          label="Total Pitches Sent"
          value={campaigns?.reduce((acc, c) => acc + c.emailsSent, 0) || 0}
          icon={Send}
          accentColor="cyan"
        />
        <MetricCard
          label="Replies Received"
          value={campaigns?.reduce((acc, c) => acc + c.repliesCount, 0) || 0}
          icon={CheckCircle2}
          accentColor="amber"
        />
        <MetricCard
          label="Backlinks Won"
          value={campaigns?.reduce((acc, c) => acc + c.linksAcquired, 0) || 0}
          icon={Award}
          accentColor="emerald"
        />
      </div>

      <DataTable
        columns={columns}
        data={campaigns || []}
        keyExtractor={(c) => c.id}
        isLoading={isLoading}
        emptyTitle="No outreach campaigns launched yet"
        emptyDescription="Approve your discovered opportunities to launch cold email sequences."
        emptyIcon={Mail}
      />
    </div>
  );
};
