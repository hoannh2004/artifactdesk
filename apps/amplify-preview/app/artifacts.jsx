'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { searchText, SignOutButton, TypeIcon } from './resources';

const maxBytes = 2 * 1024 * 1024;
const doubleClickMs = 700;
const listColumns = 'id, owner_id, group_id, title, description, version, updated_at';
const initialHtml = '<!doctype html>\n<html>\n<body>\n  <h1>Artifact</h1>\n</body>\n</html>';

/** Raised when a save started from a version that someone else has since replaced. */
class Conflict extends Error {}

/** Base64 of the draft, because the backend's firewall answers 403 to a request body that shows HTML. */
function encodeDraft({ title, description, html }) {
  const bytes = new TextEncoder().encode(JSON.stringify({ title, description, html }));
  let binary = '';
  // In slices, because a call takes a limited number of arguments.
  for (let start = 0; start < bytes.length; start += 32768) binary += String.fromCharCode(...bytes.subarray(start, start + 32768));
  return btoa(binary);
}

function failed({ error }) {
  if (error) throw error;
}

/** Asks for a second, separate click before doing something that cannot be undone. */
export function ConfirmButton({ label, question, disabled, onConfirm }) {
  const [asking, setAsking] = useState(false);
  const askedAt = useRef(0);
  return <button type="button" className="button" data-asking={asking || undefined} disabled={disabled}
    onBlur={() => setAsking(false)}
    onClick={({ timeStamp }) => {
      if (!asking) {
        askedAt.current = timeStamp;
        setAsking(true);
      } else if (timeStamp - askedAt.current > doubleClickMs) {
        setAsking(false);
        onConfirm();
      }
    }}>{asking ? question : label}</button>;
}

/**
 * Shows artifact HTML in a page of its own, served with a sandbox policy and an opaque origin,
 * so its scripts run without reaching the portal, its session or the network.
 */
function PreviewDialog({ title, html, copy, onClose }) {
  const dialog = useRef(null);
  const frame = useRef(null);
  const sent = useRef(false);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="artifact-preview" onClose={onClose} aria-labelledby="preview-title">
    <div className="artifact-preview-heading">
      <h2 id="preview-title">{title}</h2>
      <button type="button" className="button" onClick={() => dialog.current?.close()}>{copy.close}</button>
    </div>
    <iframe ref={frame} src="/sandbox/" title={title} sandbox="allow-scripts" referrerPolicy="no-referrer"
      onLoad={() => {
        if (sent.current) return;
        sent.current = true;
        frame.current?.contentWindow?.postMessage(html, '*');
      }} />
  </dialog>;
}

function ArtifactForm({ copy, artifact, source, groupId, groups, me, busy, onChange, onSave, onPreview, onCancel, onError }) {
  const [title, setTitle] = useState(artifact?.title ?? '');
  const [description, setDescription] = useState(artifact?.description ?? '');
  const [html, setHtml] = useState(source ?? initialHtml);
  const [selection, setSelection] = useState(artifact?.group_id ?? groupId ?? '');
  const mine = !artifact || artifact.owner_id === me;
  // A group can be deleted, or the account removed from it, while the form is open.
  const lostGroup = selection !== '' && !groups.some(({ id }) => id === selection);
  // A group owner can edit someone else's artifact, but only its creator moves it to another group.
  const choices = mine ? groups : groups.filter(({ id }) => id === artifact.group_id);

  function changeHtml(value) {
    setHtml(value);
    onChange();
  }

  async function openFile(file) {
    try {
      changeHtml(await file.text());
      setTitle((current) => current || file.name.replace(/\.html?$/i, '').slice(0, 160));
    } catch {
      onError();
    }
  }

  function submit(event) {
    event.preventDefault();
    onSave({ title: title.trim(), description: description.trim(), html, group: selection || null });
  }

  return <section className="artifact-form" aria-labelledby="artifact-form-title">
    <h2 id="artifact-form-title">{artifact ? copy.editArtifact : copy.create}</h2>
    <form onSubmit={submit} onInput={onChange}>
      <div className="artifact-fields">
        <label className="field">{copy.artifactTitle}
          <input name="title" required maxLength={160} autoFocus value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="field">{copy.artifactDescription}
          <input name="description" maxLength={800} value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <label className="field">{copy.audience}
          <select value={lostGroup ? 'lost' : selection} onChange={(event) => {
            setSelection(event.target.value);
            onChange();
          }} aria-describedby="audience-hint">
            {lostGroup && <option value="lost" disabled>{copy.chooseAudience}</option>}
            <option value="">{mine ? copy.privateAudience : copy.removeFromGroup}</option>
            {choices.length > 0 && <optgroup label={copy.groups}>
              {choices.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </optgroup>}
          </select>
          <span className="field-hint" id="audience-hint">{copy.audienceHint}</span>
        </label>
        <label className="field">{copy.chooseFile}
          <input type="file" accept=".html,.htm,text/html" onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void openFile(file);
          }} />
        </label>
      </div>
      <label className="field artifact-code">{copy.html}
        <textarea required spellCheck={false} autoCapitalize="off" autoComplete="off" value={html}
          onChange={(event) => changeHtml(event.target.value)} />
      </label>
      <div className="artifact-form-actions">
        <button className="button primary" disabled={busy || lostGroup}>{busy ? copy.saving : copy.save}</button>
        <button type="button" className="button" onClick={() => onPreview(title.trim() || copy.preview, html)}>{copy.preview}</button>
        <button type="button" className="button artifact-plain" onClick={onCancel}>{copy.cancel}</button>
      </div>
    </form>
  </section>;
}

