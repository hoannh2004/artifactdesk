import { Plus } from 'lucide-react';
import { artifactTypes } from '../lib/artifact-types';
import type { ArtifactType } from '../types';
import { CREATE_MENU } from './CreateNewButton';
import { CreateTile } from './CreateTile';
import { useOpenMenu } from './Dropdown';

export function CreateTileRow({ onCreate }: { onCreate: (type: ArtifactType) => void }) {
  const [, setOpenMenu] = useOpenMenu();
  return (
    <section aria-labelledby="create-heading" className="mt-8 max-sm:mt-6">
      <h2 id="create-heading" className="text-sm font-semibold">Tạo thứ gì đó mới</h2>
      {/* Phần đệm bù bằng margin âm để vùng cuộn không cắt mất bóng và viền focus của ô. */}
      <div className="-mx-10 -mb-3 flex gap-3 overflow-x-auto px-10 pt-3 pb-3 [scrollbar-width:none] max-sm:-mx-5 max-sm:px-5">
        {artifactTypes.map(({ id, label, icon }) => (
          <CreateTile key={id} type={id} label={label} icon={icon} onCreate={() => onCreate(id)} />
        ))}
        <button
          type="button" aria-label="Mở menu Tạo mới" aria-haspopup="menu" onClick={() => setOpenMenu(CREATE_MENU)}
          className="group h-[92px] w-12 shrink-0 rounded-[22px] focus-visible:outline-[#1e1e1e]"
        >
          <span className="grid h-full place-items-center rounded-[22px] bg-[#1e1e1e] text-white transition duration-150
            group-hover:-translate-y-0.5 group-active:scale-[0.98]"><Plus size={18} aria-hidden /></span>
        </button>
      </div>
    </section>
  );
}
