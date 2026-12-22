'use client';

import { useEffect, useState } from 'react';

// Bốn loại đầu có bốn hình riêng: vuông, tròn, tam giác và giọt nước.
const categoryIcons = {
  all: <path d="M20 20h90v90H20zM140 20h90v90h-90zM20 140h90v90H20zM140 140h90v90h-90z" />,
  document: <rect width="250" height="250" rx="58" />,
  slides: <circle cx="125" cy="125" r="125" />,
  sheet: <path d="M102 14a26 26 0 0 1 46 0l99 190a26 26 0 0 1-23 38H26a26 26 0 0 1-23-38z" />,
  design: <path d="M0 60A60 60 0 0 1 60 0c105 0 190 85 190 190a60 60 0 0 1-60 60H60a60 60 0 0 1-60-60z" />,
  code: <path d="m84 40 26 26-59 59 59 59-26 26-85-85zM166 40l-26 26 59 59-59 59 26 26 85-85z" />,
  other: <path d="M70 30h150v150h-38V95L57 220l-27-27L155 68H70z" />
};

export function searchText(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
}

export function SignOutButton({ backend, copy, onSignOut, onError }) {
  const [signingOut, setSigningOut] = useState(false);
  async function signOut() {
    setSigningOut(true);
    onError('');
    try {
      const { error } = await backend.auth.signOut();
      if (error) throw error;
      onSignOut();
    } catch {
      onError(copy.signOutError);
      setSigningOut(false);
    }
  }
  return <button type="button" className="button" disabled={signingOut} onClick={signOut}>{copy.signOut}</button>;
}

export function TypeIcon({ type }) {
  return <svg className="shape" data-type={type} viewBox="0 0 250 250" aria-hidden="true">{categoryIcons[type]}</svg>;
}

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

/** `tools` sits in the heading, before the sign-out button. */
export default function Resources({ backend, copy, onSignOut, titleAs: Title = 'h2', tools = null }) {
  const SectionTitle = Title === 'h1' ? 'h2' : 'h3';
  const [resources, setResources] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [view, setView] = useState('grid');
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

  const query = searchText(search.trim());
  const typed = (resources ?? []).map((resource) => ({ ...resource, type: resourceType(resource.url) }));
  const countOf = (type) => type === 'all' ? typed.length : typed.filter((resource) => resource.type === type).length;
  const matches = typed
    .filter((resource) => (category === 'all' || resource.type === category)
      && searchText(`${resource.title} ${resource.url}`).includes(query));

  return <>
    <div className="resource-heading">
      <Title>{Title === 'h1' ? copy.library : copy.resources}</Title>
      {tools}
      <SignOutButton backend={backend} copy={copy} onSignOut={onSignOut} onError={setMessage} />
    </div>
    {message && <p className="portal-status portal-error" role="alert">{message}</p>}
    <div className="library-workspace">
      <aside className="library-categories" aria-label={copy.filterType}>
        <p>{copy.filterType}</p>
        {Object.keys(categoryIcons).map((type) => (
          <button type="button" key={type} className="category-filter" data-type={type} aria-pressed={category === type}
            onClick={() => setCategory(type)}>
            <span className="category-icon"><TypeIcon type={type} /></span>{copy.types[type]}
            {resources && <span className="category-count" aria-hidden="true">{countOf(type)}</span>}
          </button>
        ))}
      </aside>
      <section className="resource-panel" aria-labelledby="saved-links">
        <div className="resource-toolbar">
          <input className="resource-search" type="search" aria-label={copy.searchLinks} placeholder={copy.searchLinks}
            value={search} onChange={(event) => setSearch(event.target.value)} />
          <div className="resource-tools">
            <div className="view-buttons" role="group" aria-label={copy.view}>
              <button type="button" aria-pressed={view === 'grid'} aria-label={copy.grid} title={copy.grid} onClick={() => setView('grid')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></svg></button>
              <button type="button" aria-pressed={view === 'list'} aria-label={copy.list} title={copy.list} onClick={() => setView('list')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
            </div>
          </div>
        </div>
        <div className="resource-list-heading">
          <SectionTitle id="saved-links">{category === 'all' ? copy.savedLinks : copy.types[category]}</SectionTitle>
          {resources && <output aria-live="polite">{copy.linkCount(matches.length)}</output>}
        </div>
        {resources === null && !message && <p className="portal-status" role="status">{copy.loadingResources}</p>}
        {resources?.length === 0 && <div className="resource-empty">
          <div>{['document', 'slides', 'sheet', 'design'].map((type) => <TypeIcon key={type} type={type} />)}</div>
          <strong>{copy.empty}</strong>
        </div>}
        {!!resources?.length && matches.length === 0 && <p className="portal-status" role="status">{copy.noMatches}</p>}
        {matches.length > 0 && <ul className="resource-rows" data-view={view}>{matches.map((resource) => (
          <li key={resource.id} data-type={resource.type}>
            <a href={resource.url} target="_blank" rel="noopener noreferrer">
              <span className="resource-icon"><TypeIcon type={resource.type} /></span>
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
