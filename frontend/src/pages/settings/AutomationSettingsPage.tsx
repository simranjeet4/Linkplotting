import React, { useState } from 'react';
import {
  Zap,
  Clock,
  Trash2,
  Calendar,
  Save,
  CheckCircle2,
  AlertCircle,
  Play,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
import { toast } from 'sonner';

export const AutomationSettingsPage: React.FC = () => {
  const [config, setConfig] = useState({
    defaultMinScore: 65,
    defaultMaxQueries: 40,
    defaultMaxProspects: 150,
    autoApproveAbove90: false,
    autoVerifyCadenceDays: 3,
    rateLimitPerMinute: 20,
  });

  const [schedules, setSchedules] = useState([
    {
      id: 'sched-1',
      campaignName: 'Weekly SaaS Guest Posts Sweep',
      client: 'Acme Technologies',
      frequency: 'Every Monday @ 09:00 UTC',
      status: 'ACTIVE',
      lastRun: '3 days ago',
    },
    {
      id: 'sched-2',
      campaignName: 'Bi-Weekly Broken Link Audit',
      client: 'CloudFlow Inc',
      frequency: 'Every 2 Weeks',
      status: 'ACTIVE',
      lastRun: '1 week ago',
    },
  ]);

  const handleSaveDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Automation parameters updated successfully');
  };

  const handleDeleteSchedule = (id: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    toast.success('Scheduled search deleted');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Autonomous Discovery & Crawler Settings"
        description="Configure default search thresholds, BullMQ job queues, and scheduled recurring sweeps"
      />

      {/* Global Defaults Form */}
      <form
        onSubmit={handleSaveDefaults}
        className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-white/5">
          <Zap className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-text-primary">
            Default Scraping & Scoring Thresholds
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="Default Minimum Score (0-100)">
            <input
              type="number"
              min="20"
              max="95"
              value={config.defaultMinScore}
              onChange={(e) =>
                setConfig({ ...config, defaultMinScore: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            />
          </FormField>

          <FormField label="Default Max Search Queries">
            <input
              type="number"
              min="5"
              max="100"
              value={config.defaultMaxQueries}
              onChange={(e) =>
                setConfig({ ...config, defaultMaxQueries: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            />
          </FormField>

          <FormField label="Default Max Prospects">
            <input
              type="number"
              min="20"
              max="500"
              value={config.defaultMaxProspects}
              onChange={(e) =>
                setConfig({ ...config, defaultMaxProspects: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            />
          </FormField>
        </div>

        <div className="pt-2 space-y-3 border-t border-white/5">
          <label className="flex items-center justify-between text-xs text-text-secondary cursor-pointer">
            <div>
              <p className="font-semibold text-text-primary">
                Auto-Approve Exceptional Prospects (&gt; 90 Score)
              </p>
              <p className="text-[11px] text-text-secondary/70">
                Immediately queue high-confidence matches for outreach drafting without manual triage
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.autoApproveAbove90}
              onChange={(e) =>
                setConfig({ ...config, autoApproveAbove90: e.target.checked })
              }
              className="w-4 h-4 rounded border-white/20 bg-surface checked:bg-accent"
            />
          </label>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Automation Defaults</span>
          </button>
        </div>
      </form>

      {/* Scheduled Sweeps Table */}
      <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-text-primary">
              Active Recurring Discovery Sweeps
            </h3>
          </div>
        </div>

        <div className="divide-y divide-white/5">
          {schedules.map((sched) => (
            <div
              key={sched.id}
              className="py-3.5 flex items-center justify-between text-xs hover:bg-surface/50 px-2 rounded-xl transition-colors"
            >
              <div>
                <p className="font-semibold text-text-primary">{sched.campaignName}</p>
                <p className="text-text-secondary text-[11px] mt-0.5">
                  Client: {sched.client} • {sched.frequency}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {sched.status}
                </span>
                <button
                  onClick={() => handleDeleteSchedule(sched.id)}
                  className="text-text-secondary hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
