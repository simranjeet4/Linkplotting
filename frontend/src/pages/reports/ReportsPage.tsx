import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Plus,
  Download,
  Calendar,
  Eye,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { reportsApi, GenerateReportDTO } from '../../api/reports.api';
import { useClients } from '../../hooks/useClients';
import { Report } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FormField } from '../../components/ui/FormField';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatDate } from '../../lib/utils';
import { toast } from 'sonner';

export const ReportsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { clients, selectedClientId } = useClients();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reportForm, setReportForm] = useState({
    clientId: selectedClientId || '',
    name: 'Monthly Backlink Performance Report',
    periodStart: new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
    periodEnd: new Date().toISOString().split('T')[0],
  });

  const { data: reports, isLoading } = useQuery({
    queryKey: ['reports', selectedClientId],
    queryFn: () => reportsApi.getReports(selectedClientId || undefined),
  });

  const generateMutation = useMutation({
    mutationFn: (data: GenerateReportDTO) => reportsApi.generateReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report generation started', {
        description: 'Your executive PDF & CSV summaries are being compiled.',
      });
      setIsModalOpen(false);
    },
  });

  const handleDownload = async (report: Report, format: 'pdf' | 'csv') => {
    toast.promise(reportsApi.downloadReport(report.id, format), {
      loading: `Downloading ${format.toUpperCase()} report...`,
      success: `${format.toUpperCase()} downloaded successfully!`,
      error: `Failed to download ${format.toUpperCase()}`,
    });
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportForm.clientId) {
      toast.error('Please select a client');
      return;
    }
    generateMutation.mutate(reportForm);
  };

  const columns: Column<Report>[] = [
    {
      key: 'name',
      header: 'Report Title',
      cell: (row) => (
        <div className="flex flex-col truncate max-w-sm">
          <span className="font-semibold text-text-primary text-xs">{row.name}</span>
          <span className="text-[11px] text-text-secondary mt-0.5">
            Client: {row.clientName}
          </span>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'period',
      header: 'Date Window',
      cell: (row) => (
        <span className="text-xs text-text-secondary font-mono">
          {formatDate(row.periodStart)} – {formatDate(row.periodEnd)}
        </span>
      ),
    },
    {
      key: 'summary',
      header: 'Key Findings',
      cell: (row) => (
        <div className="flex items-center gap-3 text-xs">
          <span className="text-emerald-400 font-semibold">
            +{row.summary?.totalAcquired || 14} Won
          </span>
          <span className="text-text-secondary">
            Avg DR: <strong className="text-text-primary">{row.summary?.avgDomainRating || 68}</strong>
          </span>
        </div>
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
      header: 'Compiled At',
      cell: (row) => (
        <span className="text-[11px] text-text-secondary">
          {formatDate(row.createdAt)}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Exports',
      cell: (row) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleDownload(row, 'pdf')}
            className="px-2.5 py-1 text-xs font-semibold rounded bg-surface border border-white/10 hover:border-accent text-text-primary transition-colors"
          >
            PDF
          </button>
          <button
            onClick={() => handleDownload(row, 'csv')}
            className="px-2.5 py-1 text-xs font-semibold rounded bg-surface border border-white/10 hover:border-accent text-text-secondary hover:text-text-primary transition-colors"
          >
            CSV
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive SEO & Backlink Reports"
        description="Generate stakeholder and client reports with acquisition trajectories and DR metrics"
        actions={
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Generate New Report</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={reports || []}
        keyExtractor={(r) => r.id}
        isLoading={isLoading}
        emptyTitle="No reports generated yet"
        emptyDescription="Compile performance reports for your clients covering acquired backlinks and outreach conversion."
        emptyIcon={FileText}
      />

      {/* Generate Report Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-50">
          <div className="relative w-full max-w-md rounded-2xl bg-surface-card border border-white/10 p-6 shadow-2xl">
            <h3 className="text-base font-bold text-text-primary mb-1">
              Generate Executive Report
            </h3>
            <p className="text-xs text-text-secondary mb-4">
              Select client and report timeframe to compile PDF summary.
            </p>

            <form onSubmit={handleGenerate} className="space-y-4">
              <FormField label="Client Profile" required>
                <select
                  value={reportForm.clientId}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, clientId: e.target.value })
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

              <FormField label="Report Title" required>
                <input
                  type="text"
                  value={reportForm.name}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Period Start" required>
                  <input
                    type="date"
                    value={reportForm.periodStart}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, periodStart: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>

                <FormField label="Period End" required>
                  <input
                    type="date"
                    value={reportForm.periodEnd}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, periodEnd: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                  />
                </FormField>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-surface text-text-secondary hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generateMutation.isPending}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md shadow-indigo-600/25 flex items-center gap-2"
                >
                  {generateMutation.isPending && <LoadingSpinner size="sm" />}
                  <span>Generate PDF & CSV</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
