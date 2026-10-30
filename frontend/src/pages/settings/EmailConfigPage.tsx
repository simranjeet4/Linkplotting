import React, { useState } from 'react';
import { Mail, CheckCircle2, Send, Save, Globe, Shield } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { toast } from 'sonner';

export const EmailConfigPage: React.FC = () => {
  const [config, setConfig] = useState({
    fromName: 'Sarah Jenkins (Growth Team)',
    fromEmail: 'outreach@clientgrowth.com',
    replyTo: 'sarah@clientgrowth.com',
    dailySendingLimit: 50,
    trackingOpens: true,
    trackingClicks: true,
  });

  const [testEmailTarget, setTestEmailTarget] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Email sender configuration saved');
  };

  const handleSendTestEmail = () => {
    if (!testEmailTarget) {
      toast.error('Enter recipient address for test email');
      return;
    }
    setIsSendingTest(true);
    setTimeout(() => {
      setIsSendingTest(false);
      toast.success('Test Email Sent Successfully', {
        description: `Delivered test pitch to ${testEmailTarget}`,
      });
      setTestEmailTarget('');
    }, 1200);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Email Sender & Delivery Configuration"
        description="Configure authenticated sender identities, daily send quotas, and engagement webhooks"
      />

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-white/5">
          <Mail className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-text-primary">
            Default Sender Identity
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Default Sender Name" required>
            <input
              type="text"
              value={config.fromName}
              onChange={(e) => setConfig({ ...config, fromName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            />
          </FormField>

          <FormField label="Default Sender Email" required>
            <input
              type="email"
              value={config.fromEmail}
              onChange={(e) => setConfig({ ...config, fromEmail: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Reply-To Address" required>
            <input
              type="email"
              value={config.replyTo}
              onChange={(e) => setConfig({ ...config, replyTo: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            />
          </FormField>

          <FormField label="Max Daily Outreach Limit (Per Domain)">
            <input
              type="number"
              value={config.dailySendingLimit}
              onChange={(e) =>
                setConfig({ ...config, dailySendingLimit: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
            />
          </FormField>
        </div>

        <div className="pt-2 border-t border-white/5 space-y-2">
          <label className="flex items-center gap-2.5 text-xs text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={config.trackingOpens}
              onChange={(e) =>
                setConfig({ ...config, trackingOpens: e.target.checked })
              }
              className="rounded border-white/20 bg-surface checked:bg-accent"
            />
            <span>Enable 1x1 invisible pixel open rate tracking</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={config.trackingClicks}
              onChange={(e) =>
                setConfig({ ...config, trackingClicks: e.target.checked })
              }
              className="rounded border-white/20 bg-surface checked:bg-accent"
            />
            <span>Enable target link click tracking</span>
          </label>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Test Email Box */}
      <div className="rounded-2xl bg-surface-card border border-white/5 p-6 shadow-card space-y-4">
        <h3 className="text-sm font-bold text-text-primary">
          Test Email Delivery
        </h3>
        <p className="text-xs text-text-secondary">
          Dispatch a sample test pitch to verify SMTP or OAuth delivery routing and inbox placement.
        </p>

        <div className="flex gap-2">
          <input
            type="email"
            placeholder="your-personal-email@domain.com"
            value={testEmailTarget}
            onChange={(e) => setTestEmailTarget(e.target.value)}
            className="flex-1 px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={handleSendTestEmail}
            disabled={isSendingTest}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-surface border border-white/10 hover:border-accent text-text-primary transition-all disabled:opacity-50"
          >
            {isSendingTest ? <LoadingSpinner size="sm" /> : <Send className="w-3.5 h-3.5 text-accent" />}
            <span>Send Test</span>
          </button>
        </div>
      </div>
    </div>
  );
};
