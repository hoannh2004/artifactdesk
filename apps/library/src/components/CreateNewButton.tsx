import { AppWindow, ChevronDown, Ellipsis, FolderPlus, Plug, Plus } from 'lucide-react';
import { artifactTypes } from '../lib/artifact-types';
import type { ArtifactType } from '../types';
import { Dropdown, type MenuItem } from './Dropdown';

export const CREATE_MENU = 'create';

export function CreateNewButton({ onCreate, onUnavailable }: {
  onCreate: (type: ArtifactType) => void;
  onUnavailable: () => void;
}) {
  const types: MenuItem[] = artifactTypes.map(({ id, label, icon }) => ({ id, label, icon, tone: id, onSelect: () => onCreate(id) }));
  return (
    <Dropdown
      id={CREATE_MENU} label="Tạo mới" align="right" width={260}
      triggerClassName="flex h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover max-sm:w-11 max-sm:justify-center max-sm:px-0"
      items={[
        ...types.slice(0, 4),
        { id: 'more', label: 'Loại khác', icon: Ellipsis, children: types.slice(4) },
        { type: 'separator' },
        { id: 'app', label: 'Tạo ứng dụng của riêng bạn', icon: AppWindow, onSelect: onUnavailable },
        { id: 'folder', label: 'Thư mục mới', icon: FolderPlus, onSelect: onUnavailable },
        { type: 'separator' },
        { id: 'plugin', label: 'Thêm plugin tương tác', icon: Plug, onSelect: onUnavailable }
      ]}
    >
      <Plus size={18} aria-hidden className="sm:hidden" />
      <span className="max-sm:hidden">Tạo mới</span>
      <ChevronDown size={16} aria-hidden className="max-sm:hidden" />
    </Dropdown>
  );
}
