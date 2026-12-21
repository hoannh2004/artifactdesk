import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn('min-h-12 w-full rounded-2xl border border-transparent bg-field px-4 py-2 text-base font-normal hover:border-line-strong', className)} {...props} />;
}
