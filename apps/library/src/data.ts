import type { Artifact, PreviewBlock, TabId } from './types';

/** Mốc "hôm nay" của dữ liệu mẫu. Khi nối dữ liệu thật, thay bằng ngày hiện tại. */
export const TODAY = '2026-12-21';

export const tabs: { id: TabId; label: string }[] = [
  { id: 'recent', label: 'Gần đây' },
  { id: 'artifacts', label: 'Artifacts' },
  { id: 'scheduled', label: 'Đã lên lịch' }
];

const manuscript: PreviewBlock[] = [
  { heading: 'Tóm tắt' },
  { text: 'Bản thảo trình bày một quy trình xây dựng đồ thị tri thức từ tài liệu y sinh, gồm các bước trích xuất thực thể, chuẩn hóa khái niệm và liên kết quan hệ. Mỗi bước đều lưu lại nguồn để người đọc có thể kiểm tra.' },
  { heading: '1. Giới thiệu' },
  { text: 'Đồ thị tri thức giúp nhà nghiên cứu nối các phát hiện nằm rải rác trong nhiều bài báo. Phần này nêu bối cảnh, câu hỏi nghiên cứu và phạm vi của bản thảo.' },
  { bullets: ['Phạm vi dữ liệu và tiêu chí chọn tài liệu', 'Cách định nghĩa thực thể và quan hệ', 'Quy trình đánh giá cùng chuyên gia'] },
  { heading: '2. Phương pháp' },
  { text: 'Tài liệu được tách câu, gắn nhãn thực thể rồi ánh xạ về bộ thuật ngữ chuẩn. Những quan hệ chưa chắc chắn được chuyển cho người đánh giá xem lại.' }
];

export const initialArtifacts: Artifact[] = [
  {
    id: 'mediqa-slides',
    title: 'Phân tích dữ liệu dev MEDIQA-RADEVAL 2027',
    type: 'slides',
    openedAt: '2026-12-19',
    visibility: 'private',
    owner: 'me',
    previewContent: { kind: 'slide', title: 'Phân tích dữ liệu dev MEDIQA-RADEVAL 2027', subtitle: 'Tổng quan tập dev và kế hoạch đánh giá' }
  },
  {
    id: 'opgenkg-bioinformatics',
    title: 'OpGenKG — bản thảo Bioinformatics',
    type: 'document',
    openedAt: '2026-12-16',
    visibility: 'shared',
    owner: 'me',
    previewContent: { kind: 'document', title: 'OpGenKG', badge: '16 thg 12, 2026', blocks: manuscript }
  },
  {
    id: 'opgenkg-full',
    title: 'OpGenKG — bản thảo đầy đủ',
    type: 'document',
    openedAt: '2026-12-16',
    visibility: 'shared',
    owner: 'others',
    previewContent: { kind: 'document', title: 'OpGenKG: bản thảo đầy đủ', badge: '16 thg 12, 2026', blocks: [...manuscript.slice(2), ...manuscript.slice(0, 2)] }
  },
  {
    id: 'responsible-ai',
    title: 'Sử dụng AI có trách nhiệm trong học thuật',
    type: 'document',
    openedAt: '2026-12-13',
    visibility: 'private',
    owner: 'me',
    previewContent: {
      kind: 'document',
      title: 'Sử dụng AI có trách nhiệm trong học thuật',
      badge: '13 thg 12, 2026',
      blocks: [
        { text: 'Tài liệu này gợi ý cách dùng công cụ AI khi học tập và nghiên cứu mà vẫn giữ tính trung thực của bài viết.' },
        { bullets: ['Nêu rõ phần nào có dùng AI và dùng để làm gì', 'Kiểm tra lại mọi trích dẫn với nguồn gốc', 'Không đưa dữ liệu nhạy cảm vào công cụ bên ngoài', 'Người viết chịu trách nhiệm về nội dung cuối cùng'] },
        { heading: 'Trước khi nộp bài' },
        { text: 'Đọc lại toàn bộ bản thảo, đối chiếu số liệu với tệp gốc và hỏi giảng viên nếu quy định của môn học chưa rõ.' }
      ]
    }
  },
  {
    id: 'mediqa-report',
    title: 'Phân tích dữ liệu dev MEDIQA-RADEVAL 2027',
    type: 'document',
    openedAt: '2026-12-13',
    visibility: 'private',
    owner: 'me',
    previewContent: {
      kind: 'document',
      title: 'Phân tích dữ liệu dev',
      badge: '13 thg 12, 2026',
      blocks: [
        { heading: 'Mục tiêu' },
        { text: 'Ghi lại cấu trúc của tập dev, các trường dữ liệu cần làm sạch và những câu hỏi cần làm rõ trước khi huấn luyện.' },
        { heading: 'Việc cần kiểm tra' },
        { bullets: ['Phân bố độ dài của báo cáo', 'Các mẫu bị trùng hoặc thiếu nhãn', 'Mức độ đồng thuận giữa người đánh giá'] },
        { text: 'Kết quả từng bước được lưu kèm mã nguồn để cả nhóm có thể chạy lại.' }
      ]
    }
  },
  {
    id: 'mediqa-track',
    title: 'MEDIQA-RADEVAL 2027 — Tóm tắt track',
    type: 'slides',
    openedAt: '2026-12-09',
    visibility: 'public',
    owner: 'me',
    previewContent: { kind: 'icon' }
  },
  {
    id: 'untitled',
    title: 'Untitled',
    type: 'document',
    openedAt: '2026-12-08',
    visibility: 'private',
    owner: 'me',
    previewContent: { kind: 'untitled' }
  }
];
