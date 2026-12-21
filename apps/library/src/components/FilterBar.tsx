import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { artifactTypes, typeInfo } from '../lib/artifact-types';
import type { ArtifactType, OwnerFilter, SortMode, ViewMode } from '../types';
import { Dropdown } from './Dropdown';
import { ViewToggle } from './ViewToggle';

export type Filters = { type: ArtifactType | 'all'; owner: OwnerFilter; sort: SortMode };

const owners: Record<OwnerFilter, string> = { anyone: 'Bất kỳ ai', me: 'Bạn tạo', others: 'Được chia sẻ với bạn' };
const sorts: Record<SortMode, string> = { manual: 'Thứ tự của bạn', opened: 'Mở gần đây nhất', title: 'Tên từ A đến Z' };
const button = 'flex h-9 items-center gap-1 rounded-[10px] px-2.5 text-sm text-ink transition-colors duration-150 hover:bg-soft aria-expanded:bg-soft';

export function FilterBar({ filters, onChange, view, onViewChange, children }: {
  filters: Filters;
  onChange: (change: Partial<Filters>) => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  children: ReactNode;
}) {
  const typeLabel = filters.type === 'all' ? 'Loại' : typeInfo(filters.type).label;
  return (
    <div className="flex flex-wrap items-center gap-2 max-sm:gap-1.5">
      <Dropdown
        id="type" label={filters.type === 'all' ? 'Loại' : `Loại: ${typeLabel}`} triggerClassName={button}
        items={[
          { id: 'all', label: 'Tất cả các loại', checked: filters.type === 'all', onSelect: () => onChange({ type: 'all' }) },
          { type: 'separator' },
          ...artifactTypes.map(({ id, label, icon }) => ({
            id, label, icon, tone: id, checked: filters.type === id, onSelect: () => onChange({ type: id })
          }))
        ]}
      >
        {typeLabel}<ChevronDown size={16} aria-hidden className="text-muted" />
      </Dropdown>
      <Dropdown
        id="owner" label={owners[filters.owner]} triggerClassName={button}
        items={(Object.keys(owners) as OwnerFilter[]).map((id) => ({
          id, label: owners[id], checked: filters.owner === id, onSelect: () => onChange({ owner: id })
        }))}
      >
        {owners[filters.owner]}<ChevronDown size={16} aria-hidden className="text-muted" />
      </Dropdown>
      <ViewToggle view={view} onChange={onViewChange} />
      <Dropdown
        id="sort" label={`Sắp xếp: ${sorts[filters.sort]}`} align="right"
        triggerClassName={`grid size-9 place-items-center rounded-[10px] transition-colors duration-150 hover:bg-soft aria-expanded:bg-soft ${filters.sort === 'manual' ? '' : 'bg-soft'}`}
        items={(Object.keys(sorts) as SortMode[]).map((id) => ({
          id, label: sorts[id], checked: filters.sort === id, onSelect: () => onChange({ sort: id })
        }))}
      >
        <SlidersHorizontal size={17} aria-hidden />
      </Dropdown>
      {children}
    </div>
  );
}
