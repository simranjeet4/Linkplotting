import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { OpportunityType, OpportunityStatus, OpportunityPriority } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number | undefined | null): string {
  if (num === undefined || num === null) return '0';
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toLocaleString();
}

export function formatDate(dateString: string | undefined | null): string {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'Invalid date';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Invalid date';
  }
}

export function formatDateTime(dateString: string | undefined | null): string {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'Invalid date';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Invalid date';
  }
}

export function formatRelativeTime(dateString: string | undefined | null): string {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return formatDate(dateString);
  } catch {
    return 'N/A';
  }
}

export function formatUrl(url: string | undefined | null): string {
  if (!url) return '';
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    return parsed.hostname.replace('www.', '');
  } catch {
    return url;
  }
}

export function getInitials(name: string | undefined | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getScoreColor(score: number): {
  bg: string;
  text: string;
  border: string;
  ring: string;
} {
  if (score >= 80) {
    return {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      ring: 'ring-emerald-500/20',
    };
  }
  if (score >= 60) {
    return {
      bg: 'bg-indigo-500/10',
      text: 'text-indigo-400',
      border: 'border-indigo-500/30',
      ring: 'ring-indigo-500/20',
    };
  }
  if (score >= 40) {
    return {
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      ring: 'ring-amber-500/20',
    };
  }
  return {
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    border: 'border-rose-500/30',
    ring: 'ring-rose-500/20',
  };
}

export function getOpportunityTypeConfig(type: OpportunityType): {
  label: string;
  badgeBg: string;
  badgeText: string;
  iconName: string;
} {
  switch (type) {
    case 'GUEST_POST':
      return {
        label: 'Guest Post',
        badgeBg: 'bg-indigo-500/15',
        badgeText: 'text-indigo-400',
        iconName: 'PenTool',
      };
    case 'RESOURCE_PAGE':
      return {
        label: 'Resource Page',
        badgeBg: 'bg-cyan-500/15',
        badgeText: 'text-cyan-400',
        iconName: 'Bookmark',
      };
    case 'BUSINESS_DIRECTORY':
      return {
        label: 'Directory',
        badgeBg: 'bg-amber-500/15',
        badgeText: 'text-amber-400',
        iconName: 'FolderGit2',
      };
    case 'BROKEN_LINK':
      return {
        label: 'Broken Link',
        badgeBg: 'bg-rose-500/15',
        badgeText: 'text-rose-400',
        iconName: 'Unlink',
      };
    case 'UNLINKED_MENTION':
      return {
        label: 'Unlinked Mention',
        badgeBg: 'bg-purple-500/15',
        badgeText: 'text-purple-400',
        iconName: 'MessageSquareQuote',
      };
    default:
      return {
        label: type,
        badgeBg: 'bg-gray-500/15',
        badgeText: 'text-gray-400',
        iconName: 'Link',
      };
  }
}

export function getStatusBadgeConfig(status: OpportunityStatus | string): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'APPROVED':
      return { label: 'Approved', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
    case 'PENDING_REVIEW':
      return { label: 'Pending Review', className: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
    case 'REJECTED':
      return { label: 'Rejected', className: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
    case 'IN_OUTREACH':
      return { label: 'In Outreach', className: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' };
    case 'ACQUIRED':
    case 'LIVE':
      return { label: 'Live / Acquired', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
    case 'LOST':
      return { label: 'Lost', className: 'bg-red-500/10 text-red-400 border-red-500/30' };
    case 'CHANGED':
      return { label: 'Changed', className: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
    case 'PENDING_VERIFICATION':
      return { label: 'Pending Verify', className: 'bg-slate-500/10 text-slate-400 border-slate-500/30' };
    case 'ACTIVE':
      return { label: 'Active', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
    case 'PAUSED':
      return { label: 'Paused', className: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
    case 'COMPLETED':
      return { label: 'Completed', className: 'bg-blue-500/10 text-blue-400 border-blue-500/30' };
    case 'RUNNING':
      return { label: 'Running', className: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30 animate-pulse' };
    case 'QUEUED':
      return { label: 'Queued', className: 'bg-slate-500/10 text-slate-400 border-slate-500/30' };
    case 'FAILED':
      return { label: 'Failed', className: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
    default:
      return { label: status, className: 'bg-slate-500/10 text-slate-400 border-slate-500/30' };
  }
}

export function getPriorityBadgeConfig(priority: OpportunityPriority | string): {
  label: string;
  className: string;
} {
  switch (priority) {
    case 'HIGH':
      return { label: 'High Priority', className: 'bg-rose-500/15 text-rose-400 border-rose-500/30' };
    case 'MEDIUM':
      return { label: 'Medium Priority', className: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
    case 'LOW':
      return { label: 'Low Priority', className: 'bg-slate-500/15 text-slate-400 border-slate-500/30' };
    default:
      return { label: priority, className: 'bg-slate-500/15 text-slate-400 border-slate-500/30' };
  }
}
