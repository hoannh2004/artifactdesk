import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../globals.css';

export const metadata: Metadata = {
  title: 'ArtifactDesk',
  icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.png' },
  robots: { index: false, follow: false }
};

export default async function LocaleLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== 'vi' && locale !== 'en') notFound();
  return <html lang={locale}><body>{children}</body></html>;
}
