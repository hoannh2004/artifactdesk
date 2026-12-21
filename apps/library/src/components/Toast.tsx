import { useCallback, useRef, useState } from 'react';

export function useToast() {
  const [message, setMessage] = useState('');
  const timer = useRef(0);
  const show = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = window.setTimeout(() => setMessage(''), 2000);
  }, []);
  return { message, show };
}

/** Vùng role="status" luôn có mặt để trình đọc màn hình đọc được thông báo mới. */
export function Toast({ message }: { message: string }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {message && <p className="animate-menu rounded-full bg-solid px-5 py-3 text-sm font-semibold text-on-solid shadow-menu">{message}</p>}
    </div>
  );
}
