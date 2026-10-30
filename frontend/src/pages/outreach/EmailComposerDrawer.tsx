import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Send,
  Save,
  CheckCircle2,
  Mail,
  User,
  Eye,
  Edit3,
} from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { outreachApi, GenerateEmailRequest, SaveEmailDTO } from '../../api/outreach.api';
import { BacklinkOpportunity, EmailTone, OutreachEmail } from '../../types';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { FormField } from '../../components/ui/FormField';

interface EmailComposerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  opportunity?: BacklinkOpportunity | null;
  existingDraft?: OutreachEmail | null;
  clientId: string;
}

export const EmailComposerDrawer: React.FC<EmailComposerDrawerProps> = ({
  isOpen,
  onClose,
  opportunity,
  existingDraft,
  clientId,
}) => {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [tone, setTone] = useState<EmailTone>('PROFESSIONAL');
  const [toName, setToName] = useState('');
  const [toEmail, setToEmail] = useState('');
  const [fromName, setFromName] = useState('Sarah Jenkins (SEO Director)');
  const [fromEmail, setFromEmail] = useState('outreach@linkplotting.demo');
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');

  // Initial population
  useEffect(() => {
    if (existingDraft) {
      setToName(existingDraft.toName || '');
      setToEmail(existingDraft.toEmail || '');
      setFromName(existingDraft.fromName || 'Sarah Jenkins');
      setFromEmail(existingDraft.fromEmail || 'outreach@linkplotting.demo');
      setSubject(existingDraft.subject || '');
      setBodyText(existingDraft.bodyText || '');
      setBodyHtml(existingDraft.bodyHtml || '');
      setTone(existingDraft.tone || 'PROFESSIONAL');
    } else if (opportunity) {
      const defaultToName = opportunity.contact?.name || 'Editorial Team';
      const defaultToEmail = opportunity.contact?.email || `editor@${opportunity.domain}`;
      setToName(defaultToName);
      setToEmail(defaultToEmail);

      const generatedSubject =
        opportunity.type === 'GUEST_POST'
          ? `Guest Contributor Pitch for ${opportunity.domain} – Fresh Data & Insights`
          : opportunity.type === 'BROKEN_LINK'
          ? `Quick note regarding broken link on ${opportunity.domain}`
          : `Valuable resource addition for ${opportunity.domain}`;

      const generatedBody = `Hi ${defaultToName},\n\nI was reading your comprehensive guide on ${opportunity.pageTitle || opportunity.domain} and really appreciated your practical approach.\n\nI noticed you frequently cover related industry insights. We recently published an in-depth, original research study on this exact topic that your readers might find valuable: ${opportunity.targetUrlSuggestion || 'https://domain.com/research'}.\n\nWould you be open to reviewing a short guest post or having this referenced as a resource?\n\nBest regards,\n${fromName}\nLinkPlotting SEO Team`;

      setSubject(generatedSubject);
      setBodyText(generatedBody);
      setBodyHtml(`<p>${generatedBody.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`);
    }
  }, [opportunity, existingDraft]);

  const generateMutation = useMutation({
    mutationFn: (data: GenerateEmailRequest) => outreachApi.generateAiEmail(data),
    onSuccess: (data) => {
      setSubject(data.subject);
      setBodyHtml(data.bodyHtml);
      setBodyText(data.bodyText);
      if (data.toName) setToName(data.toName);
      if (data.toEmail) setToEmail(data.toEmail);
      toast.success('AI Pitch Generated', {
        description: `Draft re-generated with ${tone.toLowerCase()} tone.`,
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (data: SaveEmailDTO) =>
      existingDraft
        ? outreachApi.updateDraft(existingDraft.id, data)
        : outreachApi.saveDraft(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outreach-drafts'] });
      toast.success('Draft saved successfully');
      onClose();
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (id: string) => outreachApi.sendEmail(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outreach-drafts'] });
      queryClient.invalidateQueries({ queryKey: ['outreach-sent'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Outreach email dispatched successfully!');
      onClose();
    },
  });

  if (!isOpen) return null;

  const handleRegenerate = () => {
    if (opportunity) {
      generateMutation.mutate({
        opportunityId: opportunity.id,
        clientId: opportunity.clientId || clientId,
        tone,
      });
    }
  };

  const handleSave = () => {
    if (!toEmail || !subject) {
      toast.error('Recipient email and subject are required');
      return;
    }
    saveMutation.mutate({
      opportunityId: opportunity?.id || existingDraft?.opportunityId || '',
      clientId: opportunity?.clientId || existingDraft?.clientId || clientId,
      toName,
      toEmail,
      fromName,
      fromEmail,
      subject,
      bodyHtml: `<p>${bodyText.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`,
      bodyText,
      tone,
      status: 'READY_TO_SEND',
    });
  };

  const handleSend = () => {
    if (existingDraft) {
      sendMutation.mutate(existingDraft.id);
    } else {
      handleSave();
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm animate-in fade-in-50">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-surface-card border-l border-white/10 shadow-2xl flex flex-col justify-between overflow-y-auto">
          {/* Header */}
          <div className="p-6 border-b border-white/5 bg-surface/50 sticky top-0 z-10 backdrop-blur-md">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-primary">
                    AI Outreach Pitch Composer
                  </h3>
                  <p className="text-[11px] text-text-secondary">
                    {opportunity?.domain ? `Target: ${opportunity.domain}` : 'Cold Outreach Pitch'}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-toolbar (Tone Selector & Regenerate) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5">
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-secondary font-medium">Tone:</span>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as EmailTone)}
                  className="px-2.5 py-1 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                >
                  <option value="PROFESSIONAL">Professional & Authoritative</option>
                  <option value="FRIENDLY">Warm & Friendly</option>
                  <option value="CASUAL">Casual & Direct</option>
                  <option value="DIRECT">Ultra-Concise Value</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleRegenerate}
                disabled={generateMutation.isPending}
                className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all disabled:opacity-50"
              >
                {generateMutation.isPending ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Regenerate with AI</span>
              </button>
            </div>
          </div>

          {/* Form Body */}
          <div className="p-6 space-y-4 flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="To Name" required>
                <input
                  type="text"
                  value={toName}
                  onChange={(e) => setToName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
              </FormField>

              <FormField label="To Email Address" required>
                <input
                  type="email"
                  value={toEmail}
                  onChange={(e) => setToEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
                />
              </FormField>
            </div>

            <FormField label="Email Subject Line" required>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium bg-surface rounded-lg border border-white/10 text-text-primary focus:outline-none focus:border-accent"
              />
            </FormField>

            {/* Tabs for Edit vs Preview */}
            <div className="flex items-center gap-2 border-b border-white/5 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border-b-2 transition-all ${
                  activeTab === 'edit'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Compose / Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border-b-2 transition-all ${
                  activeTab === 'preview'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>HTML Preview</span>
              </button>
            </div>

            {activeTab === 'edit' ? (
              <FormField label="Email Body (Markdown / Plain Text)">
                <textarea
                  rows={14}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="w-full p-3.5 text-xs leading-relaxed bg-surface rounded-xl border border-white/10 text-text-primary focus:outline-none focus:border-accent font-sans"
                />
              </FormField>
            ) : (
              <div className="p-4 rounded-xl bg-surface border border-white/10 min-h-[300px] text-xs text-text-primary leading-relaxed space-y-3">
                <div className="pb-3 border-b border-white/5 text-text-secondary text-[11px] space-y-1">
                  <p><strong>From:</strong> {fromName} &lt;{fromEmail}&gt;</p>
                  <p><strong>To:</strong> {toName} &lt;{toEmail}&gt;</p>
                  <p><strong>Subject:</strong> {subject}</p>
                </div>
                <div
                  className="prose prose-invert prose-xs max-w-none pt-2"
                  dangerouslySetInnerHTML={{
                    __html: `<p>${bodyText.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`,
                  }}
                />
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-5 border-t border-white/5 bg-surface/50 sticky bottom-0 z-10 backdrop-blur-md flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-surface text-text-secondary hover:text-text-primary border border-white/5 hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saveMutation.isPending}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-surface border border-white/10 hover:border-white/20 text-text-primary transition-all disabled:opacity-50"
              >
                {saveMutation.isPending ? <LoadingSpinner size="sm" /> : <Save className="w-3.5 h-3.5" />}
                <span>Approve & Save Draft</span>
              </button>

              <button
                type="button"
                onClick={handleSend}
                disabled={sendMutation.isPending}
                className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
              >
                {sendMutation.isPending ? <LoadingSpinner size="sm" /> : <Send className="w-3.5 h-3.5" />}
                <span>Send Pitch Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
