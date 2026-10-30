import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  User,
  LogOut,
  Settings,
  Building,
  Menu,
} from 'lucide-react';
import { ClientSelector } from '../ui/ClientSelector';
import { NotificationDropdown } from '../ui/NotificationDropdown';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../stores/appStore';
import { getInitials } from '../../lib/utils';

export const TopNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, currentOrganization, organizations, setCurrentOrganization, logout } = useAuth();
  const { toggleSidebar } = useAppStore();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Format breadcrumbs
  const pathParts = location.pathname.split('/').filter(Boolean);
  const breadcrumbItems = pathParts.map((part, index) => {
    const url = `/${pathParts.slice(0, index + 1).join('/')}`;
    const formatted = part
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return { label: formatted, url };
  });

  return (
    <header className="h-16 px-6 border-b border-white/5 bg-[#080B12]/80 backdrop-blur-md flex items-center justify-between sticky top-0 z-20">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="md:hidden p-2 text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav className="hidden sm:flex items-center gap-1.5 text-xs text-text-secondary">
          <Link to="/dashboard" className="hover:text-text-primary transition-colors">
            Home
          </Link>
          {breadcrumbItems.map((item, idx) => (
            <React.Fragment key={item.url}>
              <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0" />
              {idx === breadcrumbItems.length - 1 ? (
                <span className="font-semibold text-text-primary">{item.label}</span>
              ) : (
                <Link to={item.url} className="hover:text-text-primary transition-colors">
                  {item.label}
                </Link>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Right: Client selector, Notifications, Profile */}
      <div className="flex items-center gap-3">
        {/* Client context switcher */}
        <ClientSelector />

        {/* Notifications */}
        <NotificationDropdown />

        {/* User profile dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-surface border border-transparent hover:border-white/5 transition-all focus:outline-none"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white font-bold text-xs flex items-center justify-center shadow-sm">
              {getInitials(user ? `${user.firstName} ${user.lastName}` : 'Admin')}
            </div>
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-surface-card border border-white/10 shadow-2xl p-2 z-50 animate-in fade-in-50 zoom-in-95">
              <div className="p-3 border-b border-white/5">
                <p className="text-xs font-semibold text-text-primary">
                  {user ? `${user.firstName} ${user.lastName}` : 'LinkPlotting User'}
                </p>
                <p className="text-[11px] text-text-secondary truncate mt-0.5">
                  {user?.email || 'admin@linkplotting.demo'}
                </p>
                {currentOrganization && (
                  <div className="mt-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/5 text-[11px] text-text-secondary">
                    <Building className="w-3.5 h-3.5 text-accent" />
                    <span className="truncate font-medium">{currentOrganization.name}</span>
                  </div>
                )}
              </div>

              {/* Organization switch if multiple */}
              {organizations && organizations.length > 1 && (
                <div className="py-2 border-b border-white/5 px-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-text-secondary/70 px-2 block mb-1">
                    Switch Organization
                  </span>
                  {organizations.map((org) => (
                    <button
                      key={org.id}
                      onClick={() => {
                        setCurrentOrganization(org);
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-xs hover:bg-surface text-text-secondary hover:text-text-primary flex items-center justify-between"
                    >
                      <span className="truncate">{org.name}</span>
                      {currentOrganization?.id === org.id && (
                        <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    navigate('/settings/team');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg hover:bg-surface text-text-secondary hover:text-text-primary transition-colors"
                >
                  <User className="w-4 h-4 text-text-secondary" />
                  <span>Profile & Team</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    navigate('/settings/integrations');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg hover:bg-surface text-text-secondary hover:text-text-primary transition-colors"
                >
                  <Settings className="w-4 h-4 text-text-secondary" />
                  <span>Settings & APIs</span>
                </button>

                <div className="pt-1 mt-1 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg hover:bg-rose-500/10 text-rose-400 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
