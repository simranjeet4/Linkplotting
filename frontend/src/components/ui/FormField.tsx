import React from 'react';
import { cn } from '../../lib/utils';

interface FormFieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  hint,
  required,
  className,
  children,
}) => {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-text-secondary">
          {label}
          {required && <span className="text-rose-400 ml-1">*</span>}
        </label>
        {!required && (
          <span className="text-[11px] text-text-secondary/60">Optional</span>
        )}
      </div>

      {children}

      {error ? (
        <p className="text-xs text-rose-400 font-medium animate-in fade-in-50">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-secondary/70">{hint}</p>
      ) : null}
    </div>
  );
};
