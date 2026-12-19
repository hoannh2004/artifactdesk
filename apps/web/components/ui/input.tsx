import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn('w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus-visible:outline-violet-300', className)} {...props} />;
}
