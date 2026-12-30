const labels = {
  vi: { group: 'Giao diện', dark: 'Chế độ tối', system: 'Theo hệ thống' },
  en: { group: 'Appearance', dark: 'Dark mode', system: 'System' }
};

/** theme.js đồng bộ công tắc và tùy chọn theo hệ thống với trang tĩnh. */
export function ThemeSwitch({ locale }: { locale: 'vi' | 'en' }) {
  const text = labels[locale];
  return <div role="group" aria-label={text.group} className="flex gap-0.5 rounded-full bg-hover p-[3px]">
    <button type="button" className="eclipse" role="switch" aria-checked="false" suppressHydrationWarning
      aria-label={text.dark} title={text.dark}>
      <span className="moon" aria-hidden="true" />
    </button>
    <button type="button" data-theme-option="system" aria-pressed="false" suppressHydrationWarning
      aria-label={text.system} title={text.system}
      className="grid h-8 w-8 max-sm:w-7 place-items-center rounded-full text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="14" x="2" y="3" rx="2" /><path d="M12 17v4M8 21h8" />
      </svg>
    </button>
  </div>;
}
