import { Plus } from 'lucide-react';
import { artifactTypes } from '../lib/artifact-types';
import type { ArtifactType } from '../types';
import { CREATE_MENU } from './CreateNewButton';
import { CreateTile } from './CreateTile';
import { useOpenMenu } from './Dropdown';

export function CreateTileRow({ onCreate }: { onCreate: (type: ArtifactType) => void }) {
  const [, setOpenMenu] = useOpenMenu();
  return (
    <section aria-labelledby="create-heading" className="mt-8">
      <h2 id="create-heading" className="text-xs leading-4 text-muted">Tạo thứ gì đó mới</h2>
      {/* Phần đệm bù bằng margin âm để vùng cuộn không cắt mất bóng và viền focus của ô. */}
      <div className="-mx-6 -mb-3 flex gap-2 overflow-x-auto px-6 pt-3 pb-3 [scrollbar-width:none] max-sm:-mx-4 max-sm:px-4">
        {artifactTypes.map(({ id, label, icon }, index) => (
          <CreateTile key={id} type={id} label={label} icon={icon} rotate={index * 37} onCreate={() => onCreate(id)} />
        ))}
        <button
          type="button" aria-label="Mở menu Tạo mới" aria-haspopup="menu" onClick={() => setOpenMenu(CREATE_MENU)}
          className="grid h-[84px] w-10 shrink-0 place-items-center rounded-2xl bg-soft text-muted transition duration-150
            hover:-translate-y-0.5 hover:bg-soft-hover hover:text-ink active:scale-[0.98]"
        >
          <Plus size={18} aria-hidden />
        </button>
      </div>
    </section>
  );
}
