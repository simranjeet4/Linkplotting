import React from 'react';
import { OpportunitiesPage } from './OpportunitiesPage';

export const UnlinkedMentionsPage: React.FC = () => {
  return (
    <OpportunitiesPage
      forcedType="UNLINKED_MENTION"
      pageTitle="Unlinked Brand Mentions"
      pageDescription="Articles, news pieces, and reviews referencing your brand name without an active hyperlink back to your site."
    />
  );
};
