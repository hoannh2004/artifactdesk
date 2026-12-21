import { LayoutGrid, List } from 'lucide-react';
import type { ViewMode } from '../types';

const views = [
  { id: 'grid', label: 'Dạng lưới', icon: LayoutGrid },
  { id: 'list', label: 'Dạng danh sách', icon: List }
] as const;

export function ViewToggle({ view, onChange }: { view: ViewMode; onChange: (view: ViewMode) => void }) {
  return (
    <div role="group" aria-label="Kiểu hiển thị" className="flex h-11 items-center gap-0.5 rounded-full bg-raised p-1">
      {views.map(({ id, label, icon: Icon }) => (
        <button
          key={id} type="button" aria-label={label} title={label} aria-pressed={view === id} onClick={() => onChange(id)}
          className="grid h-full w-9 max-sm:w-8 place-items-center rounded-full text-muted transition-colors duration-150 hover:text-ink
            aria-pressed:bg-soft-hover aria-pressed:text-ink"
        >
          <Icon size={16} aria-hidden />
        </button>
      ))}
    </div>
  );
}
