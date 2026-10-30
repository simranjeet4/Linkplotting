import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  RefreshCw,
  Plus,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  Globe,
} from 'lucide-react';
import { useBacklinks } from '../../hooks/useBacklinks';
import { useClients } from '../../hooks/useClients';
import { AcquiredBacklink, BacklinkStatus } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FilterBar } from '../../components/ui/FilterBar';
import { SearchInput } from '../../components/ui/SearchInput';
import { FormField } from '../../components/ui/FormField';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatDate } from '../../lib/utils';

interface LiveBacklinksPageProps {
  forcedStatus?: BacklinkStatus;
  pageTitle?: string;
  pageDescription?: string;
}

export const LiveBacklinksPage: React.FC<LiveBacklinksPageProps> = ({
  forcedStatus,
  pageTitle,
  pageDescription,
}) => {
  const { clients, selectedClientId } = useClients();
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState(selectedClientId || 'ALL');
  const [statusFilter, setStatusFilter] = useState<BacklinkStatus | 'ALL'>(
    forcedStatus || 'ALL'
  );

  // Manual Add Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newBacklink, setNewBacklink] = useState({
    clientId: selectedClientId || '',
    sourceUrl: '',
    targetUrl: '',
    anchorText: '',
    isFollow: true,
  });

  const {
    backlinks,
    isLoading,
    addBacklink,
    isAdding,
    verifyBacklink,
    bulkVerify,
    isBulkVerifying,
    deleteBacklink,
  } = useBacklinks({
    clientId: clientFilter === 'ALL' ? undefined : clientFilter,
    status: forcedStatus || (statusFilter === 'ALL' ? undefined : statusFilter),
    search: search || undefined,
  });

  const handleManualAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBacklink.sourceUrl || !newBacklink.targetUrl) return;

    await addBacklink({
      clientId: newBacklink.clientId || (clients.length > 0 ? clients[0].id : ''),
      sourceUrl: newBacklink.sourceUrl,
      targetUrl: newBacklink.targetUrl,
      anchorText: newBacklink.anchorText || 'Brand Name',
      isFollow: newBacklink.isFollow,
    });

    setIsAddModalOpen(false);
    setNewBacklink({
      clientId: selectedClientId || '',
      sourceUrl: '',
      targetUrl: '',
      anchorText: '',
      isFollow: true,
    });
  };

  const columns: Column<AcquiredBacklink>[] = [
    {
      key: 'domain',
      header: 'Source Domain & URL',
      cell: (row) => (
        <div className="flex flex-col truncate max-w-sm">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-text-primary text-xs truncate">
              {row.domain}
            </span>
            <a
              href={row.sourceUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-text-secondary hover:text-accent p-0.5"
            >
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          </div>
          <span className="text-[11px] text-text-secondary truncate mt-0.5">
            {row.sourceUrl}
          </span>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'targetUrl',
      header: 'Target Landing Page',
      cell: (row) => (
        <span className="text-xs text-text-secondary truncate max-w-xs block font-mono">
          {row.targetUrl}
        </span>
      ),
    },
    {
      key: 'anchorText',
      header: 'Anchor Text',
      cell: (row) => (
        <span className="px-2 py-0.5 rounded bg-surface text-text-primary text-xs font-medium border border-white/5">
          &quot;{row.anchorText}&quot;
        </span>
      ),
      sortable: true,
    },
    {
      key: 'isFollow',
      header: 'Type',
      cell: (row) => (
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
            row.isFollow
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              : 'bg-surface text-text-secondary border border-white/5'
          }`}
        >
          {row.isFollow ? 'Dofollow' : 'Nofollow'}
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
      key: 'lastCheckedAt',
      header: 'Last Checked',
      cell: (row) => (
        <span className="text-[11px] text-text-secondary">
          {formatDate(row.lastCheckedAt)}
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
            onClick={() => verifyBacklink(row.id)}
            className="p-1.5 rounded-lg text-text-secondary hover:text-accent hover:bg-surface transition-colors"
            title="Verify Live Status Now"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => deleteBacklink(row.id)}
            className="p-1.5 rounded-lg text-text-secondary hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Remove Backlink"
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
        title={pageTitle || 'Live Backlink Monitoring'}
        description={
          pageDescription ||
          'Automated 24/7 link crawler: detect lost links, removed anchors, or nofollow tags instantly'
        }
        badge={
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            {backlinks.length} Tracked
          </span>
        }
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={() => bulkVerify()}
              disabled={isBulkVerifying || backlinks.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-surface border border-white/10 hover:border-accent text-text-primary transition-all disabled:opacity-50"
            >
              {isBulkVerifying ? (
                <LoadingSpinner size="sm" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Verify All Links</span>
            </button>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md shadow-indigo-600/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Backlink Manually</span>
            </button>
          </div>
        }
      />

      {/* Filter Bar */}
      <FilterBar
        hasActiveFilters={!!search || clientFilter !== 'ALL' || (!forcedStatus && statusFilter !== 'ALL')}
        onReset={() => {
          setSearch('');
          setClientFilter('ALL');
          if (!forcedStatus) setStatusFilter('ALL');
        }}
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Filter by domain or URL..."
          className="w-64"
        />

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

        {!forcedStatus && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
          >
            <option value="ALL">All Statuses</option>
            <option value="LIVE">Live</option>
            <option value="LOST">Lost / 404</option>
            <option value="CHANGED">Changed Anchor</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
          </select>
        )}
      </FilterBar>

      <DataTable
        columns={columns}
        data={backlinks}
        keyExtractor={(b) => b.id}
        isLoading={isLoading}
        emptyTitle="No monitored backlinks found"
        emptyDescription="Add your acquired links manually or convert approved outreach opportunities."
        emptyIcon={Activity}
      />

      {/* Manual Add Backlink Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-50">
          <div className="relative w-full max-w-lg rounded-2xl bg-surface-card border border-white/10 p-6 shadow-2xl">
            <h3 className="text-base font-bold text-text-primary mb-1">
              Add Backlink for Monitoring
            </h3>
            <p className="text-xs text-text-secondary mb-4">
              Enter the publication URL and your target landing page to track status changes.
            </p>

            <form onSubmit={handleManualAddSubmit} className="space-y-4">
              <FormField label="Client" required>
                <select
                  value={newBacklink.clientId}
                  onChange={(e) =>
                    setNewBacklink({ ...newBacklink, clientId: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                >
                  <option value="">Select client...</option>
                  {(Array.isArray(clients) ? clients : []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Source URL (Where the link is placed)" required>
                <input
                  type="url"
                  placeholder="https://techcrunch.com/article-slug"
                  value={newBacklink.sourceUrl}
                  onChange={(e) =>
                    setNewBacklink({ ...newBacklink, sourceUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  required
                />
              </FormField>

              <FormField label="Target Landing Page (Your page)" required>
                <input
                  type="url"
                  placeholder="https://client.com/features"
                  value={newBacklink.targetUrl}
                  onChange={(e) =>
                    setNewBacklink({ ...newBacklink, targetUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  required
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Anchor Text">
                  <input
                    type="text"
                    placeholder="Brand Name"
                    value={newBacklink.anchorText}
                    onChange={(e) =>
                      setNewBacklink({ ...newBacklink, anchorText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>

                <div className="flex flex-col justify-end pb-2">
                  <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newBacklink.isFollow}
                      onChange={(e) =>
                        setNewBacklink({ ...newBacklink, isFollow: e.target.checked })
                      }
                      className="rounded border-white/20 bg-surface checked:bg-accent"
                    />
                    <span>Dofollow Link</span>
                  </label>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-surface text-text-secondary hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAdding}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md shadow-indigo-600/25 flex items-center gap-2"
                >
                  {isAdding && <LoadingSpinner size="sm" />}
                  <span>Start Monitoring</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
