import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cn('rounded-[32px] bg-surface p-6 sm:p-8', className)} {...props} />;
}
