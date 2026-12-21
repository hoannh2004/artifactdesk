import { typeInfo } from '../lib/artifact-types';
import type { Artifact } from '../types';

/**
 * Bản thu nhỏ của artifact. Mọi kích thước bên trong dùng đơn vị em, nên chỉ cần đổi `size`
 * (cỡ chữ nội dung, px) là cả tờ giấy co giãn theo: 5px ở card, 1px ở danh sách, 14px ở trang xem.
 */
export function ArtifactPreview({ artifact, size }: { artifact: Artifact; size: number }) {
  const { previewContent: content, type } = artifact;
  const Icon = typeInfo(type).icon;

  if (content.kind === 'slide') {
    return (
      <div style={{ fontSize: size }} className="flex min-h-full flex-col justify-start rounded-t-[12px] bg-[#0c1a33] px-[4em] pt-[7em] pb-[4em] text-white">
        <p className="wrap-break-word text-[3em] leading-[1.25] font-bold">{content.title}</p>
        <p className="mt-[1.2em] text-[1.6em] leading-[1.4] text-white/65">{content.subtitle}</p>
      </div>
    );
  }
  return (
    <div style={{ fontSize: size }} className="min-h-full rounded-t-[12px] bg-paper px-[4em] pt-[4em] pb-[4em] text-paper-ink">
      {content.kind === 'icon' && (
        <div data-type={type} className="grid h-[19em] place-items-center text-tile-ink">
          <Icon strokeWidth={1.75} className="size-[4.8em]" aria-hidden />
        </div>
      )}
      {content.kind === 'untitled' && <p className="font-semibold tracking-tight text-[3.2em] leading-[1.25]">Untitled</p>}
      {content.kind === 'document' && (
        <>
          <p className="font-semibold tracking-tight text-[3.2em] leading-[1.25]">{content.title}</p>
          {content.badge && (
            <p className="mt-[1.4em]"><span className="inline-block rounded-[0.6em] bg-ink/8 px-[0.9em] text-[1em] leading-[1.9] text-paper-muted">{content.badge}</span></p>
          )}
          {content.blocks.map((block, index) => (
            <div key={index} className="mt-[1.3em] leading-[1.6]">
              {'heading' in block && <p className="pt-[0.6em] text-[1.25em] font-semibold">{block.heading}</p>}
              {'text' in block && <p>{block.text}</p>}
              {'bullets' in block && <ul className="list-disc pl-[1.8em]">{block.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
