import { Blocks, Database, FileText, Palette, Presentation, Shapes, Table2, type LucideIcon } from 'lucide-react';
import type { ArtifactType } from '../types';

export const artifactTypes: { id: ArtifactType; label: string; icon: LucideIcon }[] = [
  { id: 'document', label: 'Tài liệu', icon: FileText },
  { id: 'slides', label: 'Trang trình bày', icon: Presentation },
  { id: 'sheet', label: 'Bảng tính', icon: Table2 },
  { id: 'design', label: 'Thiết kế', icon: Palette },
  { id: 'data', label: 'Dữ liệu', icon: Database },
  { id: 'board', label: 'Bảng trắng', icon: Shapes },
  { id: 'custom', label: 'Tự tạo', icon: Blocks }
];

export function typeInfo(type: ArtifactType) {
  return artifactTypes.find(({ id }) => id === type)!;
}