function GroupPanel({ copy, group, members, me, busy, onAdd, onRemove, onDelete }) {
  async function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await onAdd(String(new FormData(form).get('email')))) form.reset();
  }

  const owner = group.owner_id === me;
  return <section className="group-panel" aria-labelledby="group-title">
    <div className="group-panel-heading">
      <h2 id="group-title">{group.name}</h2>
      <div className="artifact-actions">
        {!owner && <ConfirmButton label={copy.leaveGroup} question={copy.leaveQuestion} disabled={busy} onConfirm={() => onRemove(me)} />}
        {owner && <ConfirmButton label={copy.deleteGroup} question={copy.deleteGroupQuestion} disabled={busy} onConfirm={onDelete} />}
      </div>
    </div>
    <h3>{copy.groupMembers}</h3>
    <ul className="group-members">{members.map((member) => <li key={member.member_id}>
      <span><strong>{member.name}</strong> <small>{member.email}</small></span>
      {member.member_id === group.owner_id && <em>{copy.groupOwner}</em>}
      {owner && member.member_id !== me && <button type="button" aria-label={`${copy.removeMember} ${member.name}`} title={copy.removeMember}
        disabled={busy} onClick={() => onRemove(member.member_id)}>×</button>}
    </li>)}</ul>
    {owner && <form className="group-add" onSubmit={add}>
      <label className="field" htmlFor="member-email">{copy.addMember}</label>
      <div>
        <input id="member-email" name="email" type="email" required maxLength={254} autoComplete="off" spellCheck={false}
          placeholder={copy.memberEmail} aria-describedby="member-hint" />
        <button className="button primary" disabled={busy}>{copy.add}</button>
      </div>
      <p className="field-hint" id="member-hint">{copy.addMemberHint}</p>
    </form>}
  </section>;
}

