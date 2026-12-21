'use client';

import { useEffect, useState } from 'react';

function searchText(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
}

export default function Resources({ backend, copy, onSignOut, titleAs: Title = 'h2' }) {
  const SectionTitle = Title === 'h1' ? 'h2' : 'h3';
  const [resources, setResources] = useState(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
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
    setNotice('');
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
      setSearch('');
      setNotice(copy.saved);
    } catch {
      setMessage(copy.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setMessage('');
    setNotice('');
    try {
      const { error } = await backend.auth.signOut();
      if (error) throw error;
      onSignOut();
    } catch {
      setMessage(copy.signOutError);
      setSigningOut(false);
    }
  }

  const query = searchText(search.trim());
  const matches = resources?.filter((resource) => searchText(`${resource.title} ${resource.url}`).includes(query)) ?? [];

  return <>
    <div className="resource-heading">
      <Title>{Title === 'h1' ? copy.library : copy.resources}</Title>
      <button type="button" className="button secondary" disabled={signingOut || saving} onClick={signOut}>{copy.signOut}</button>
    </div>
    {message && <p className="portal-status portal-error" role="alert">{message}</p>}
    <div className="resource-workspace">
      <section className="resource-panel resource-list" aria-labelledby="saved-links">
        <div className="resource-list-heading">
          <SectionTitle id="saved-links">{copy.savedLinks}</SectionTitle>
          {!!resources?.length && <div className="resource-search">
            <input type="search" aria-label={copy.searchLinks} placeholder={copy.searchLinks}
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>}
        </div>
        {resources === null && !message && <p className="portal-status" role="status">{copy.loadingResources}</p>}
        {resources?.length === 0 && <div className="resource-empty">
          <strong>{copy.empty}</strong><p>{copy.emptyHint}</p>
        </div>}
        {!!resources?.length && matches.length === 0 && <p className="portal-status" role="status">{copy.noMatches}</p>}
        {matches.length > 0 && <ul className="resource-rows">{matches.map((resource) => (
          <li key={resource.id}>
            <a href={resource.url} target="_blank" rel="noopener noreferrer">
              <span className="resource-icon" aria-hidden="true"></span>
              <span className="resource-link-text"><strong>{resource.title}</strong>
                <small>{URL.parse(resource.url)?.hostname ?? resource.url}</small></span>
              <span className="resource-open" aria-hidden="true">↗</span>
            </a>
          </li>
        ))}</ul>}
      </section>
      <section className="resource-panel resource-add" aria-labelledby="add-link">
        <SectionTitle id="add-link">{copy.addLink}</SectionTitle>
        <form onSubmit={saveResource} aria-busy={saving}>
          <label>{copy.name}<input name="title" required maxLength={160} /></label>
          <label>{copy.link}<input name="url" type="url" required maxLength={2048} placeholder="https://" /></label>
          <button className="button primary" disabled={saving || signingOut || resources === null}>{saving ? copy.saving : copy.save}</button>
        </form>
        {notice && <p className="portal-status portal-notice" role="status">{notice}</p>}
      </section>
    </div>
  </>;
}
