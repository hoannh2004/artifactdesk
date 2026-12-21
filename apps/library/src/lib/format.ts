const DAY = 86_400_000;

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
}

/** "Hôm nay", "Hôm qua", "Hôm kia", hoặc "16 thg 12" (kèm năm nếu khác năm). */
export function openedLabel(date: string, today: string) {
  const days = daysBetween(date, today);
  if (days >= 0 && days <= 2) return `Đã mở ${['Hôm nay', 'Hôm qua', 'Hôm kia'][days]}`;
  const [year, month, day] = date.split('-').map(Number);
  return `Đã mở ${day} thg ${month}${today.startsWith(String(year)) ? '' : `, ${year}`}`;
}

/** Bỏ dấu để gõ "phan tich" vẫn tìm thấy "Phân tích". */
export function searchable(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
}
