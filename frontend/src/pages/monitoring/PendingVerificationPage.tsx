import React from 'react';
import { LiveBacklinksPage } from './LiveBacklinksPage';

export const PendingVerificationPage: React.FC = () => {
  return (
    <LiveBacklinksPage
      forcedStatus="PENDING_VERIFICATION"
      pageTitle="Pending Backlink Verification"
      pageDescription="Newly reported or manually submitted links queued for initial HTTP bot inspection."
    />
  );
};
