'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmButton } from './artifacts';

const lifetimes = [30, 90, 365];

function CopyBlock({ text, label, copy }) {
  const [state, setState] = useState('');
  const box = useRef(null);
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setState(copy.copied);
    } catch {
      // Without clipboard access, select the text so the usual shortcut copies it.
      window.getSelection()?.selectAllChildren(box.current);
      setState(copy.copyByHand);
    }
  }
  return <div className="copy-block">
    <pre ref={box} tabIndex={0} aria-label={label}>{text}</pre>
    <div className="agents-actions">
      <button type="button" className="button" onClick={() => void copyText()}>{copy.copyText}</button>
      <span className="field-hint" role="status">{state}</span>
    </div>
  </div>;
}

/** The new key, ready to paste into an agent. It cannot be shown again. */
function NewKey({ secret, copy }) {
  const url = new URL('/mcp/', window.location.origin).href;
  const setups = [
    ['Claude Code', copy.setupTerminal, `claude mcp add --transport http --scope user artifactdesk ${url} --header "Authorization: Bearer ${secret}"`],
    ['Codex', copy.setupCodex, `[mcp_servers.artifactdesk]\nurl = "${url}"\nhttp_headers = { Authorization = "Bearer ${secret}" }`],
    [copy.setupOther, copy.setupJson, JSON.stringify({ mcpServers: { artifactdesk: { type: 'http', url, headers: { Authorization: `Bearer ${secret}` } } } }, null, 2)]
  ];
  const [chosen, setChosen] = useState(0);
  const [name, hint, config] = setups[chosen];
  return <section className="agents-form agent-new" aria-labelledby="agent-new-title">
    <h3 id="agent-new-title">{copy.agentConnect}</h3>
    <p>{copy.agentKeyOnce}</p>
    <div className="library-modes" role="group" aria-label={copy.agentConnect}>{setups.map(([label], index) =>
      <button type="button" key={label} aria-pressed={index === chosen} onClick={() => setChosen(index)}>{label}</button>)}</div>
    <p>{hint}</p>
    <CopyBlock key={chosen} text={config} label={name} copy={copy} />
  </section>;
}

function AgentsDialog({ backend, copy, locale, secret, onSecret, onClose }) {
  const dialog = useRef(null);
  const [keys, setKeys] = useState(null);
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [now] = useState(Date.now);
  useEffect(() => { dialog.current?.showModal(); }, []);

  const refresh = useCallback(async () => {
    const [keyList, groupList] = await Promise.all([
      backend.from('agent_keys').select('id, name, group_id, can_write, expires_at, last_used_at').order('created_at', { ascending: false }),
      backend.from('artifact_groups').select('id, name').order('created_at')
    ]);
    if (keyList.error || groupList.error) throw keyList.error ?? groupList.error;
    setKeys(keyList.data);
    setGroups(groupList.data);
  }, [backend]);
  useEffect(() => { refresh().catch(() => setError(copy.agentLoadError)); }, [refresh, copy.agentLoadError]);

  async function change(action) {
    setPending(true);
    setError('');
    try {
      await action();
      await refresh().catch(() => setError(copy.agentLoadError));
    } catch (cause) {
      setError(cause.code === '54000' ? copy.agentKeyLimit : copy.actionError);
    } finally {
      setPending(false);
    }
  }

  function create(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void change(async () => {
      const { data, error } = await backend.rpc('create_agent_key', {
        key_name: values.get('name').trim(), target_group: values.get('group') || null,
        allow_write: values.get('access') === 'write', valid_days: Number(values.get('days'))
      });
      if (error) throw error;
      form.reset();
      onSecret(data);
    });
  }

  const date = (value) => new Date(value).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB');
  const scope = (key) => key.group_id ? groups.find(({ id }) => id === key.group_id)?.name ?? copy.agentLostGroup : copy.agentEverything;

  return <dialog ref={dialog} className="artifact-preview agents-dialog" onClose={onClose} aria-labelledby="agents-title"
    onCancel={(event) => { if (pending) event.preventDefault(); }}>
    <div className="artifact-preview-heading">
      <h2 id="agents-title">{copy.agents}</h2>
      <button type="button" className="button" disabled={pending} onClick={() => dialog.current?.close()}>{copy.close}</button>
    </div>
    {error && <p className="portal-status portal-error" role="alert">{error}</p>}
    <div className="agents-form">
      <p>{copy.agentsIntro}</p>
      {secret && <NewKey key={secret} secret={secret} copy={copy} />}
      {keys?.length > 0 && <>
        <h3>{copy.agentKeys}</h3>
        <ul className="agent-keys">{keys.map((key) => <li key={key.id}>
          <div>
            <strong>{key.name}</strong>
            <small>{scope(key)} · {key.can_write ? copy.agentWrite : copy.agentRead}</small>
            <small>{Date.parse(key.expires_at) < now ? copy.agentExpired : `${copy.agentExpires} ${date(key.expires_at)}`}
              {' · '}{key.last_used_at ? `${copy.agentLastUsed} ${date(key.last_used_at)}` : copy.agentNeverUsed}</small>
          </div>
          <ConfirmButton label={copy.remove} question={copy.agentRemoveQuestion} disabled={pending} onConfirm={() => void change(async () => {
            const { error } = await backend.from('agent_keys').delete().eq('id', key.id);
            if (error) throw error;
          })} />
        </li>)}</ul>
      </>}
      <h3>{copy.agentCreate}</h3>
      <form className="agents-form" onSubmit={create}>
        <label className="field">{copy.agentName}<input name="name" required maxLength={80} pattern=".*\S.*" placeholder="Claude Code" autoComplete="off" /></label>
        <label className="field">{copy.agentScope}
          <select name="group" aria-describedby="agent-scope-hint">
            <option value="">{copy.agentEverything}</option>
            {groups.length > 0 && <optgroup label={copy.agentOneGroup}>
              {groups.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </optgroup>}
          </select>
          <span className="field-hint" id="agent-scope-hint">{copy.agentScopeHint}</span>
        </label>
        <div className="agent-options">
          <label className="field">{copy.agentAccess}
            <select name="access"><option value="write">{copy.agentWrite}</option><option value="read">{copy.agentRead}</option></select></label>
          <label className="field">{copy.agentLifetime}
            <select name="days" defaultValue={90}>{lifetimes.map((days) => <option key={days} value={days}>{copy.agentDays(days)}</option>)}</select></label>
        </div>
        <div className="agents-actions"><button className="button primary" disabled={pending}>{copy.agentCreate}</button></div>
      </form>
      <h3>{copy.agentPrompts}</h3>
      <p>{copy.agentPromptsHint}</p>
      {copy.agentPromptList.map(([title, prompt]) => <details key={title} className="agent-prompt">
        <summary>{title}</summary>
        <CopyBlock text={prompt} label={title} copy={copy} />
      </details>)}
    </div>
  </dialog>;
}

/** Opens the settings for AI agents that reach the library over MCP. */
export default function Agents({ backend, copy, locale }) {
  const [open, setOpen] = useState(false);
  // Kept here rather than in the dialog, which a browser can close while a key is being made.
  // The key can never be read again, so its arrival reopens the dialog.
  const [secret, setSecret] = useState('');
  return <>
    <button type="button" className="button" onClick={() => setOpen(true)}>{copy.agents}</button>
    {open && <AgentsDialog backend={backend} copy={copy} locale={locale} secret={secret}
      onSecret={(value) => { setSecret(value); setOpen(true); }} onClose={() => { setOpen(false); setSecret(''); }} />}
  </>;
}
