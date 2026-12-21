import { LayoutGrid, List } from 'lucide-react';
import type { ViewMode } from '../types';

const views = [
  { id: 'grid', label: 'Dạng lưới', icon: LayoutGrid },
  { id: 'list', label: 'Dạng danh sách', icon: List }
] as const;

export function ViewToggle({ view, onChange }: { view: ViewMode; onChange: (view: ViewMode) => void }) {
  return (
    <div role="group" aria-label="Kiểu hiển thị" className="flex h-9 items-center gap-0.5 rounded-[10px] bg-soft p-[3px]">
      {views.map(({ id, label, icon: Icon }) => (
        <button
          key={id} type="button" aria-label={label} title={label} aria-pressed={view === id} onClick={() => onChange(id)}
          className="grid h-full w-8 place-items-center rounded-[7px] border border-transparent text-muted transition-colors duration-150 hover:text-ink
            aria-pressed:border-line aria-pressed:bg-raised aria-pressed:text-ink aria-pressed:shadow-xs"
        >
          <Icon size={16} aria-hidden />
        </button>
      ))}
    </div>
  );
}
