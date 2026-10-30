import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, CheckCircle2, Eye, MousePointer, MessageSquare } from 'lucide-react';
import { outreachApi } from '../../api/outreach.api';
import { useClients } from '../../hooks/useClients';
import { OutreachEmail } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { FilterBar } from '../../components/ui/FilterBar';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../lib/utils';

export const SentEmailsPage: React.FC = () => {
  const { clients, selectedClientId } = useClients();
  const [clientFilter, setClientFilter] = useState(selectedClientId || 'ALL');

  const { data: sentEmails, isLoading } = useQuery({
    queryKey: ['outreach-sent', clientFilter],
    queryFn: () =>
      outreachApi.getSentEmails({
        clientId: clientFilter === 'ALL' ? undefined : clientFilter,
      }),
  });

  const columns: Column<OutreachEmail>[] = [
    {
      key: 'toName',
      header: 'Recipient',
      cell: (row) => (
        <div className="flex flex-col truncate max-w-xs">
          <span className="font-semibold text-text-primary text-xs">{row.toName}</span>
          <span className="text-[11px] text-text-secondary truncate">{row.toEmail}</span>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'subject',
      header: 'Subject',
      cell: (row) => (
        <span className="text-xs text-text-primary truncate max-w-xs block">
          {row.subject}
        </span>
      ),
    },
    {
      key: 'opportunityDomain',
      header: 'Domain',
      cell: (row) => <span className="text-xs text-accent font-mono">{row.opportunityDomain}</span>,
    },
    {
      key: 'opens',
      header: 'Engagement',
      cell: (row) => (
        <div className="flex items-center gap-3 text-xs text-text-secondary">
          <span className="flex items-center gap-1" title="Opens">
            <Eye className="w-3.5 h-3.5 text-indigo-400" />
            <span>{row.opensCount || 0}</span>
          </span>
          <span className="flex items-center gap-1" title="Clicks">
            <MousePointer className="w-3.5 h-3.5 text-cyan-400" />
            <span>{row.clicksCount || 0}</span>
          </span>
          <span className="flex items-center gap-1" title="Replies">
            <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            <span>{row.repliesCount || 0}</span>
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Delivery Status',
      cell: (row) => <StatusBadge status={row.status} />,
      sortable: true,
    },
    {
      key: 'sentAt',
      header: 'Dispatched At',
      cell: (row) => (
        <span className="text-[11px] text-text-secondary">
          {formatDateTime(row.sentAt)}
        </span>
      ),
      sortable: true,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sent Outreach Emails"
        description="Audited outbound pitch log with open tracking and reply detection"
      />

      <FilterBar
        hasActiveFilters={clientFilter !== 'ALL'}
        onReset={() => setClientFilter('ALL')}
      >
        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
        >
          <option value="ALL">All Clients</option>
          {(Array.isArray(clients) ? clients : []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </FilterBar>

      <DataTable
        columns={columns}
        data={sentEmails || []}
        keyExtractor={(e) => e.id}
        isLoading={isLoading}
        emptyTitle="No sent outreach emails yet"
        emptyDescription="Approve drafts and configure your sender integration to dispatch emails."
        emptyIcon={Mail}
      />
    </div>
  );
};
