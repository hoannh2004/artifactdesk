import { Search } from 'lucide-react';
import { useEffect, useRef } from 'react';

export function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'f' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener('keydown', focus);
    return () => window.removeEventListener('keydown', focus);
  }, []);

  return (
    <label className="flex h-9 w-full items-center gap-2 rounded-[10px] bg-soft pr-2 pl-3 text-muted
      has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#5b8def] sm:w-60">
      <Search size={16} aria-hidden className="shrink-0" />
      <input
        ref={input} type="search" value={value} aria-label="Tìm kiếm" aria-keyshortcuts="Control+F" placeholder="Tìm kiếm"
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 grow bg-transparent text-base text-ink outline-none placeholder:text-muted sm:text-sm"
      />
      <span aria-hidden className="flex gap-1 max-sm:hidden">
        {['Ctrl', 'F'].map((key) => (
          <kbd key={key} className="rounded-[5px] border border-line bg-raised px-1.5 font-sans text-[11px] leading-[18px]">{key}</kbd>
        ))}
      </span>
    </label>
  );
}
