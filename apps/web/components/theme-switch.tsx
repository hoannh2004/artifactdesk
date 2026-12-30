export function ThemeSwitch({ locale }: { locale: 'vi' | 'en' }) {
  const label = locale === 'vi' ? 'Chế độ tối' : 'Dark mode';
  return <button type="button" className="eclipse" role="switch" aria-checked="false" suppressHydrationWarning
    aria-label={label} title={label}>
    <span className="moon" aria-hidden="true" />
  </button>;
}
