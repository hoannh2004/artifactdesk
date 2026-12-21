import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { tabs } from '../data';
import type { TabId } from '../types';

export function TabNav({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState({ left: 0, width: 0 });

  // Một nền dùng chung trượt tới tab đang chọn. Đo lại khi font tải xong làm chữ đổi bề rộng.
  useLayoutEffect(() => {
    const measure = () => {
      const tab = list.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (tab) setLine({ left: tab.offsetLeft, width: tab.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const tab of list.current?.querySelectorAll('[role="tab"]') ?? []) observer.observe(tab);
    return () => observer.disconnect();
  }, [active]);

  function navigate(event: KeyboardEvent) {
    const index = tabs.findIndex(({ id }) => id === active);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length];
    onChange(tab.id);
    document.getElementById(`tab-${tab.id}`)?.focus();
  }

  return (
    <div className="max-w-full overflow-x-auto p-1 -m-1 [scrollbar-width:none]">
      <div ref={list} role="tablist" aria-label="Thư viện" className="relative isolate flex w-max gap-1 rounded-full bg-raised p-1" onKeyDown={navigate}>
        {tabs.map(({ id, label }) => (
          <button
            key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={active === id} aria-controls="library-panel"
            tabIndex={active === id ? 0 : -1} onClick={() => onChange(id)}
            className="h-10 rounded-full px-4 text-sm font-semibold text-muted transition-colors duration-150 hover:text-ink aria-selected:text-on-solid"
          >
            {label}
          </button>
        ))}
        <span
          aria-hidden style={{ width: line.width, transform: `translateX(${line.left}px)` }}
          className="absolute top-1 bottom-1 left-0 -z-10 rounded-full bg-solid transition-[transform,width] duration-200 ease-out"
        />
      </div>
    </div>
  );
}
