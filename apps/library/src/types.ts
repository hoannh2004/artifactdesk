export type ArtifactType = 'document' | 'slides' | 'sheet' | 'design' | 'data' | 'board' | 'custom';
export type Visibility = 'private' | 'shared' | 'public';
export type TabId = 'recent' | 'artifacts' | 'scheduled';
export type ViewMode = 'grid' | 'list';
export type OwnerFilter = 'anyone' | 'me' | 'others';
export type SortMode = 'manual' | 'opened' | 'title';

export type PreviewBlock = { heading: string } | { text: string } | { bullets: string[] };
export type PreviewContent =
  | { kind: 'document'; title: string; badge?: string; blocks: PreviewBlock[] }
  | { kind: 'slide'; title: string; subtitle: string }
  | { kind: 'untitled' }
  | { kind: 'icon' };

export type Artifact = {
  id: string;
  title: string;
  type: ArtifactType;
  /** Ngày mở gần nhất, dạng YYYY-MM-DD. */
  openedAt: string;
  visibility: Visibility;
  /** Người tạo, dùng cho bộ lọc "Bất kỳ ai". */
  owner: 'me' | 'others';
  previewContent: PreviewContent;
};
