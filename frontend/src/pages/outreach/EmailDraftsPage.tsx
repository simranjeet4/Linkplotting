import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Mail,
  Send,
  Edit,
  Trash2,
  CheckCircle2,
  Plus,
  Eye,
  Sparkles,
} from 'lucide-react';
import { outreachApi } from '../../api/outreach.api';
import { useClients } from '../../hooks/useClients';
import { OutreachEmail } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { FilterBar } from '../../components/ui/FilterBar';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmailComposerDrawer } from './EmailComposerDrawer';
import { formatDate } from '../../lib/utils';
import { toast } from 'sonner';

export const EmailDraftsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { clients, selectedClientId } = useClients();
  const [clientFilter, setClientFilter] = useState(selectedClientId || 'ALL');

  const [activeDraft, setActiveDraft] = useState<OutreachEmail | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  const { data: drafts, isLoading } = useQuery({
    queryKey: ['outreach-drafts', clientFilter],
    queryFn: () =>
      outreachApi.getEmailDrafts({
        clientId: clientFilter === 'ALL' ? undefined : clientFilter,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => outreachApi.deleteEmail(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outreach-drafts'] });
      toast.success('Email draft discarded');
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => outreachApi.approveEmail(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outreach-drafts'] });
      toast.success('Draft approved for automated dispatch');
    },
  });

  const handleEdit = (draft: OutreachEmail) => {
    setActiveDraft(draft);
    setIsComposerOpen(true);
  };

  const columns: Column<OutreachEmail>[] = [
    {
      key: 'toName',
      header: 'Recipient',
      cell: (row) => (
        <div className="flex flex-col truncate max-w-xs">
          <span className="font-semibold text-text-primary text-xs">
            {row.toName || 'Editorial Team'}
          </span>
          <span className="text-[11px] text-text-secondary truncate mt-0.5">
            {row.toEmail}
          </span>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'subject',
      header: 'Subject Line',
      cell: (row) => (
        <span className="text-xs text-text-primary font-medium truncate max-w-sm block">
          {row.subject}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'opportunityDomain',
      header: 'Target Domain',
      cell: (row) => (
        <span className="text-xs text-accent font-mono">
          {row.opportunityDomain || 'General'}
        </span>
      ),
    },
    {
      key: 'tone',
      header: 'Tone',
      cell: (row) => (
        <span className="px-2 py-0.5 rounded text-[11px] bg-surface text-text-secondary border border-white/5 font-medium">
          {row.tone}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
      sortable: true,
    },
    {
      key: 'createdAt',
      header: 'Created',
      cell: (row) => (
        <span className="text-[11px] text-text-secondary">
          {formatDate(row.createdAt)}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleEdit(row)}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface transition-colors"
            title="Edit Pitch"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>

          {row.status !== 'READY_TO_SEND' && (
            <button
              onClick={() => approveMutation.mutate(row.id)}
              className="p-1.5 rounded-lg text-text-secondary hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
              title="Approve for Sending"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => deleteMutation.mutate(row.id)}
            className="p-1.5 rounded-lg text-text-secondary hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Delete Draft"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email Outreach Drafts"
        description="Review, refine, and approve LLM-personalized outreach pitches before sending"
        actions={
          <button
            onClick={() => {
              setActiveDraft(null);
              setIsComposerOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Custom Pitch</span>
          </button>
        }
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
        data={drafts || []}
        keyExtractor={(d) => d.id}
        isLoading={isLoading}
        emptyTitle="No email drafts created yet"
        emptyDescription="Approve backlink opportunities or compose a new email pitch to populate this queue."
        emptyIcon={Mail}
        onRowClick={(row) => handleEdit(row)}
      />

      {/* Email Composer Drawer */}
      <EmailComposerDrawer
        isOpen={isComposerOpen}
        onClose={() => {
          setIsComposerOpen(false);
          setActiveDraft(null);
        }}
        existingDraft={activeDraft}
        clientId={selectedClientId || (clients.length > 0 ? clients[0].id : '')}
      />
    </div>
  );
};
