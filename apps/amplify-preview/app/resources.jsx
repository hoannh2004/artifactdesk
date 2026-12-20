'use client';

import { useEffect, useState } from 'react';

export default function Resources({ backend, copy, onSignOut }) {
  const [resources, setResources] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function readResources() {
    const { data, error } = await backend.from('saved_resources').select('id, title, url').order('id', { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  useEffect(() => {
    let active = true;
    readResources().then(
      (entries) => { if (active) setResources(entries); },
      () => { if (active) setMessage(copy.loadError); }
    );
    return () => { active = false; };
  }, [backend, copy.loadError]);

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
      const { data, error } = await backend.from('saved_resources')
        .insert({ title, url: url.href }).select('id, title, url').single();
      if (error) throw error;
      form.reset();
      setResources((entries) => [data, ...(entries ?? [])]);
    } catch {
      setMessage(copy.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setMessage('');
    try {
      const { error } = await backend.auth.signOut();
      if (error) throw error;
      onSignOut();
    } catch {
      setMessage(copy.signOutError);
      setSigningOut(false);
    }
  }

  return <>
    <div className="heading">
      <h2>{copy.resources}</h2>
      <button type="button" className="button secondary" disabled={signingOut || saving} onClick={signOut}>{copy.signOut}</button>
    </div>
    <form onSubmit={saveResource}>
      <label>{copy.name}<input name="title" required maxLength={160} /></label>
      <label>{copy.link}<input name="url" type="url" required maxLength={2048} /></label>
      <button className="button primary" disabled={saving || signingOut || resources === null}>{saving ? copy.saving : copy.save}</button>
    </form>
    {resources?.length > 0
      ? <ul>{resources.map((resource) => (
        <li key={resource.id}>
          <a href={resource.url} target="_blank" rel="noopener noreferrer">{resource.title}</a>
        </li>
      ))}</ul>
      : resources?.length === 0 && <p>{copy.empty}</p>}
    {message && <p role="alert">{message}</p>}
  </>;
}
