import React, { useState } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Zap,
  Link as LinkIcon,
  Target,
  Mail,
  Activity,
  FileText,
  Settings,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { cn } from '../../lib/utils';

interface NavGroupItem {
  label: string;
  href: string;
}

interface NavItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  subItems?: NavGroupItem[];
}

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const { sidebarCollapsed, toggleSidebar } = useAppStore();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    Clients: true,
    'AI Discovery': true,
    'Backlink Opportunities': true,
    'AI Outreach': false,
    'Backlink Monitoring': false,
    Settings: false,
  });

  const toggleGroup = (label: string) => {
    if (sidebarCollapsed) {
      toggleSidebar();
    }
    setExpandedGroups((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      icon: LayoutDashboard,
      href: '/dashboard',
    },
    {
      label: 'Clients',
      icon: Users,
      subItems: [
        { label: 'All Clients', href: '/clients' },
        { label: 'Add Client', href: '/clients/new' },
      ],
    },
    {
      label: 'AI Discovery',
      icon: Zap,
      subItems: [
        { label: 'New Discovery', href: '/discovery/new' },
        { label: 'Discovery History', href: '/discovery/history' },
        { label: 'Scheduled Searches', href: '/discovery/scheduled' },
      ],
    },
    {
      label: 'Backlink Opportunities',
      icon: LinkIcon,
      subItems: [
        { label: '⚡ AI Auto-Poster', href: '/opportunities/autopost' },
        { label: 'All Opportunities', href: '/opportunities' },
        { label: 'Guest Posting', href: '/opportunities/guest-posting' },
        { label: 'Resource Pages', href: '/opportunities/resource-pages' },
        { label: 'Business Directories', href: '/opportunities/directories' },
        { label: 'Broken Links', href: '/opportunities/broken-links' },
        { label: 'Unlinked Mentions', href: '/opportunities/unlinked-mentions' },
      ],
    },
    {
      label: 'Competitor Intelligence',
      icon: Target,
      href: '/competitor',
    },
    {
      label: 'AI Outreach',
      icon: Mail,
      subItems: [
        { label: 'Email Drafts', href: '/outreach/drafts' },
        { label: 'Approved Campaigns', href: '/outreach/campaigns' },
        { label: 'Sent Emails', href: '/outreach/sent' },
        { label: 'Follow-ups', href: '/outreach/drafts?tab=followups' },
      ],
    },
    {
      label: 'Backlink Monitoring',
      icon: Activity,
      subItems: [
        { label: 'Live Backlinks', href: '/monitoring/live' },
        { label: 'Lost Backlinks', href: '/monitoring/lost' },
        { label: 'Pending Verification', href: '/monitoring/pending' },
      ],
    },
    {
      label: 'Reports',
      icon: FileText,
      href: '/reports',
    },
    {
      label: 'Billing & Plans',
      icon: CreditCard,
      href: '/billing',
    },
    {
      label: 'Settings',
      icon: Settings,
      subItems: [
        { label: 'Subscription & Billing', href: '/settings/billing' },
        { label: 'API Integrations', href: '/settings/integrations' },
        { label: 'Team Management', href: '/settings/team' },
        { label: 'Automation Settings', href: '/settings/automation' },
        { label: 'Email Configuration', href: '/settings/email' },
      ],
    },
  ];

  const isChildActive = (subItems?: NavGroupItem[]) => {
    if (!subItems) return false;
    return subItems.some((item) => location.pathname === item.href);
  };

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 z-30 h-screen bg-[#0A0E18] border-r border-white/5 flex flex-col transition-all duration-300 ease-in-out',
        sidebarCollapsed ? 'w-16' : 'w-72'
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-white/5">
        {!sidebarCollapsed && (
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-accent to-purple-600 flex items-center justify-center shadow-lg shadow-accent/25">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-text-primary leading-none">
                Softdeviser
              </span>
              <span className="text-[10px] font-semibold text-accent uppercase tracking-wider mt-0.5">
                LinkPlotting 2.0
              </span>
            </div>
          </Link>
        )}

        {sidebarCollapsed && (
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-accent to-purple-600 flex items-center justify-center shadow-lg shadow-accent/25 mx-auto">
            <Zap className="w-4 h-4 text-white" />
          </div>
        )}

        <button
          onClick={toggleSidebar}
          className={cn(
            'p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface transition-colors',
            sidebarCollapsed && 'hidden'
          )}
          title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin scrollbar-thumb-white/10">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isGroupOpen = expandedGroups[item.label] ?? false;
          const hasChildren = !!item.subItems && item.subItems.length > 0;
          const activeChild = isChildActive(item.subItems);

          if (!hasChildren && item.href) {
            return (
              <NavLink
                key={item.href}
                to={item.href}
                end
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group relative',
                    isActive
                      ? 'text-white bg-accent shadow-md shadow-accent/20 font-semibold'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface/80'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </NavLink>
            );
          }

          return (
            <div key={item.label} className="space-y-1">
              <button
                onClick={() => toggleGroup(item.label)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group',
                  activeChild
                    ? 'text-text-primary bg-surface/40'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface/60'
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </div>
                {!sidebarCollapsed && (
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-text-muted transition-transform duration-200',
                      isGroupOpen && 'transform rotate-180'
                    )}
                  />
                )}
              </button>

              {/* Sub-menu */}
              {!sidebarCollapsed && isGroupOpen && item.subItems && (
                <div className="pl-7 space-y-1 py-0.5 border-l border-white/5 ml-4">
                  {item.subItems.map((sub) => (
                    <NavLink
                      key={sub.href}
                      to={sub.href}
                      end
                      className={({ isActive }) =>
                        cn(
                          'block px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all',
                          isActive
                            ? 'text-accent bg-accent/10 font-semibold'
                            : 'text-text-secondary hover:text-text-primary hover:bg-surface/60'
                        )
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Info: Plan & Status */}
      {!sidebarCollapsed && (
        <div className="p-3 border-t border-white/5 bg-surface/20 space-y-2">
          <Link
            to="/billing"
            className="flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-indigo-950/60 to-purple-950/60 border border-indigo-500/20 hover:border-indigo-500/40 transition-all group"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 group-hover:rotate-12 transition-transform" />
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-white">Commercial Tier</span>
                <span className="text-[10px] text-indigo-300">Manage client limits</span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
              Upgrade
            </span>
          </Link>
        </div>
      )}
    </aside>
  );
};
