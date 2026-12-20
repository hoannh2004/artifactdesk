import Library from './library';

export default async function Home({ searchParams }) {
  const { lang } = await searchParams;
  return <Library locale={lang === 'en' ? 'en' : 'vi'} />;
}
