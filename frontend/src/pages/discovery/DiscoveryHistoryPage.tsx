import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Play,
  RotateCw,
  Plus,
  Eye,
  XCircle,
  Calendar,
  Clock,
} from 'lucide-react';
import { useDiscoveryCampaigns } from '../../hooks/useDiscovery';
import { useClients } from '../../hooks/useClients';
import { DiscoveryCampaign } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FilterBar } from '../../components/ui/FilterBar';
import { formatDate, formatRelativeTime } from '../../lib/utils';

export const DiscoveryHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { clients } = useClients();
  const [clientFilter, setClientFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { campaigns, isLoading, rerunCampaign, cancelCampaign } = useDiscoveryCampaigns({
    clientId: clientFilter === 'ALL' ? undefined : clientFilter,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const columns: Column<DiscoveryCampaign>[] = [
    {
      key: 'name',
      header: 'Campaign Name',
      cell: (row) => (
        <div className="flex flex-col truncate max-w-xs">
          <span className="font-semibold text-text-primary text-xs hover:text-accent transition-colors">
            {row.name}
          </span>
          <span className="text-[11px] text-text-secondary mt-0.5">
            Client: {row.clientName || 'General Client'}
          </span>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'status',
      header: 'Status & Progress',
      cell: (row) => (
        <div className="flex flex-col gap-1.5 w-36">
          <StatusBadge status={row.status} />
          {row.status === 'RUNNING' && (
            <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-accent h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(10, row.progressPercent || 0))}%` }}
              />
            </div>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      key: 'queriesRun',
      header: 'Queries Executed',
      cell: (row) => (
        <span className="text-xs font-semibold text-text-primary">
          {row.queriesRun} <span className="text-text-secondary font-normal">/ {row.maxQueries}</span>
        </span>
      ),
    },
    {
      key: 'resultsFound',
      header: 'Results Found',
      cell: (row) => (
        <span className="text-xs font-semibold text-text-primary">
          {row.resultsFound}
        </span>
      ),
    },
    {
      key: 'newOpportunitiesCount',
      header: 'New Opportunities',
      cell: (row) => (
        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
          +{row.newOpportunitiesCount}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'startedAt',
      header: 'Started',
      cell: (row) => (
        <span className="text-[11px] text-text-secondary">
          {formatRelativeTime(row.startedAt || row.createdAt)}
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
            onClick={() => navigate(`/discovery/campaigns/${row.id}`)}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface transition-colors"
            title="View Details"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          {row.status === 'RUNNING' ? (
            <button
              onClick={() => cancelCampaign(row.id)}
              className="p-1.5 rounded-lg text-text-secondary hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="Stop Job"
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={() => rerunCampaign(row.id)}
              className="p-1.5 rounded-lg text-text-secondary hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
              title="Rerun Campaign"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discovery Campaign History"
        description="Historical and running automated search runs and prospect scraping logs"
        actions={
          <button
            onClick={() => navigate('/discovery/new')}
            className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold transition-all shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Launch New Campaign</span>
          </button>
        }
      />

      {/* Filters */}
      <FilterBar
        hasActiveFilters={clientFilter !== 'ALL' || statusFilter !== 'ALL'}
        onReset={() => {
          setClientFilter('ALL');
          setStatusFilter('ALL');
        }}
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

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
        >
          <option value="ALL">All Statuses</option>
          <option value="RUNNING">Running</option>
          <option value="COMPLETED">Completed</option>
          <option value="QUEUED">Queued</option>
          <option value="FAILED">Failed</option>
        </select>
      </FilterBar>

      {/* Table */}
      <DataTable
        columns={columns}
        data={campaigns}
        keyExtractor={(c) => c.id}
        isLoading={isLoading}
        emptyTitle="No discovery campaigns run yet"
        emptyDescription="Launch your first AI search query campaign to find high authority backlink prospects."
        emptyIcon={Zap}
        onRowClick={(row) => navigate(`/discovery/campaigns/${row.id}`)}
      />
    </div>
  );
};
