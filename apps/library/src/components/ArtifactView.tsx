import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import type { Artifact } from '../types';
import { ArtifactPreview } from './ArtifactPreview';

/** Trang đọc tối giản để liên kết của card có nơi mở tới. */
export function ArtifactView({ artifact }: { artifact?: Artifact }) {
  const title = artifact?.title ?? 'Không tìm thấy artifact';
  useEffect(() => {
    document.title = title;
    window.scrollTo(0, 0);
    return () => { document.title = 'Thư viện của bạn'; };
  }, [title]);
  return (
    <main className="mx-auto max-w-[860px] px-6 py-8 max-sm:px-3.5">
      <a href="#/" className="inline-flex h-11 items-center gap-2 rounded-full bg-raised px-5 font-semibold hover:bg-soft-hover">
        <ArrowLeft size={16} aria-hidden />Thư viện của bạn
      </a>
      <h1 className="mt-7 text-[36px] leading-tight font-semibold max-sm:text-[28px]">{title}</h1>
      {artifact && (
        <div data-type={artifact.type} className="mt-6 grid grid-cols-1 min-h-[60vh] rounded-[32px] bg-shape px-10 pt-10 max-sm:px-3 max-sm:pt-3">
          <ArtifactPreview artifact={artifact} size={window.innerWidth < 640 ? 9 : 14} />
        </div>
      )}
    </main>
  );
}
