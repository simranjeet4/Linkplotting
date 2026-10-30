import React from 'react';
import { OpportunityType } from '../../types';
import { cn, getOpportunityTypeConfig } from '../../lib/utils';
import { 
  PenTool, 
  Bookmark, 
  FolderGit2, 
  Unlink, 
  MessageSquareQuote, 
  Link as LinkIcon 
} from 'lucide-react';

interface OpportunityTypeBadgeProps {
  type: OpportunityType;
  className?: string;
  showIcon?: boolean;
}

export const OpportunityTypeBadge: React.FC<OpportunityTypeBadgeProps> = ({
  type,
  className,
  showIcon = true,
}) => {
  const config = getOpportunityTypeConfig(type);

  const renderIcon = () => {
    switch (type) {
      case 'GUEST_POST':
        return <PenTool className="w-3.5 h-3.5" />;
      case 'RESOURCE_PAGE':
        return <Bookmark className="w-3.5 h-3.5" />;
      case 'BUSINESS_DIRECTORY':
        return <FolderGit2 className="w-3.5 h-3.5" />;
      case 'BROKEN_LINK':
        return <Unlink className="w-3.5 h-3.5" />;
      case 'UNLINKED_MENTION':
        return <MessageSquareQuote className="w-3.5 h-3.5" />;
      default:
        return <LinkIcon className="w-3.5 h-3.5" />;
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-white/5',
        config.badgeBg,
        config.badgeText,
        className
      )}
    >
      {showIcon && renderIcon()}
      <span>{config.label}</span>
    </span>
  );
};
