import React from 'react';
import { OpportunitiesPage } from './OpportunitiesPage';

export const GuestPostingPage: React.FC = () => {
  return (
    <OpportunitiesPage
      forcedType="GUEST_POST"
      pageTitle="Guest Posting Opportunities"
      pageDescription="Targets with verified editorial contributor programs, 'write for us' guidelines, and high domain authority."
    />
  );
};
