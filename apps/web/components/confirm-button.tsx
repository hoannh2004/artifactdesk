'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

/** Asks for a second click before doing something that cannot be undone. */
export function ConfirmButton({ label, question, onConfirm }: { label: string; question: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  return <Button type="button" variant="outline" className={asking ? 'border-transparent bg-danger text-on-danger' : undefined}
    onBlur={() => setAsking(false)}
    onClick={() => {
      if (asking) onConfirm();
      setAsking(!asking);
    }}>{asking ? question : label}</Button>;
}
