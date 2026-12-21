'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

const doubleClickMs = 700;

/** Asks for a second, separate click before doing something that cannot be undone. */
export function ConfirmButton({ label, question, onConfirm }: { label: string; question: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  const askedAt = useRef(0);
  return <Button type="button" variant="outline" className={asking ? 'border-transparent bg-danger text-on-danger' : undefined}
    onBlur={() => setAsking(false)}
    onClick={({ timeStamp }) => {
      if (!asking) {
        askedAt.current = timeStamp;
        setAsking(true);
      } else if (timeStamp - askedAt.current > doubleClickMs) {
        setAsking(false);
        onConfirm();
      }
    }}>{asking ? question : label}</Button>;
}
