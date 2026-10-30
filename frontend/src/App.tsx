import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { AppLayout } from './components/layout/AppLayout';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Dashboard
import { DashboardPage } from './pages/dashboard/DashboardPage';

// Clients
import { ClientsListPage } from './pages/clients/ClientsListPage';
import { AddClientPage } from './pages/clients/AddClientPage';
import { ClientDetailPage } from './pages/clients/ClientDetailPage';

// Discovery
import { NewDiscoveryPage } from './pages/discovery/NewDiscoveryPage';
import { DiscoveryHistoryPage } from './pages/discovery/DiscoveryHistoryPage';
import { CampaignDetailPage } from './pages/discovery/CampaignDetailPage';

// Opportunities & AI Auto-Poster
import { OpportunitiesPage } from './pages/opportunities/OpportunitiesPage';
import { GuestPostingPage } from './pages/opportunities/GuestPostingPage';
import { ResourcePagesPage } from './pages/opportunities/ResourcePagesPage';
import { DirectoriesPage } from './pages/opportunities/DirectoriesPage';
import { BrokenLinksPage } from './pages/opportunities/BrokenLinksPage';
import { UnlinkedMentionsPage } from './pages/opportunities/UnlinkedMentionsPage';
import { AutoPosterPage } from './pages/opportunities/AutoPosterPage';

// Competitor
import { CompetitorIntelligencePage } from './pages/competitor/CompetitorIntelligencePage';

// Outreach
import { EmailDraftsPage } from './pages/outreach/EmailDraftsPage';
import { CampaignsPage } from './pages/outreach/CampaignsPage';
import { SentEmailsPage } from './pages/outreach/SentEmailsPage';

// Monitoring
import { LiveBacklinksPage } from './pages/monitoring/LiveBacklinksPage';
import { LostBacklinksPage } from './pages/monitoring/LostBacklinksPage';
import { PendingVerificationPage } from './pages/monitoring/PendingVerificationPage';

// Reports
import { ReportsPage } from './pages/reports/ReportsPage';

// Settings & Billing
import { APIIntegrationsPage } from './pages/settings/APIIntegrationsPage';
import { TeamManagementPage } from './pages/settings/TeamManagementPage';
import { AutomationSettingsPage } from './pages/settings/AutomationSettingsPage';
import { EmailConfigPage } from './pages/settings/EmailConfigPage';
import { BillingPage } from './pages/settings/BillingPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected Routes inside AppLayout */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />

        {/* Clients */}
        <Route path="clients" element={<ClientsListPage />} />
        <Route path="clients/new" element={<AddClientPage />} />
        <Route path="clients/:id" element={<ClientDetailPage />} />

        {/* Discovery */}
        <Route path="discovery/new" element={<NewDiscoveryPage />} />
        <Route path="discovery/history" element={<DiscoveryHistoryPage />} />
        <Route path="discovery/campaigns/:id" element={<CampaignDetailPage />} />
        <Route path="discovery/scheduled" element={<AutomationSettingsPage />} />

        {/* Opportunities & Auto-Poster */}
        <Route path="opportunities" element={<OpportunitiesPage />} />
        <Route path="opportunities/autopost" element={<AutoPosterPage />} />
        <Route path="opportunities/guest-posting" element={<GuestPostingPage />} />
        <Route path="opportunities/resource-pages" element={<ResourcePagesPage />} />
        <Route path="opportunities/directories" element={<DirectoriesPage />} />
        <Route path="opportunities/broken-links" element={<BrokenLinksPage />} />
        <Route path="opportunities/unlinked-mentions" element={<UnlinkedMentionsPage />} />

        {/* Competitor Intelligence */}
        <Route path="competitor" element={<CompetitorIntelligencePage />} />

        {/* Outreach */}
        <Route path="outreach/drafts" element={<EmailDraftsPage />} />
        <Route path="outreach/campaigns" element={<CampaignsPage />} />
        <Route path="outreach/sent" element={<SentEmailsPage />} />
        <Route path="outreach/compose" element={<EmailDraftsPage />} />

        {/* Monitoring */}
        <Route path="monitoring/live" element={<LiveBacklinksPage />} />
        <Route path="monitoring/lost" element={<LostBacklinksPage />} />
        <Route path="monitoring/pending" element={<PendingVerificationPage />} />

        {/* Reports */}
        <Route path="reports" element={<ReportsPage />} />

        {/* Commercial Billing */}
        <Route path="billing" element={<BillingPage />} />

        {/* Settings */}
        <Route path="settings/integrations" element={<APIIntegrationsPage />} />
        <Route path="settings/team" element={<TeamManagementPage />} />
        <Route path="settings/automation" element={<AutomationSettingsPage />} />
        <Route path="settings/email" element={<EmailConfigPage />} />
        <Route path="settings/billing" element={<BillingPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
