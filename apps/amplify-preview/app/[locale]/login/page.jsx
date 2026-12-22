import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import Library from '../../library';
import { configuredSignupOrigin } from '../../signup-origin';

export default async function Login({ params, searchParams }) {
  const { locale } = await params;
  if (locale !== 'vi' && locale !== 'en') notFound();
  const { register } = await searchParams;
  if (register === '1') {
    const signupOrigin = configuredSignupOrigin();
    if (signupOrigin && signupOrigin.host !== (await headers()).get('host')) {
      redirect(new URL(`/${locale}/login/?register=1`, signupOrigin).href);
    }
  }
  return <Library locale={locale} intent={register === '1' ? 'sign-up' : 'sign-in'} />;
}
