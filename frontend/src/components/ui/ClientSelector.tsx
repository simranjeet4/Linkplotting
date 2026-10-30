import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClients } from '../../hooks/useClients';
import { Building2, ChevronDown, Check, Plus, Globe } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ClientSelectorProps {
  allowClear?: boolean;
  className?: string;
}

export const ClientSelector: React.FC<ClientSelectorProps> = ({
  allowClear = true,
  className,
}) => {
  const navigate = useNavigate();
  const { clients, selectedClientId, setSelectedClientId } = useClients();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedClient = clients.find((c) => c.id === selectedClientId);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const safeClients = Array.isArray(clients) ? clients : [];
  const searchLower = (search || '').toLowerCase();

  const filteredClients = safeClients.filter((c) => {
    const nameMatch = (c?.name || '').toLowerCase().includes(searchLower);
    const siteStr = c?.website || (c as any)?.websiteUrl || '';
    const websiteMatch = siteStr.toLowerCase().includes(searchLower);
    return nameMatch || websiteMatch;
  });

  return (
    <div className={cn('relative', className)} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-surface border border-white/10 hover:border-white/20 text-sm font-medium text-text-primary transition-all duration-150 focus:outline-none focus:ring-1 focus:ring-accent min-w-[200px] justify-between"
      >
        <div className="flex items-center gap-2 truncate">
          <Building2 className="w-4 h-4 text-accent shrink-0" />
          <span className="truncate">
            {selectedClient ? selectedClient.name : 'All Clients'}
          </span>
        </div>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-text-secondary shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 rounded-xl bg-surface-card border border-white/10 shadow-2xl py-2 z-50 animate-in fade-in-50 zoom-in-95">
          <div className="px-3 pb-2 border-b border-white/5">
            <input
              type="text"
              placeholder="Search clients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-surface rounded-md border border-white/10 text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:border-accent"
              autoFocus
            />
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {allowClear && (
              <button
                type="button"
                onClick={() => {
                  setSelectedClientId(null);
                  setIsOpen(false);
                }}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-surface-hover transition-colors',
                  selectedClientId === null ? 'text-accent font-semibold' : 'text-text-secondary'
                )}
              >
                <span>All Clients</span>
                {selectedClientId === null && <Check className="w-3.5 h-3.5 text-accent" />}
              </button>
            )}

            {filteredClients.map((client) => {
              const isSelected = client.id === selectedClientId;
              const displayUrl = client.website || (client as any).websiteUrl || '';
              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => {
                    setSelectedClientId(client.id);
                    setIsOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-surface-hover transition-colors group',
                    isSelected ? 'text-accent font-medium bg-accent/5' : 'text-text-primary'
                  )}
                >
                  <div className="flex flex-col truncate pr-2">
                    <span className="font-medium truncate">{client.name}</span>
                    <span className="text-[11px] text-text-secondary flex items-center gap-1 truncate">
                      <Globe className="w-3 h-3 text-text-secondary/70 shrink-0" />
                      <span className="truncate">{displayUrl}</span>
                    </span>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                </button>
              );
            })}

            {filteredClients.length === 0 && (
              <div className="px-3 py-4 text-center text-xs text-text-secondary">
                No clients match &quot;{search}&quot;
              </div>
            )}
          </div>

          <div className="pt-2 px-2 border-t border-white/5">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/clients/new');
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium text-accent hover:bg-accent/10 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New Client
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
