import type { LucideIcon } from 'lucide-react';
import { useId } from 'react';
import type { ArtifactType } from '../types';

/** Nét vẽ tay rất mờ phủ sau icon. Mỗi loại xoay một góc khác để các ô không trùng hoa văn. */
function Doodles({ rotate }: { rotate: number }) {
  const id = useId();
  return (
    <svg aria-hidden className="absolute inset-0 size-full opacity-25" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <pattern id={id} width="66" height="58" patternUnits="userSpaceOnUse" patternTransform={`rotate(${rotate})`}>
        <path d="M4 11c3-5 6 4 9-1s6 4 9-1" />
        <path d="M37 6c5-3 11 0 10 5s-9 6-11 2 2-6 5-5" />
        <path d="m57 23 4 8-9-1 6-7" />
        <path d="M9 27c-1 5 0 9 1 12M4 34c4-1 8-1 12-2" />
        <path d="M27 27c5-1 9-1 12 0 1 4 1 7 0 11-4 1-8 1-12 0-1-4-1-7 0-11Z" />
        <path d="M49 46c3-3 5 3 8 0s4 2 6 0" />
        <path d="M20 50c2 3 5 4 9 2m-3-4 4 4-4 4" />
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} stroke="none" />
    </svg>
  );
}

export function CreateTile({ type, label, icon: Icon, rotate, onCreate }: {
  type: ArtifactType;
  label: string;
  icon: LucideIcon;
  rotate: number;
  onCreate: () => void;
}) {
  return (
    <button type="button" data-type={type} onClick={onCreate} className="group w-[120px] shrink-0 rounded-2xl text-left">
      <span className="relative grid h-[84px] place-items-center overflow-hidden rounded-2xl bg-tile text-tile-ink transition duration-150
        group-hover:-translate-y-0.5 group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] group-active:scale-[0.98]">
        <Doodles rotate={rotate} />
        <Icon size={32} strokeWidth={2} aria-hidden className="relative" />
      </span>
      <span className="mt-2 block text-[13px] leading-[18px] font-medium">{label}</span>
    </button>
  );
}
