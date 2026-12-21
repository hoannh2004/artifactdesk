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
      className={`${className} block truncate text-base leading-6 font-semibold outline-none after:absolute after:inset-0
        focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent`}
    >
      {artifact.title}
    </a>
  );
}

export function ArtifactCard({ artifact, view, ...actions }: CardActions & { artifact: Artifact; view: ViewMode }) {
  const opened = openedLabel(artifact.openedAt, TODAY);

  if (view === 'list') {
    return (
      <article className="group relative flex h-16 items-center gap-3 rounded-[20px] bg-raised px-3 transition-colors duration-150 hover:bg-soft-hover">
        <div aria-hidden data-type={artifact.type} className="size-11 shrink-0 overflow-hidden rounded-[13px] bg-shape px-1.5 pt-2">
          <div className="h-full overflow-hidden rounded-t-[3px] [&>div]:rounded-t-[3px]"><ArtifactPreview artifact={artifact} size={1} /></div>
        </div>
        <h3 className="min-w-0 grow"><OpenLink artifact={artifact} className="after:rounded-[20px]" /></h3>
        <p className="w-32 shrink-0 text-muted max-md:hidden">{typeInfo(artifact.type).label}</p>
        <p className="w-32 shrink-0 text-muted max-sm:hidden">{opened}</p>
        <span className="grid w-4 shrink-0 place-items-center"><VisibilityIcon visibility={artifact.visibility} /></span>
        <ContextMenu artifact={artifact} view={view} {...actions} />
      </article>
    );
  }

  return (
    <article className="group relative h-full rounded-[28px] bg-raised p-2.5 transition duration-200 hover:-translate-y-1 hover:shadow-menu has-[[aria-expanded=true]]:translate-y-0">
      {/* Tờ giấy cao hơn phần còn lại của khung; overflow-hidden cắt nó ở đáy để trông như đang ló lên. */}
      <div aria-hidden data-type={artifact.type} className="h-[184px] overflow-hidden rounded-[20px] bg-shape pt-[32px]">
        <div className="mx-auto h-full w-4/5 rounded-t-[12px] shadow-[0_8px_24px_#1e1e1e26] transition-transform duration-200 group-hover:-translate-y-1.5"><ArtifactPreview artifact={artifact} size={5} /></div>
      </div>
      {/* Card nhích lên khi hover, nên vùng liên kết dài thêm xuống dưới để con trỏ ở mép không bị tuột ra. */}
      <h3 className="mt-3.5 px-2"><OpenLink artifact={artifact} className="after:rounded-[28px] group-hover:after:-bottom-2" /></h3>
      <div className="mt-0.5 flex items-center justify-between gap-2 px-2 pb-2 text-muted">
        <p>{opened}</p>
        <VisibilityIcon visibility={artifact.visibility} />
      </div>
      <div className="absolute top-5 left-5"><ContextMenu artifact={artifact} view={view} {...actions} /></div>
    </article>
  );
}
