import React from 'react';
import { Unlink, Info } from 'lucide-react';
import { OpportunitiesPage } from './OpportunitiesPage';

export const BrokenLinksPage: React.FC = () => {
  return (
    <div className="space-y-4">
      {/* Workflow Explanation Banner */}
      <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3">
        <Unlink className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <div className="text-xs">
          <p className="font-bold text-rose-300">
            Broken Link Building Workflow
          </p>
          <p className="text-text-secondary mt-1 leading-relaxed">
            LinkPlotting automatically inspects high-ranking resource lists and industry guides to locate outbound links returning 404 Dead Link or DNS Failure errors. Pitch webmasters to fix their degraded user experience by swapping the dead resource for your client&apos;s authoritative guide or tool.
          </p>
        </div>
      </div>

      <OpportunitiesPage
        forcedType="BROKEN_LINK"
        pageTitle="Broken Link Opportunities"
        pageDescription="Dead competitor links and 404 resources ready for value-add replacement outreach."
      />
    </div>
  );
};
