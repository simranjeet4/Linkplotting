import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  ExternalLink,
  MoreVertical,
  Trash2,
  Edit,
  Globe,
  Filter,
  Users,
  Eye,
  Zap,
} from 'lucide-react';
import { useClients } from '../../hooks/useClients';
import { Client } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDate } from '../../lib/utils';
import { toast } from 'sonner';

export const ClientsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [industryFilter, setIndustryFilter] = useState('ALL');

  const { clients, isLoading, deleteClient, isDeleting } = useClients({
    search: search || undefined,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    industry: industryFilter === 'ALL' ? undefined : industryFilter,
  });

  const safeClients = Array.isArray(clients) ? clients : [];
  const industries = Array.from(new Set(safeClients.map((c) => c.industry).filter(Boolean)));

  const columns: Column<Client>[] = [
    {
      key: 'name',
      header: 'Client / Domain',
      cell: (row) => {
        const site = row.website || (row as any).websiteUrl || '';
        const href = site.startsWith('http') ? site : site ? `https://${site}` : '#';
        return (
          <div className="flex flex-col truncate max-w-xs">
            <span className="font-semibold text-text-primary text-xs hover:text-accent transition-colors">
              {row.name}
            </span>
            {site && (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-[11px] text-text-secondary flex items-center gap-1 hover:text-accent transition-colors mt-0.5 truncate"
              >
                <Globe className="w-3 h-3 text-text-secondary/70 shrink-0" />
                <span className="truncate">{site}</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-60 shrink-0" />
              </a>
            )}
          </div>
        );
      },
      sortable: true,
    },
    {
      key: 'industry',
      header: 'Industry',
      cell: (row) => (
        <span className="px-2 py-0.5 rounded-md bg-surface text-text-secondary text-xs border border-white/5 font-medium">
          {row.industry || 'General'}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'country',
      header: 'Market / Country',
      cell: (row) => (
        <span className="text-xs text-text-secondary">
          {row.country || 'Global'}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'status',
      header: 'Campaign Status',
      cell: (row) => <StatusBadge status={row.status || (row as any).campaignStatus || 'ACTIVE'} />,
      sortable: true,
    },
    {
      key: 'keywords',
      header: 'Keywords',
      cell: (row) => {
        const kwCount =
          (row.primaryKeywords?.length || 0) + (row.secondaryKeywords?.length || 0) ||
          ((row as any).keywords?.length || (row as any)._count?.keywords || 0);
        return (
          <span className="text-xs font-semibold text-text-primary">
            {kwCount}
          </span>
        );
      },
    },
    {
      key: 'opportunities',
      header: 'Prospects',
      cell: (row) => (
        <span className="text-xs font-semibold text-accent">
          {row.stats?.totalOpportunities || (row as any)._count?.opportunities || 0}
        </span>
      ),
    },
    {
      key: 'backlinks',
      header: 'Live Backlinks',
      cell: (row) => (
        <span className="text-xs font-semibold text-emerald-400">
          {row.stats?.activeBacklinks || (row as any)._count?.acquiredBacklinks || 0}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/clients/${row.id}`)}
            className="p-1.5 rounded-lg hover:bg-surface text-text-secondary hover:text-text-primary transition-colors"
            title="View Client Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate(`/discovery/new?clientId=${row.id}`)}
            className="p-1.5 rounded-lg hover:bg-accent/10 text-accent transition-colors"
            title="Run AI Discovery"
          >
            <Zap className="w-4 h-4" />
          </button>
          <button
            onClick={async () => {
              if (window.confirm(`Are you sure you want to delete ${row.name}?`)) {
                await deleteClient(row.id);
              }
            }}
            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-text-secondary hover:text-rose-400 transition-colors"
            title="Delete Client"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SEO Clients"
        description="Manage client websites, keywords, target URLs, and monitor campaigns"
        badge={
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent/15 text-accent border border-accent/20">
            {clients.length} Total
          </span>
        }
        actions={
          <button
            onClick={() => navigate('/clients/new')}
            className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold transition-all shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client</span>
          </button>
        }
      />

      {/* Filter / Search Bar */}
      <div className="p-4 rounded-xl bg-surface-card border border-white/5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 flex-1 min-w-[260px] max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              placeholder="Search clients by name or domain..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-surface border border-white/10 rounded-lg text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          {/* Industry filter */}
          {industries.length > 0 && (
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            >
              <option value="ALL">All Industries</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Data Table */}
      <DataTable<Client>
        columns={columns}
        data={clients}
        keyExtractor={(c) => c.id}
        isLoading={isLoading}
        onRowClick={(row) => navigate(`/clients/${row.id}`)}
        emptyTitle="No clients found"
        emptyDescription="No clients matching your search criteria."
      />
    </div>
  );
};
