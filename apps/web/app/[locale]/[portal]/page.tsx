import { notFound } from 'next/navigation';
import { Portal } from '@/components/portal';

export function generateStaticParams() {
  return ['vi', 'en'].flatMap((locale) => ['login', 'admin', 'user'].map((portal) => ({ locale, portal })));
}

export default async function PortalPage({ params }: { params: Promise<{ locale: string; portal: string }> }) {
  const { locale, portal } = await params;
  if ((locale !== 'vi' && locale !== 'en') || (portal !== 'login' && portal !== 'admin' && portal !== 'user')) {
    notFound();
  }
  return <Portal locale={locale} portal={portal} />;
}
