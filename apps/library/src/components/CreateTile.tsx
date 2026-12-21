import type { LucideIcon } from 'lucide-react';
import type { ArtifactType } from '../types';

export function CreateTile({ type, label, icon: Icon, onCreate }: {
  type: ArtifactType;
  label: string;
  icon: LucideIcon;
  onCreate: () => void;
}) {
  return (
    <button type="button" data-type={type} onClick={onCreate} className="group w-[124px] shrink-0 rounded-[22px] text-left focus-visible:outline-[#1e1e1e]">
      <span className="grid h-[92px] place-items-center rounded-[22px] bg-white transition duration-150
        group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_22px_#7c1f2f33] group-active:scale-[0.98]">
        <span className="grid size-13 place-items-center rounded-2xl bg-shape text-[#1e1e1e]"><Icon size={26} strokeWidth={2} aria-hidden /></span>
      </span>
      <span className="mt-2 block text-sm font-semibold">{label}</span>
    </button>
  );
}
