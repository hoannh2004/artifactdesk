const icons = {
  light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41',
  dark: 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401',
  system: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 21h8M12 17v4'
};
const labels = {
  vi: { group: 'Giao diện', light: 'Sáng', dark: 'Tối', system: 'Theo hệ thống' },
  en: { group: 'Appearance', light: 'Light', dark: 'Dark', system: 'System' }
};

/** theme.js của trang tĩnh gắn sự kiện và đánh dấu nút đang chọn qua data-theme-option. */
export function ThemeSwitch({ locale }: { locale: 'vi' | 'en' }) {
  const text = labels[locale];
  return <div role="group" aria-label={text.group} className="flex gap-0.5 rounded-full bg-hover p-[3px]">
    {(['light', 'dark', 'system'] as const).map((theme) => <button key={theme} type="button" data-theme-option={theme} aria-pressed="false" suppressHydrationWarning
      aria-label={text[theme]} title={text[theme]}
      className="grid h-8 w-8 max-sm:w-7 place-items-center rounded-full text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icons[theme]} /></svg>
    </button>)}
  </div>;
}
