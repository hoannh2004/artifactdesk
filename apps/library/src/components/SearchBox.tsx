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
    <label className="flex h-13 w-full items-center gap-2.5 rounded-full bg-white pr-4 pl-5 text-[#5c5c5c]
      has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#1e1e1e] md:w-90">
      <Search size={16} aria-hidden className="shrink-0" />
      <input
        ref={input} type="search" value={value} aria-label="Tìm kiếm" aria-keyshortcuts="Control+F" placeholder="Tìm kiếm"
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 grow bg-transparent text-base text-[#1e1e1e] outline-none placeholder:text-[#5c5c5c]"
      />
      <span aria-hidden className="flex gap-1 max-sm:hidden">
        {['Ctrl', 'F'].map((key) => (
          <kbd key={key} className="rounded-md bg-[#f3f3f3] px-1.5 font-sans text-[11px] leading-[18px]">{key}</kbd>
        ))}
      </span>
    </label>
  );
}
