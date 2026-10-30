import React from 'react';
import { OpportunitiesPage } from './OpportunitiesPage';

export const DirectoriesPage: React.FC = () => {
  return (
    <OpportunitiesPage
      forcedType="BUSINESS_DIRECTORY"
      pageTitle="Business & Software Directories"
      pageDescription="Verified niche catalogues, software comparison indexes, and authoritative business citation profiles."
    />
  );
};
