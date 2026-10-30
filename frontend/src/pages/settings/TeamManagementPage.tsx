import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  Trash2,
  Mail,
} from 'lucide-react';
import { Role, OrganizationMember } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, Column } from '../../components/ui/DataTable';
import { FormField } from '../../components/ui/FormField';
import { getInitials, formatDate } from '../../lib/utils';
import { toast } from 'sonner';

export const TeamManagementPage: React.FC = () => {
  const [members, setMembers] = useState<OrganizationMember[]>([
    {
      id: 'mem-1',
      userId: 'usr-1',
      organizationId: 'org-1',
      role: 'ADMIN',
      joinedAt: '2025-01-15T10:00:00Z',
      user: {
        id: 'usr-1',
        email: 'admin@linkplotting.demo',
        firstName: 'Alex',
        lastName: 'Rivers',
        createdAt: '2025-01-15T10:00:00Z',
      },
    },
    {
      id: 'mem-2',
      userId: 'usr-2',
      organizationId: 'org-1',
      role: 'SEO_MANAGER',
      joinedAt: '2025-02-01T12:30:00Z',
      user: {
        id: 'usr-2',
        email: 'sarah.seo@linkplotting.demo',
        firstName: 'Sarah',
        lastName: 'Jenkins',
        createdAt: '2025-02-01T12:30:00Z',
      },
    },
    {
      id: 'mem-3',
      userId: 'usr-3',
      organizationId: 'org-1',
      role: 'SEO_EXECUTIVE',
      joinedAt: '2025-03-10T09:15:00Z',
      user: {
        id: 'usr-3',
        email: 'marcus.outreach@linkplotting.demo',
        firstName: 'Marcus',
        lastName: 'Vance',
        createdAt: '2025-03-10T09:15:00Z',
      },
    },
  ]);

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('SEO_EXECUTIVE');

  const handleRoleChange = (memberId: string, newRole: Role) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
    );
    toast.success('Member role updated');
  };

  const handleRemoveMember = (memberId: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    toast.success('Team member removed');
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;

    const newMember: OrganizationMember = {
      id: `mem-${Date.now()}`,
      userId: `usr-${Date.now()}`,
      organizationId: 'org-1',
      role: inviteRole,
      joinedAt: new Date().toISOString(),
      user: {
        id: `usr-${Date.now()}`,
        email: inviteEmail,
        firstName: inviteEmail.split('@')[0],
        lastName: 'Team',
        createdAt: new Date().toISOString(),
      },
    };

    setMembers([...members, newMember]);
    setIsInviteOpen(false);
    setInviteEmail('');
    toast.success(`Invitation dispatched to ${inviteEmail}`);
  };

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'SEO_MANAGER':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'SEO_EXECUTIVE':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      default:
        return 'bg-surface text-text-secondary border-white/5';
    }
  };

  const columns: Column<OrganizationMember>[] = [
    {
      key: 'user',
      header: 'Team Member',
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-surface border border-white/10 font-bold text-xs flex items-center justify-center text-text-primary">
            {getInitials(`${row.user.firstName} ${row.user.lastName}`)}
          </div>
          <div className="flex flex-col truncate">
            <span className="font-semibold text-text-primary text-xs">
              {row.user.firstName} {row.user.lastName}
            </span>
            <span className="text-[11px] text-text-secondary truncate mt-0.5">
              {row.user.email}
            </span>
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'role',
      header: 'Role / Access',
      cell: (row) => (
        <select
          value={row.role}
          onChange={(e) => handleRoleChange(row.id, e.target.value as Role)}
          className={`px-2.5 py-1 text-xs rounded-lg border font-semibold bg-surface-card focus:outline-none ${getRoleBadge(
            row.role
          )}`}
        >
          <option value="ADMIN">Admin</option>
          <option value="SEO_MANAGER">SEO Manager</option>
          <option value="SEO_EXECUTIVE">SEO Executive</option>
          <option value="VIEWER">Viewer</option>
        </select>
      ),
    },
    {
      key: 'joinedAt',
      header: 'Joined',
      cell: (row) => (
        <span className="text-[11px] text-text-secondary">
          {formatDate(row.joinedAt)}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (row) => (
        <button
          onClick={() => handleRemoveMember(row.id)}
          disabled={row.role === 'ADMIN'}
          className="p-1.5 rounded-lg text-text-secondary hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          title="Remove Member"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Members & Roles"
        description="Invite agency colleagues, assign campaign responsibilities, and manage access privileges"
        actions={
          <button
            onClick={() => setIsInviteOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold shadow-md transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite Colleague</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={members}
        keyExtractor={(m) => m.id}
        emptyTitle="No team members"
        emptyDescription="Invite your team members to collaborate on client backlink campaigns."
        emptyIcon={Users}
      />

      {/* Invite Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-50">
          <div className="relative w-full max-w-md rounded-2xl bg-surface-card border border-white/10 p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-text-primary mb-1">
              Invite Team Member
            </h3>
            <p className="text-xs text-text-secondary mb-4">
              Send an email invitation link with customized access rights.
            </p>

            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <FormField label="Email Address" required>
                <div className="relative">
                  <Mail className="w-4 h-4 text-text-secondary absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="email"
                    placeholder="colleague@agency.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                    required
                  />
                </div>
              </FormField>

              <FormField label="Organization Role" required>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as Role)}
                  className="w-full px-3 py-2 text-xs bg-surface border border-white/10 rounded-lg text-text-primary focus:outline-none focus:border-accent"
                >
                  <option value="ADMIN">Admin – Full access to settings & billing</option>
                  <option value="SEO_MANAGER">SEO Manager – Run discovery & approve outreach</option>
                  <option value="SEO_EXECUTIVE">SEO Executive – Review opportunities & draft pitches</option>
                  <option value="VIEWER">Viewer – Read-only dashboard & report access</option>
                </select>
              </FormField>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsInviteOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-surface text-text-secondary hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-accent hover:bg-accent-hover text-white shadow-md transition-all"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
