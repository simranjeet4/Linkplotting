import React from 'react';
import { OpportunitiesPage } from './OpportunitiesPage';

export const ResourcePagesPage: React.FC = () => {
  return (
    <OpportunitiesPage
      forcedType="RESOURCE_PAGE"
      pageTitle="Resource Pages & Curated Lists"
      pageDescription="Industry resource directories, roundups, and tool recommendations suitable for high-value link insertion pitches."
    />
  );
};
