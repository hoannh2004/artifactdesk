import { notFound } from 'next/navigation';
import Library from '../../library';

export default async function Login({ params, searchParams }) {
  const { locale } = await params;
  if (locale !== 'vi' && locale !== 'en') notFound();
  const { register } = await searchParams;
  return <Library locale={locale} intent={register === '1' ? 'sign-up' : 'sign-in'} />;
}
