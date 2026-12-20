import './styles.css';

export const metadata = {
  title: 'Thư viện Lab · Amplify Preview',
  robots: { index: false, follow: false }
};

export default function Layout({ children }) {
  return <html lang="vi"><body>{children}</body></html>;
}
