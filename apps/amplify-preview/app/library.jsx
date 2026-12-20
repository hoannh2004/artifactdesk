'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';
import { useEffect, useState } from 'react';
import Resources from './resources';
import { text } from './text';

let client;
function backend() {
  client ??= createClient(process.env.AMPLIFY_BACKEND_URL, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
  return client;
}

function launchAuth(home, page) {
  window.location.assign(backend().auth.hostedSignInUrl({
    redirectUri: new URL(home, window.location.origin).href,
    page,
    lang: 'en'
  }));
}

export default function Library({ locale, intent }) {
  const copy = text[locale];
  const home = locale === 'en' ? '/?lang=en' : '/';
  const [account, setAccount] = useState(undefined);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      let user;
      try {
        const { data, error } = await backend().auth.getSession();
        if (error) throw error;
        user = data.session?.user ?? null;
      } catch {
        if (!active) return;
        setAccount(null);
        setMessage(copy.connectionError);
        return;
      }
      if (!active) return;
      setAccount(user);
      if (intent) {
        if (user) window.location.replace(home);
        else {
          try {
            launchAuth(home, intent);
          } catch {
            setMessage(copy.authError);
          }
        }
      }
    }
    void load();
    return () => { active = false; };
  }, [copy, home, intent]);

  return <main lang={locale}>
    <header>
      <div className="heading">
        <h1>{copy.title}</h1>
        <nav className="actions" aria-label={copy.language}>
          <a href="/" lang="vi" aria-current={locale === 'vi' ? 'page' : undefined}>VI</a>
          <a href="/?lang=en" lang="en" aria-current={locale === 'en' ? 'page' : undefined}>EN</a>
        </nav>
      </div>
      <p>{copy.description}</p>
    </header>
    <section>
      {account === undefined && <p role="status">{copy.checking}</p>}
      {account === null && <div className="actions">
        <a className="button" href={`/${locale}/login`}>{copy.signIn}</a>
        <a className="button secondary" href={`/${locale}/login?register=1`}>{copy.signUp}</a>
      </div>}
      {account && <Resources backend={backend()} copy={copy} onSignOut={() => setAccount(null)} />}
      {message && <p role="alert">{message}</p>}
    </section>
  </main>;
}
