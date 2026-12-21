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
    <main className="mx-auto max-w-[768px] px-6 py-8 max-sm:px-4">
      <a href="#/" className="-ml-2 inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2 text-muted hover:bg-soft hover:text-ink">
        <ArrowLeft size={16} aria-hidden />Thư viện của bạn
      </a>
      <h1 className="mt-4 text-[15px] font-medium">{title}</h1>
      {artifact && (
        <div className="mt-4 min-h-[60vh] rounded-[20px] bg-soft p-6 max-sm:p-3">
          <ArtifactPreview artifact={artifact} size={14} />
        </div>
      )}
    </main>
  );
}
