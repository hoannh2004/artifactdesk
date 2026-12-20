'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';
import { useEffect, useState } from 'react';
import { text } from './text';

let client;
function backend() {
  client ??= createClient(process.env.AMPLIFY_BACKEND_URL, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
  return client;
}

async function readResources() {
  const { data, error } = await backend().from('saved_resources').select('id, title, url').order('id', { ascending: false });
  if (error) throw error;
  return data ?? [];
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
  const [resources, setResources] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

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
        return;
      }
      if (user) {
        try {
          const entries = await readResources();
          if (active) setResources(entries);
        } catch {
          if (active) setMessage(copy.loadError);
        }
      }
    }
    void load();
    return () => { active = false; };
  }, [copy, home, intent]);

  async function saveResource(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const title = String(values.get('title') ?? '').trim();
    const url = URL.parse(String(values.get('url') ?? '').trim());
    if (!title || url?.protocol !== 'https:' || url.username || url.password) {
      setMessage(copy.invalidResource);
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const { error } = await backend().from('saved_resources').insert({ title, url: url.href });
      if (error) throw error;
      form.reset();
      setResources(await readResources());
    } catch {
      setMessage(copy.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    try {
      const { error } = await backend().auth.signOut();
      if (error) throw error;
      setResources(null);
      setAccount(null);
      setMessage('');
    } catch {
      setMessage(copy.signOutError);
    }
  }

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
      {account && <>
        <div className="heading">
          <h2>{copy.resources}</h2>
          <button className="secondary" onClick={signOut}>{copy.signOut}</button>
        </div>
        <form onSubmit={saveResource}>
          <label>{copy.name}<input name="title" required maxLength={160} /></label>
          <label>{copy.link}<input name="url" type="url" required maxLength={2048} /></label>
          <button disabled={saving}>{saving ? copy.saving : copy.save}</button>
        </form>
        {resources?.length > 0
          ? <ul>{resources.map((resource) => (
            <li key={resource.id}>
              <a href={resource.url} target="_blank" rel="noopener noreferrer">{resource.title}</a>
            </li>
          ))}</ul>
          : resources?.length === 0 && <p>{copy.empty}</p>}
      </>}
      {message && <p role="alert">{message}</p>}
    </section>
  </main>;
}
