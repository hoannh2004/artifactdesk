import { useReorderAnimation } from '../lib/use-reorder-animation';
import type { Artifact, ViewMode } from '../types';
import { ArtifactCard } from './ArtifactCard';

const layout = {
  grid: 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3',
  list: 'grid gap-2'
};

export function ArtifactGrid({ artifacts, view, reorderable, onSwap, onCopied }: {
  artifacts: Artifact[];
  view: ViewMode;
  reorderable: boolean;
  onSwap: (first: string, second: string) => void;
  onCopied: (success: boolean) => void;
}) {
  const list = useReorderAnimation(artifacts.map(({ id }) => id));
  const move = (from: number, to: number) => reorderable && artifacts[to]
    ? () => onSwap(artifacts[from].id, artifacts[to].id)
    : undefined;
  return (
    <ul ref={list} className={`relative ${layout[view]}`}>
      {artifacts.map((artifact, index) => (
        <li key={artifact.id} className="min-w-0">
          <ArtifactCard
            artifact={artifact} view={view} onCopied={onCopied}
            onMoveLeft={move(index, index - 1)} onMoveRight={move(index, index + 1)}
          />
        </li>
      ))}
    </ul>
  );
}

export function GridSkeleton({ view }: { view: ViewMode }) {
  return (
    <div role="status" aria-label="Đang tải" className={`animate-pulse ${layout[view]}`}>
      {Array.from({ length: 6 }, (_, index) => view === 'grid' ? (
        <div key={index} className="rounded-[28px] bg-raised p-2.5">
          <div className="h-[184px] rounded-[20px] bg-soft" />
          <div className="mx-2 mt-4 h-5 w-3/4 rounded-full bg-soft" />
          <div className="mx-2 mt-2 mb-2.5 h-4 w-1/3 rounded-full bg-soft" />
        </div>
      ) : (
        <div key={index} className="flex h-16 items-center gap-3 rounded-[20px] bg-raised px-3">
          <div className="size-11 rounded-[13px] bg-soft" /><div className="h-4 w-1/2 rounded-full bg-soft" />
        </div>
      ))}
    </div>
  );
}