export default function Artifacts({ backend, copy, me, onSignOut, tools = null }) {
  const [artifacts, setArtifacts] = useState(null);
  const [groups, setGroups] = useState([]);
  const [roster, setRoster] = useState([]);
  const [message, setMessage] = useState('');
  const [view, setView] = useState('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState();
  const [formKey, setFormKey] = useState(0);
  const [namingGroup, setNamingGroup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState();
  const unsaved = useRef(false);

  const refresh = useCallback(async () => {
    const [list, groupList, members] = await Promise.all([
      backend.from('artifacts').select(listColumns).order('updated_at', { ascending: false }),
      backend.from('artifact_groups').select('id, owner_id, name').order('created_at'),
      backend.rpc('artifact_group_roster')
    ]);
    for (const result of [list, groupList, members]) failed(result);
    setArtifacts(list.data ?? []);
    setGroups(groupList.data ?? []);
    setRoster(members.data ?? []);
  }, [backend]);

  useEffect(() => {
    let active = true;
    const load = () => refresh().catch(() => { if (active) setMessage(copy.loadError); });
    void load();
    // Other people change shared groups, so the list catches up when the page is shown again.
    const reload = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', reload);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', reload);
    };
  }, [refresh, copy.loadError]);

  /** Runs one change, reloads the lists and shows a message if it fails. */
  async function change(action, describe = () => copy.actionError) {
    setBusy(true);
    setMessage('');
    try {
      await action();
      // The change is saved by now, so a failed reload must not invite a second attempt.
      await refresh().catch(() => setMessage(copy.refreshError));
      return true;
    } catch (error) {
      setMessage(error instanceof Conflict ? copy.conflict : describe(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** Opens, replaces or closes the form, asking first if that would lose unsaved work. */
  function showForm(next) {
    if (form && unsaved.current && !window.confirm(copy.discardQuestion)) return;
    unsaved.current = false;
    setFormKey((key) => key + 1);
    setForm(next);
  }

  const group = groups.find(({ id }) => id === view);
  const groupName = (id) => groups.find((entry) => entry.id === id)?.name;
  const nameOf = (id) => { const member = roster.find(({ member_id }) => member_id === id); return member?.name || member?.email; };
  const canManage = (artifact) => artifact.owner_id === me
    || groups.some(({ id, owner_id }) => id === artifact.group_id && owner_id === me);
  const query = searchText(search.trim());
  const inView = (artifacts ?? []).filter((artifact) => group ? artifact.group_id === group.id : view !== 'mine' || artifact.owner_id === me);
  const visible = inView.filter((artifact) => searchText(`${artifact.title} ${artifact.description}`).includes(query));

  function saveError(error) {
    if (error.status === 413 || error.code === '23514') return copy.tooLarge;
    if (error.code === '42501' || error.code === 'WRITE_CONFLICT') return copy.audienceDenied;
    return copy.actionError;
  }

  async function save(draft) {
    if (new Blob([draft.html]).size > maxBytes) {
      setMessage(copy.tooLarge);
      return;
    }
    const editing = form?.artifact;
    const saved = await change(async () => {
      if (editing) {
        const { data, error } = await backend.rpc('save_artifact_draft', {
          target: editing.id, expected: form.version, draft: encodeDraft(draft), new_group: draft.group
        });
        if (error) throw error;
        if (!data) throw new Conflict();
      } else {
        const { error } = await backend.rpc('create_artifact_draft', { draft: encodeDraft(draft), new_group: draft.group });
        if (error) {
          // The insert policy refuses both a 201st artifact and a group the account has left.
          const { count } = await backend.from('artifacts').select('id', { count: 'exact', head: true }).eq('owner_id', me);
          throw count >= 200 ? Object.assign(new Error('limit'), { code: 'limit' }) : error;
        }
      }
    }, (error) => error.code === 'limit' ? copy.limit : saveError(error));
    if (!saved) return;
    unsaved.current = false;
    setForm(undefined);
  }

  /** Reads one artifact's HTML and the version it belongs to. */
  async function content(artifact) {
    const { data, error } = await backend.from('artifacts').select('html, version').eq('id', artifact.id).maybeSingle();
    if (error) throw error;
    if (!data) throw new Conflict();
    return data;
  }

  async function open(artifact, action) {
    setMessage('');
    try {
      const { html, version } = await content(artifact);
      if (action === 'edit') {
        showForm({ artifact, source: html, version });
        window.scrollTo({ top: 0 });
      } else if (action === 'download') {
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `${artifact.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'artifact'}.html`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        setPreview({ title: artifact.title, html });
      }
    } catch (error) {
      setMessage(error instanceof Conflict ? copy.conflict : copy.actionError);
      if (error instanceof Conflict) void refresh().catch(() => {});
    }
  }

  async function createGroup(event) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    const created = await change(async () => {
      const { data, error } = await backend.from('artifact_groups').insert({ name }).select('id').single();
      if (error) throw error;
      setView(data.id);
    });
    if (created) setNamingGroup(false);
  }

  const views = [['all', copy.allArtifacts, 'all'], ['mine', copy.mine, 'document']];
  const count = (id) => (artifacts ?? []).filter((artifact) => id === 'all' || (id === 'mine' ? artifact.owner_id === me : artifact.group_id === id)).length;
  const viewButton = (id, label, type) => <button type="button" key={id} className="category-filter" data-type={type}
    aria-pressed={view === id || (id === 'all' && view !== 'mine' && !group)} onClick={() => setView(id)}>
    <span className="category-icon"><TypeIcon type={type} /></span><span className="category-label">{label}</span>
    {artifacts && <span className="category-count" aria-hidden="true">{count(id)}</span>}
  </button>;

  return <>
    <div className="resource-heading">
      <h1>{copy.library}</h1>
      {tools}
      <SignOutButton backend={backend} copy={copy} onSignOut={onSignOut} onError={setMessage} />
    </div>
    {message && <p className="portal-status portal-error" role="alert">{message}</p>}
    <div className="library-workspace">
      <aside className="library-categories" aria-label={copy.artifactViews}>
        <p>{copy.artifactViews}</p>
        {views.map(([id, label, type]) => viewButton(id, label, type))}
        <p>{copy.groups}</p>
        {groups.map(({ id, name }) => viewButton(id, name, 'slides'))}
        <button type="button" className="category-filter category-add" onClick={() => setNamingGroup(true)}>
          <span className="category-icon" aria-hidden="true">+</span>{copy.createGroup}
        </button>
      </aside>
      <section className="resource-panel" aria-labelledby="artifact-list-title">
        <div className="resource-toolbar">
          <input className="resource-search" type="search" aria-label={copy.searchArtifacts} placeholder={copy.searchArtifacts}
            value={search} onChange={(event) => setSearch(event.target.value)} />
          <button type="button" className="button primary" onClick={() => showForm({})}><span aria-hidden="true">+</span> {copy.create}</button>
        </div>
        {namingGroup && <form className="group-create" onSubmit={createGroup}>
          <label className="field" htmlFor="group-name">{copy.groupName}</label>
          <input id="group-name" name="name" required maxLength={80} autoFocus aria-describedby="group-hint" />
          <p className="field-hint" id="group-hint">{copy.groupHint}</p>
          <div className="artifact-form-actions">
            <button className="button primary" disabled={busy}>{copy.createGroup}</button>
            <button type="button" className="button artifact-plain" onClick={() => setNamingGroup(false)}>{copy.cancel}</button>
          </div>
        </form>}
        {form && <ArtifactForm key={formKey} copy={copy} artifact={form.artifact} source={form.source} groupId={group?.id}
          groups={groups} me={me} busy={busy} onChange={() => { unsaved.current = true; }} onSave={(draft) => void save(draft)}
          onPreview={(title, html) => setPreview({ title, html })} onCancel={() => showForm()} onError={() => setMessage(copy.actionError)} />}
        {group && <GroupPanel key={group.id} copy={copy} group={group} me={me} busy={busy}
          members={roster.filter(({ group_id }) => group_id === group.id)}
          onAdd={(email) => change(async () => {
            const { data, error } = await backend.rpc('add_artifact_group_member', { target: group.id, email });
            if (error) throw error;
            if (!data) throw Object.assign(new Error('Unknown member'), { code: 'unknown' });
          }, (error) => error.code === 'unknown' ? copy.unknownMember : copy.actionError)}
          onRemove={(member) => void change(async () => {
            const { count, error } = await backend.from('artifact_group_members').delete({ count: 'exact' })
              .eq('group_id', group.id).eq('member_id', member);
            if (error || !count) throw error ?? new Error('Not removed');
            if (member === me) setView('all');
          })}
          onDelete={() => void change(async () => {
            const { count, error } = await backend.from('artifact_groups').delete({ count: 'exact' }).eq('id', group.id);
            if (error || !count) throw error ?? new Error('Not deleted');
            setView('all');
          })} />}
        <div className="resource-list-heading">
          <h2 id="artifact-list-title">{group?.name ?? (view === 'mine' ? copy.mine : copy.allArtifacts)}</h2>
          {artifacts && <output aria-live="polite">{copy.artifactCount(visible.length)}</output>}
        </div>
        {artifacts === null && !message && <p className="portal-status" role="status">{copy.loadingArtifacts}</p>}
        {artifacts && inView.length === 0 && <div className="resource-empty">
          <div>{['document', 'slides', 'sheet', 'design'].map((type) => <TypeIcon key={type} type={type} />)}</div>
          <strong>{copy.emptyArtifacts}</strong>
          <span>{copy.emptyArtifactsHint}</span>
        </div>}
        {inView.length > 0 && visible.length === 0 && <p className="portal-status" role="status">{copy.noArtifactMatches}</p>}
        {visible.length > 0 && <ul className="artifact-rows">{visible.map((artifact) => {
          const owner = artifact.owner_id === me ? null : nameOf(artifact.owner_id);
          const place = artifact.group_id ? groupName(artifact.group_id) ?? copy.groups : copy.privateAudience;
          return <li key={artifact.id} data-type={artifact.group_id ? 'slides' : 'document'}>
            <span className="resource-icon"><TypeIcon type="code" /></span>
            <div className="artifact-text">
              <h3>{artifact.title}</h3>
              {artifact.description && <p>{artifact.description}</p>}
              <p className="artifact-meta">
                <span className="artifact-place">{place}</span>
                {owner && <span>{copy.by} {owner}</span>}
              </p>
            </div>
            <div className="artifact-actions">
              <button type="button" className="button" onClick={() => void open(artifact, 'preview')}>{copy.preview}</button>
              <button type="button" className="button" onClick={() => void open(artifact, 'download')}>{copy.download}</button>
              {canManage(artifact) && <>
                <button type="button" className="button" disabled={busy} onClick={() => void open(artifact, 'edit')}>{copy.edit}</button>
                <ConfirmButton label={copy.remove} question={copy.removeQuestion} disabled={busy}
                  onConfirm={() => void change(async () => {
                    const { data, error } = await backend.rpc('delete_artifact', { target: artifact.id, expected: artifact.version });
                    if (error) throw error;
                    if (!data) throw new Conflict();
                  })} />
              </>}
            </div>
          </li>;
        })}</ul>}
      </section>
    </div>
    {preview && <PreviewDialog title={preview.title} html={preview.html} copy={copy} onClose={() => setPreview(undefined)} />}
  </>;
}
