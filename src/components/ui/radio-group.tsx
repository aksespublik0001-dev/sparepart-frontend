'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type RadioGroupProps = {
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children: React.ReactNode;
};

export function RadioGroup({ value, onValueChange, className, children }: RadioGroupProps) {
  return (
    <div className={cn('grid gap-2', className)} role="radiogroup">
      {children}
    </div>
  );
}

type RadioGroupItemProps = {
  value: string;
  className?: string;
  id?: string;
};

export function RadioGroupItem({ value, className, id }: RadioGroupItemProps) {
  // Cari RadioGroup parent via context tidak diperlukan — kita pakai label wrapping
  // Component ini hanya render visual dot; state dihandle oleh label parent via onValueChange
  return (
    <input
      type="radio"
      id={id}
      value={value}
      className={cn(
        'h-4 w-4 shrink-0 rounded-full border border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
    />
  );
}