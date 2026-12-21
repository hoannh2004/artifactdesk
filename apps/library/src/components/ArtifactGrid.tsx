import { useReorderAnimation } from '../lib/use-reorder-animation';
import type { Artifact, ViewMode } from '../types';
import { ArtifactCard } from './ArtifactCard';

const layout = {
  grid: 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3',
  list: 'border-t border-line'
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
        <div key={index}>
          <div className="h-[170px] rounded-[20px] bg-soft" />
          <div className="mt-3 h-5 w-3/4 rounded-md bg-soft" />
          <div className="mt-1.5 h-4 w-1/3 rounded-md bg-soft" />
        </div>
      ) : (
        <div key={index} className="flex h-14 items-center gap-3 border-b border-line">
          <div className="size-10 rounded-[10px] bg-soft" /><div className="h-4 w-1/2 rounded-md bg-soft" />
        </div>
      ))}
    </div>
  );
}
