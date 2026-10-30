import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Link as LinkIcon,
  Globe,
  ExternalLink,
  Mail,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  Filter,
  UserCheck,
  Send,
  Flame,
  Zap,
} from 'lucide-react';
import { apiClient } from '../../lib/api';
import { useOpportunities } from '../../hooks/useOpportunities';
import { useClients } from '../../hooks/useClients';
import {
  BacklinkOpportunity,
  OpportunityType,
  OpportunityStatus,
  OpportunityPriority,
} from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { FilterBar } from '../../components/ui/FilterBar';
import { SearchInput } from '../../components/ui/SearchInput';
import { BulkActionBar } from '../../components/ui/BulkActionBar';
import { OpportunityDrawer } from './OpportunityDrawer';
import { OpportunityTypeBadge } from '../../components/ui/OpportunityTypeBadge';
import { ScoreBadge } from '../../components/ui/ScoreBadge';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatRelativeTime } from '../../lib/utils';
import { toast } from 'sonner';

interface OpportunitiesPageProps {
  forcedType?: OpportunityType;
  pageTitle?: string;
  pageDescription?: string;
}

export const OpportunitiesPage: React.FC<OpportunitiesPageProps> = ({
  forcedType,
  pageTitle,
  pageDescription,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { clients: rawClients } = useClients();
  const clients = Array.isArray(rawClients) ? rawClients : [];

  // Filters State
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState(searchParams.get('clientId') || 'ALL');
  const [typeFilter, setTypeFilter] = useState<OpportunityType | 'ALL'>(forcedType || 'ALL');
  const [statusFilter, setStatusFilter] = useState<OpportunityStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<OpportunityPriority | 'ALL'>('ALL');
  const [minScore, setMinScore] = useState<number>(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  // Selected for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Drawer
  const [selectedOpp, setSelectedOpp] = useState<BacklinkOpportunity | null>(null);

  const {
    opportunities,
    pagination,
    isLoading,
    updateStatus,
    bulkUpdateStatus,
  } = useOpportunities({
    clientId: clientFilter === 'ALL' ? undefined : clientFilter,
    type: forcedType || (typeFilter === 'ALL' ? undefined : typeFilter),
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    priority: priorityFilter === 'ALL' ? undefined : priorityFilter,
    minScore: minScore > 0 ? minScore : undefined,
    search: search || undefined,
    page,
    limit,
  });

  const [autoPostingId, setAutoPostingId] = useState<string | null>(null);

  const handleQuickAutoPost = async (opp: BacklinkOpportunity) => {
    try {
      setAutoPostingId(opp.id);
      toast.info("⚡ AI Auto-Poster: Generating listing & publishing backlink on " + opp.domain + "...");
      const res = await apiClient.post<any>('/autopost/submit', {
        clientId: opp.clientId,
        opportunityId: opp.id,
        targetDomain: opp.domain,
        preferredAnchorText: (opp as any).targetKeyword || opp.domain,
      });
      const resData = res.data?.data || res.data;
      toast.success("✅ Published: Live backlink active on " + (resData?.sourceDomain || opp.domain) + "!");
      updateStatus({ id: opp.id, status: 'APPROVED' });
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Auto-post failed');
    } finally {
      setAutoPostingId(null);
    }
  };

  const handleSelectRow = (id: string, selected: boolean) => {
    setSelectedIds((prev) =>
      selected ? [...prev, id] : prev.filter((i) => i !== id)
    );
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedIds((Array.isArray(opportunities) ? opportunities : []).map((o) => o.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    await bulkUpdateStatus({ ids: selectedIds, status: 'APPROVED' });
    setSelectedIds([]);
  };

  const handleBulkReject = async () => {
    if (selectedIds.length === 0) return;
    await bulkUpdateStatus({ ids: selectedIds, status: 'REJECTED' });
    setSelectedIds([]);
  };

  const handleExportCSV = () => {
    if (opportunities.length === 0) {
      toast.info('No opportunities to export');
      return;
    }
    const headers = ['Domain', 'Title', 'Type', 'Score', 'Status', 'URL', 'ContactEmail'];
    const rows = (Array.isArray(opportunities) ? opportunities : []).map((o) => [
      o.domain,
      `"${o.pageTitle?.replace(/"/g, '""') || ''}"`,
      o.type,
      o.score,
      o.status,
      o.url,
      o.contact?.email || '',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `linkplotting_opportunities_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Opportunities exported to CSV');
  };

  const columns: Column<BacklinkOpportunity>[] = [
    {
      key: 'website',
      header: 'Website & Title',
      cell: (row) => (
        <div className="flex flex-col truncate max-w-sm">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-text-primary text-xs hover:text-accent transition-colors truncate">
              {row.domain}
            </span>
            <a
              href={row.url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-text-secondary hover:text-accent p-0.5"
            >
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          </div>
          <span className="text-[11px] text-text-secondary truncate mt-0.5">
            {row.pageTitle || 'Untitled Page'}
          </span>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'type',
      header: 'Type',
      cell: (row) => <OpportunityTypeBadge type={row.type} />,
      sortable: true,
    },
    {
      key: 'score',
      header: 'Score',
      cell: (row) => <ScoreBadge score={row.score} size="sm" />,
      sortable: true,
    },
    {
      key: 'seoMetrics',
      header: 'DR / DA',
      cell: (row) => (
        <span className="text-xs font-mono font-medium text-text-secondary">
          {row.seoMetrics?.domainRating ? `DR ${row.seoMetrics.domainRating}` : 'N/A'}
        </span>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      cell: (row) => (
        <div className="flex items-center gap-1">
          {row.contact?.email ? (
            <span
              className="p-1 rounded bg-emerald-500/10 text-emerald-400"
              title={`Found email: ${row.contact.email}`}
            >
              <UserCheck className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span className="text-[11px] text-text-secondary/50 font-mono">None</span>
          )}
        </div>
      ),
    },
    {
      key: 'discoveredAt',
      header: 'Discovered',
      cell: (row) => (
        <span className="text-[11px] text-text-secondary">
          {formatRelativeTime(row.discoveredAt)}
        </span>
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
      key: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => setSelectedOpp(row)}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface transition-colors"
            title="Inspect Details"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          {row.status !== 'APPROVED' && (
            <button
              onClick={() => updateStatus({ id: row.id, status: 'APPROVED' })}
              className="p-1.5 rounded-lg text-text-secondary hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
              title="Approve Target"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          )}

          {row.status !== 'REJECTED' && (
            <button
              onClick={() => updateStatus({ id: row.id, status: 'REJECTED' })}
              className="p-1.5 rounded-lg text-text-secondary hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="Reject Target"
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => handleQuickAutoPost(row)}
            disabled={autoPostingId === row.id}
            className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-500/10 transition-colors"
            title="⚡ AI Auto-Post Backlink"
          >
            <Zap className={`w-3.5 h-3.5 ${autoPostingId === row.id ? 'animate-bounce text-amber-300' : ''}`} />
          </button>
          <button
            onClick={() =>
              navigate(`/outreach/compose?opportunityId=${row.id}&clientId=${row.clientId}`)
            }
            className="p-1.5 rounded-lg text-indigo-400 hover:bg-indigo-500/10 transition-colors"
            title="Generate AI Outreach Pitch"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const hasActiveFilters =
    !!search ||
    clientFilter !== 'ALL' ||
    (!forcedType && typeFilter !== 'ALL') ||
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    minScore > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle || 'Backlink Opportunities'}
        description={
          pageDescription ||
          'Review AI-discovered link building targets, approve high relevance prospects, and trigger outreach'
        }
        badge={
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent/15 text-accent border border-accent/20">
            {pagination?.total || opportunities.length} Targets
          </span>
        }
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-surface border border-white/10 hover:border-white/20 text-text-primary transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-text-secondary" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => navigate('/discovery/new')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md shadow-indigo-600/25 transition-all"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Run Discovery</span>
            </button>
          </div>
        }
      />

      {/* Filter Bar */}
      <FilterBar
        hasActiveFilters={hasActiveFilters}
        onReset={() => {
          setSearch('');
          setClientFilter('ALL');
          if (!forcedType) setTypeFilter('ALL');
          setStatusFilter('ALL');
          setPriorityFilter('ALL');
          setMinScore(0);
        }}
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search domain, URL, or title..."
          className="w-64"
        />

        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
        >
          <option value="ALL">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {!forcedType && (
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
          >
            <option value="ALL">All Channels</option>
            <option value="GUEST_POST">Guest Post</option>
            <option value="RESOURCE_PAGE">Resource Page</option>
            <option value="BUSINESS_DIRECTORY">Business Directory</option>
            <option value="BROKEN_LINK">Broken Link</option>
            <option value="UNLINKED_MENTION">Unlinked Mention</option>
          </select>
        )}

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="IN_OUTREACH">In Outreach</option>
          <option value="ACQUIRED">Acquired</option>
        </select>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface rounded-lg border border-white/10 text-xs text-text-secondary">
          <span>Min Score:</span>
          <input
            type="range"
            min="0"
            max="90"
            step="10"
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="w-20 accent-indigo-500 cursor-pointer"
          />
          <span className="font-mono text-text-primary font-semibold w-5">{minScore}</span>
        </div>
      </FilterBar>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={opportunities}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        emptyTitle="No backlink opportunities found"
        emptyDescription="Try clearing your filters or launching a new AI search campaign to discover fresh prospects."
        emptyIcon={LinkIcon}
        selectedIds={selectedIds}
        onSelectRow={handleSelectRow}
        onSelectAll={handleSelectAll}
        pagination={
          pagination
            ? {
                page: pagination.page,
                limit: pagination.limit,
                total: pagination.total,
                totalPages: pagination.totalPages,
                onPageChange: setPage,
                onLimitChange: setLimit,
              }
            : undefined
        }
        onRowClick={(opp) => setSelectedOpp(opp)}
      />

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedCount={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onApprove={handleBulkApprove}
        onReject={handleBulkReject}
        onExport={handleExportCSV}
      />

      {/* Slide-out Drawer */}
      <OpportunityDrawer
        opportunity={selectedOpp}
        isOpen={!!selectedOpp}
        onClose={() => setSelectedOpp(null)}
        onApprove={(id) => updateStatus({ id, status: 'APPROVED' })}
        onReject={(id) => updateStatus({ id, status: 'REJECTED' })}
        onAutoPost={(opp) => { handleQuickAutoPost(opp); setSelectedOpp(null); }}
        onComposeEmail={(opp) => {
          setSelectedOpp(null);
          navigate(`/outreach/compose?opportunityId=${opp.id}&clientId=${opp.clientId}`);
        }}
      />
    </div>
  );
};
