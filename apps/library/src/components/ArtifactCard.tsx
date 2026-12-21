import { Globe, Users } from 'lucide-react';
import { TODAY } from '../data';
import { typeInfo } from '../lib/artifact-types';
import { openedLabel } from '../lib/format';
import type { Artifact, ViewMode, Visibility } from '../types';
import { ArtifactPreview } from './ArtifactPreview';
import { artifactPath, ContextMenu, type CardActions } from './ContextMenu';

function VisibilityIcon({ visibility }: { visibility: Visibility }) {
  if (visibility === 'private') return null;
  const [Icon, label] = visibility === 'shared' ? [Users, 'Đã chia sẻ'] as const : [Globe, 'Công khai'] as const;
  return <Icon size={16} role="img" aria-label={label} aria-hidden={false} className="shrink-0 text-muted" />;
}

/** Liên kết phủ kín card bằng ::after, nên cả card bấm được mà nút "..." vẫn nằm riêng phía trên. */
function OpenLink({ artifact, className }: { artifact: Artifact; className: string }) {
  return (
    <a
      href={artifactPath(artifact.id)} title={artifact.title}
      className={`${className} block truncate text-[15px] leading-5 outline-none after:absolute after:inset-0
        focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[#5b8def]`}
    >
      {artifact.title}
    </a>
  );
}

export function ArtifactCard({ artifact, view, ...actions }: CardActions & { artifact: Artifact; view: ViewMode }) {
  const opened = openedLabel(artifact.openedAt, TODAY);

  if (view === 'list') {
    return (
      <article className="group relative flex h-14 items-center gap-3 border-b border-line">
        <div aria-hidden className="size-10 shrink-0 overflow-hidden rounded-[10px] bg-soft px-1 pt-1.5 transition-colors duration-150 group-hover:bg-soft-hover">
          <div className="h-full overflow-hidden rounded-t-[3px] [&>div]:rounded-t-[3px]"><ArtifactPreview artifact={artifact} size={1} /></div>
        </div>
        <h3 className="min-w-0 grow"><OpenLink artifact={artifact} className="after:rounded-lg" /></h3>
        <p className="w-32 shrink-0 text-muted max-md:hidden">{typeInfo(artifact.type).label}</p>
        <p className="w-32 shrink-0 text-muted max-sm:hidden">{opened}</p>
        <span className="grid w-4 shrink-0 place-items-center"><VisibilityIcon visibility={artifact.visibility} /></span>
        <ContextMenu artifact={artifact} view={view} {...actions} />
      </article>
    );
  }

  return (
    <article className="group relative">
      {/* Tờ giấy cao hơn phần còn lại của khung; overflow-hidden cắt nó ở đáy để trông như đang ló lên. */}
      <div aria-hidden className="h-[170px] overflow-hidden rounded-[20px] bg-soft pt-[35px] transition-colors duration-150 group-hover:bg-soft-hover">
        <div className="mx-auto h-full w-4/5 rounded-t-[8px] shadow-[0_1px_6px_rgba(0,0,0,0.06)]"><ArtifactPreview artifact={artifact} size={5} /></div>
      </div>
      <h3 className="mt-3"><OpenLink artifact={artifact} className="after:rounded-[20px]" /></h3>
      <div className="mt-0.5 flex items-center justify-between gap-2 text-muted">
        <p>{opened}</p>
        <VisibilityIcon visibility={artifact.visibility} />
      </div>
      <div className="absolute top-3 left-3"><ContextMenu artifact={artifact} view={view} {...actions} /></div>
    </article>
  );
}
