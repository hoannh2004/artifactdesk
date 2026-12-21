import { Clock, SearchX, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TODAY } from '../data';
import { daysBetween, searchable } from '../lib/format';
import { read, write } from '../lib/storage';
import type { Artifact, ArtifactType, TabId, ViewMode } from '../types';
import { ArtifactGrid, GridSkeleton } from './ArtifactGrid';
import { CreateNewButton } from './CreateNewButton';
import { CreateTileRow } from './CreateTileRow';
import { MenuProvider } from './Dropdown';
import { FilterBar, type Filters } from './FilterBar';
import { SearchBox } from './SearchBox';
import { TabNav } from './TabNav';
import { Toast, useToast } from './Toast';

const viewKey = 'library.view';
const noFilters: Filters = { type: 'all', owner: 'anyone', sort: 'manual' };

function EmptyState({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div role="status" className="grid justify-items-center gap-3 py-20 text-center text-muted">
      <Icon size={28} strokeWidth={1.5} aria-hidden /><p>{text}</p>
    </div>
  );
}

export function LibraryPage({ artifacts, onCreate, onSwap }: {
  artifacts: Artifact[];
  onCreate: (type: ArtifactType) => void;
  onSwap: (first: string, second: string) => void;
}) {
  const [tab, setTab] = useState<TabId>('artifacts');
  const [filters, setFilters] = useState(noFilters);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewMode>(() => read<ViewMode>('localStorage', viewKey, 'grid') === 'list' ? 'list' : 'grid');
  const [loading, setLoading] = useState(false);
  const loadingTimer = useRef(0);
  const toast = useToast();

  useEffect(() => {
    const timer = setTimeout(() => setQuery(searchable(search.trim())), 200);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => write('localStorage', viewKey, view), [view]);
  useEffect(() => () => clearTimeout(loadingTimer.current), []);

  // Dữ liệu mẫu có sẵn trong bộ nhớ, nên skeleton chỉ mô phỏng thời gian chờ máy chủ.
  function showSkeleton() {
    clearTimeout(loadingTimer.current);
    setLoading(true);
    loadingTimer.current = window.setTimeout(() => setLoading(false), 350);
  }

  function changeTab(next: TabId) {
    if (next === tab) return;
    setTab(next);
    showSkeleton();
  }

  function changeFilters(change: Partial<Filters>) {
    setFilters({ ...filters, ...change });
    showSkeleton();
  }

  function create(type: ArtifactType) {
    // Xóa bộ lọc để artifact vừa tạo chắc chắn hiện ra ở đầu lưới.
    if (tab === 'scheduled') setTab('artifacts');
    setFilters(noFilters);
    setSearch('');
    setQuery('');
    onCreate(type);
    toast.show('Đã tạo artifact mới');
  }

  const visible = useMemo(() => {
    const list = artifacts.filter((artifact) => tab !== 'scheduled'
      && (tab !== 'recent' || daysBetween(artifact.openedAt, TODAY) <= 7)
      && (filters.type === 'all' || artifact.type === filters.type)
      && (filters.owner === 'anyone' || artifact.owner === filters.owner)
      && searchable(artifact.title).includes(query));
    if (filters.sort === 'opened') list.sort((a, b) => b.openedAt.localeCompare(a.openedAt));
    if (filters.sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    return list;
  }, [artifacts, filters, query, tab]);

  return (
    <MenuProvider>
      <main className="mx-auto max-w-[1008px] px-6 pt-10 pb-20 max-sm:px-4 max-sm:pt-6">
        <header className="flex items-center justify-between gap-x-6 gap-y-4 max-sm:flex-col max-sm:items-stretch">
          <h1 className="font-serif text-[28px] leading-9 font-normal">Thư viện của bạn</h1>
          <SearchBox value={search} onChange={setSearch} />
        </header>
        <div className="mt-6 flex items-center justify-between gap-x-6 gap-y-3 max-lg:flex-col max-lg:items-start">
          <TabNav active={tab} onChange={changeTab} />
          <FilterBar filters={filters} onChange={changeFilters} view={view} onViewChange={setView}>
            <CreateNewButton onCreate={create} onUnavailable={() => toast.show('Tính năng này chưa có trong bản mẫu')} />
          </FilterBar>
        </div>
        <CreateTileRow onCreate={create} />
        <section id="library-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} aria-busy={loading} className="mt-12">
          {loading ? <GridSkeleton view={view} />
            : tab === 'scheduled' ? <EmptyState icon={Clock} text="Chưa có tác vụ nào được lên lịch" />
              : visible.length === 0 ? <EmptyState icon={SearchX} text="Không tìm thấy kết quả" />
                : <ArtifactGrid
                    artifacts={visible} view={view} reorderable={filters.sort === 'manual'} onSwap={onSwap}
                    onCopied={(success) => toast.show(success ? 'Đã sao chép liên kết' : 'Không thể sao chép liên kết')}
                  />}
        </section>
      </main>
      <Toast message={toast.message} />
    </MenuProvider>
  );
}
