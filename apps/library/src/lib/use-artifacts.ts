import { useCallback, useEffect, useState } from 'react';
import { initialArtifacts, TODAY } from '../data';
import type { Artifact, ArtifactType } from '../types';
import { read, write } from './storage';

const key = 'library.artifacts';

export function useArtifacts() {
  // sessionStorage được sao chép sang tab mới, nên artifact vừa tạo vẫn mở được ở tab khác.
  const [artifacts, setArtifacts] = useState<Artifact[]>(() => read('sessionStorage', key, initialArtifacts));
  useEffect(() => write('sessionStorage', key, artifacts), [artifacts]);

  const create = useCallback((type: ArtifactType) => {
    setArtifacts((list) => [{
      id: crypto.randomUUID(),
      title: 'Untitled',
      type,
      openedAt: TODAY,
      visibility: 'private',
      owner: 'me',
      previewContent: { kind: type === 'document' ? 'untitled' : 'icon' }
    }, ...list]);
  }, []);

  /** Đổi chỗ hai artifact. Các mục đang bị bộ lọc ẩn giữ nguyên vị trí. */
  const swap = useCallback((first: string, second: string) => {
    setArtifacts((list) => {
      const a = list.findIndex(({ id }) => id === first);
      const b = list.findIndex(({ id }) => id === second);
      if (a < 0 || b < 0) return list;
      const next = [...list];
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
  }, []);

  return { artifacts, create, swap };
}
