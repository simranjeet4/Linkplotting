import React from 'react';
import { LiveBacklinksPage } from './LiveBacklinksPage';

export const LostBacklinksPage: React.FC = () => {
  return (
    <LiveBacklinksPage
      forcedStatus="LOST"
      pageTitle="Lost & Degraded Backlinks"
      pageDescription="Backlinks that previously existed but were removed, altered, or returned 404/500 errors upon recent crawl verification."
    />
  );
};
