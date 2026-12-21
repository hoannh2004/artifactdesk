import { ArrowLeft, ArrowRight, Ellipsis, ExternalLink, Link } from 'lucide-react';
import type { Artifact } from '../types';
import { Dropdown } from './Dropdown';

export type CardActions = {
  onCopied: (success: boolean) => void;
  /** Không có giá trị khi card đã ở đầu/cuối hoặc danh sách đang được sắp xếp tự động. */
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
};

export const artifactPath = (id: string) => `#/artifact/${id}`;

export function ContextMenu({ artifact, view, onCopied, onMoveLeft, onMoveRight }: CardActions & {
  artifact: Artifact;
  view: 'grid' | 'list';
}) {
  const url = () => new URL(artifactPath(artifact.id), window.location.href).href;
  return (
    <Dropdown
      id={`card-${artifact.id}`} label={`Tùy chọn cho ${artifact.title}`} width={208} align={view === 'grid' ? 'left' : 'right'}
      triggerClassName={`grid h-7 w-9 place-items-center rounded-full text-ink transition-opacity duration-150
        ${view === 'grid' ? 'bg-raised/80 shadow-sm backdrop-blur-sm hover:bg-raised' : 'hover:bg-soft'}
        opacity-0 group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 [@media(hover:none)]:opacity-100`}
      items={[
        { id: 'open', label: 'Mở trong tab mới', icon: ExternalLink, onSelect: () => window.open(url(), '_blank') },
        {
          id: 'copy', label: 'Sao chép liên kết', icon: Link,
          onSelect: () => {
            // navigator.clipboard không tồn tại khi trang không chạy qua HTTPS hoặc localhost.
            Promise.resolve().then(() => navigator.clipboard.writeText(url())).then(() => onCopied(true), () => onCopied(false));
          }
        },
        { type: 'separator' },
        { id: 'left', label: 'Di chuyển sang trái', icon: ArrowLeft, disabled: !onMoveLeft, onSelect: onMoveLeft },
        { id: 'right', label: 'Di chuyển sang phải', icon: ArrowRight, disabled: !onMoveRight, onSelect: onMoveRight }
      ]}
    >
      <Ellipsis size={18} aria-hidden />
    </Dropdown>
  );
}
