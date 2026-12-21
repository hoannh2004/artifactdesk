'use client';

import { useEffect, useState } from 'react';

const categoryIcons = { all: '⊞', document: '▤', slides: '▱', sheet: '▦', design: '◇', code: '‹/›', other: '↗' };

function resourceType(url) {
  const address = URL.parse(url);
  if (!address) return 'other';
  const { hostname } = address;
  const path = address.pathname.toLowerCase();
  if (hostname === 'docs.google.com') {
    if (path.startsWith('/document/')) return 'document';
    if (path.startsWith('/presentation/')) return 'slides';
    if (path.startsWith('/spreadsheets/')) return 'sheet';
  }
  if (/\.(pdf|docx?|md|txt)$/.test(path)) return 'document';
  if (/\.(pptx?|key)$/.test(path)) return 'slides';
  if (/\.(xlsx?|csv|tsv|ods)$/.test(path)) return 'sheet';
  if (['figma.com', 'canva.com'].some((domain) => hostname === domain || hostname.endsWith('.' + domain))) return 'design';
  if (['github.com', 'gitlab.com', 'codepen.io'].includes(hostname) || /\.(html?|ipynb)$/.test(path)) return 'code';
  return 'other';
}

function searchText(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
}

export default function Resources({ backend, copy, onSignOut, titleAs: Title = 'h2' }) {
  const SectionTitle = Title === 'h1' ? 'h2' : 'h3';
  const [resources, setResources] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [view, setView] = useState('grid');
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

  const query = searchText(search.trim());
  const matches = (resources ?? [])
    .map((resource) => ({ ...resource, type: resourceType(resource.url) }))
    .filter((resource) => (category === 'all' || resource.type === category)
      && searchText(`${resource.title} ${resource.url}`).includes(query));

  return <>
    <div className="resource-heading">
      <Title>{Title === 'h1' ? copy.library : copy.resources}</Title>
      <button type="button" className="button" disabled={signingOut} onClick={signOut}>{copy.signOut}</button>
    </div>
    {message && <p className="portal-status portal-error" role="alert">{message}</p>}
    <div className="library-workspace">
      <aside className="library-categories" aria-label={copy.filterType}>
        <p>{copy.filterType}</p>
        {Object.entries(categoryIcons).map(([type, icon]) => (
          <button type="button" key={type} className="category-filter" data-type={type} aria-pressed={category === type}
            onClick={() => setCategory(type)}>
            <span className="category-icon" aria-hidden="true">{icon}</span>{copy.types[type]}
          </button>
        ))}
      </aside>
      <section className="resource-panel" aria-labelledby="saved-links">
        <div className="resource-toolbar">
          <input className="resource-search" type="search" aria-label={copy.searchLinks} placeholder={copy.searchLinks}
            value={search} onChange={(event) => setSearch(event.target.value)} />
          <div className="resource-tools">
            <div className="view-buttons" role="group" aria-label={copy.view}>
              <button type="button" aria-pressed={view === 'grid'} aria-label={copy.grid} title={copy.grid} onClick={() => setView('grid')}>⊞</button>
              <button type="button" aria-pressed={view === 'list'} aria-label={copy.list} title={copy.list} onClick={() => setView('list')}>☰</button>
            </div>
          </div>
        </div>
        <div className="resource-list-heading">
          <SectionTitle id="saved-links">{category === 'all' ? copy.savedLinks : copy.types[category]}</SectionTitle>
          {resources && <output aria-live="polite">{copy.linkCount(matches.length)}</output>}
        </div>
        {resources === null && !message && <p className="portal-status" role="status">{copy.loadingResources}</p>}
        {resources?.length === 0 && <div className="resource-empty">
          <strong>{copy.empty}</strong>
        </div>}
        {!!resources?.length && matches.length === 0 && <p className="portal-status" role="status">{copy.noMatches}</p>}
        {matches.length > 0 && <ul className="resource-rows" data-view={view}>{matches.map((resource) => (
          <li key={resource.id} data-type={resource.type}>
            <a href={resource.url} target="_blank" rel="noopener noreferrer">
              <span className="resource-icon" aria-hidden="true">{categoryIcons[resource.type]}</span>
              <span className="resource-link-text"><strong>{resource.title}</strong>
                <small>{URL.parse(resource.url)?.hostname ?? resource.url}</small></span>
              <span className="resource-open" aria-hidden="true">↗</span>
            </a>
          </li>
        ))}</ul>}
      </section>
    </div>
  </>;
}
