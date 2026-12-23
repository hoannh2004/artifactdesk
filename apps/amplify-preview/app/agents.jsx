'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmButton } from './artifacts';
import { useLeaveWarning } from './security';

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
    <div className="security-actions">
      <button type="button" className="button" onClick={() => void copyText()}>{copy.copyText}</button>
      <span className="field-hint" role="status">{state}</span>
    </div>
  </div>;
}

/** The new key, ready to paste into an agent. It cannot be shown again. */
function NewKey({ secret, copy, onDone }) {
  const url = new URL('/mcp/', window.location.origin).href;
  const setups = [
    ['Claude Code', copy.setupTerminal, `claude mcp add --transport http --scope user artifactdesk ${url} --header "Authorization: Bearer ${secret}"`],
    ['Codex', copy.setupCodex, `[mcp_servers.artifactdesk]\nurl = "${url}"\nhttp_headers = { Authorization = "Bearer ${secret}" }`],
    [copy.setupOther, copy.setupJson, JSON.stringify({ mcpServers: { artifactdesk: { type: 'http', url, headers: { Authorization: `Bearer ${secret}` } } } }, null, 2)]
  ];
  const [chosen, setChosen] = useState(0);
  const [name, hint, config] = setups[chosen];
  return <section className="settings-block agent-new" aria-labelledby="agent-new-title">
    <h3 id="agent-new-title">{copy.agentConnect}</h3>
    <p>{copy.agentKeyOnce}</p>
    <div className="library-modes" role="group" aria-label={copy.agentConnect}>{setups.map(([label], index) =>
      <button type="button" key={label} aria-pressed={index === chosen} onClick={() => setChosen(index)}>{label}</button>)}</div>
    <p>{hint}</p>
    <CopyBlock key={chosen} text={config} label={name} copy={copy} />
    <div className="security-actions"><button type="button" className="button" onClick={onDone}>{copy.agentKeySaved}</button></div>
  </section>;
}

/** Keys for AI agents that reach the library over MCP. `active` is false while the section is hidden. */
export default function Agents({ backend, copy, locale, active }) {
  const [keys, setKeys] = useState(null);
  const [groups, setGroups] = useState([]);
  // The new key: its value, the ids that were listed before it, and its own id once the list shows it.
  // It can never be read again, so it stays until the member puts it away or it is deleted.
  const [secret, setSecret] = useState(null);
  useLeaveWarning(secret !== null);
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const latestLoad = useRef(0);
  const [pending, setPending] = useState(false);
  const [now] = useState(Date.now);
  const [group, setGroup] = useState('');
  // The chosen group can be gone after a reload. The select must not fall back to a key for everything.
  const lostGroup = group !== '' && !groups.some(({ id }) => id === group);

  /** Reloads the lists. A failure shows until a later load works. */
  const refresh = useCallback(async () => {
    const load = ++latestLoad.current;
    const [keyList, groupList] = await Promise.all([
      backend.from('agent_keys').select('id, name, group_id, can_write, expires_at, last_used_at').order('created_at', { ascending: false }),
      backend.from('artifact_groups').select('id, name').order('created_at')
    ]).catch((error) => [{ error }, { error }]);
    // An older answer that arrives late lacks the new key, and would take it off the screen.
    if (load !== latestLoad.current) return;
    const failed = Boolean(keyList.error || groupList.error);
    setLoadFailed(failed);
    if (failed) return;
    setKeys(keyList.data);
    setSecret((current) => {
      const id = current?.id ?? keyList.data.find((key) => !current?.known.includes(key.id))?.id;
      const deleted = current?.id && !keyList.data.some((key) => key.id === id);
      return !current || deleted ? null : { ...current, id };
    });
    setGroups(groupList.data);
  }, [backend]);
  // Groups can change in the library, so the choices are read again each time the section is shown.
  useEffect(() => { if (active) void refresh(); }, [active, refresh]);

  async function change(action) {
    setPending(true);
    setError('');
    try {
      await action();
      await refresh();
    } catch (cause) {
      setError(cause.code === '54000' ? copy.agentKeyLimit : copy.actionError);
    } finally {
      setPending(false);
    }
  }

  function create(event) {
    event.preventDefault();
    if (secret || lostGroup) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    void change(async () => {
      const { data, error } = await backend.rpc('create_agent_key', {
        key_name: values.get('name').trim(), target_group: group || null,
        allow_write: values.get('access') === 'write', valid_days: Number(values.get('days'))
      });
      if (error) throw error;
      form.reset();
      setGroup('');
      setSecret({ value: data, known: keys?.map(({ id }) => id) ?? [] });
    });
  }

  const date = (value) => new Date(value).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB');
  const scope = (key) => key.group_id ? groups.find(({ id }) => id === key.group_id)?.name ?? copy.agentLostGroup : copy.agentEverything;

  return <>
    <p className="portal-status">{copy.agentsIntro}</p>
    {loadFailed && <p className="portal-status portal-error" role="alert">{copy.agentLoadError}</p>}
    {error && <p className="portal-status portal-error" role="alert">{error}</p>}
    {secret && <NewKey key={secret.value} secret={secret.value} copy={copy} onDone={() => setSecret(null)} />}
    {keys?.length > 0 && <section className="settings-block" aria-labelledby="agent-keys-title">
      <h3 id="agent-keys-title">{copy.agentKeys}</h3>
      <ul className="device-list">{keys.map((key) => <li key={key.id}>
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
    </section>}
    <section className="settings-block" aria-labelledby="agent-create-title">
      <h3 id="agent-create-title">{copy.agentCreate}</h3>
      <form className="settings-form" onSubmit={create}>
        <label className="field">{copy.agentName}<input name="name" required maxLength={80} pattern=".*\S.*" placeholder="Claude Code" autoComplete="off" /></label>
        <label className="field">{copy.agentScope}
          <select value={lostGroup ? 'lost' : group} onChange={(event) => setGroup(event.target.value)} aria-describedby="agent-scope-hint">
            {lostGroup && <option value="lost" disabled>{copy.chooseAudience}</option>}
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
        {secret && <p className="field-hint" id="agent-create-blocked">{copy.agentKeyFirst}</p>}
        <div className="security-actions"><button className="button primary" disabled={pending || Boolean(secret) || lostGroup}
          aria-describedby={secret ? 'agent-create-blocked' : undefined}>{copy.agentCreate}</button></div>
      </form>
    </section>
    <section className="settings-block" aria-labelledby="agent-prompts-title">
      <h3 id="agent-prompts-title">{copy.agentPrompts}</h3>
      <p>{copy.agentPromptsHint}</p>
      {copy.agentPromptList.map(([title, prompt]) => <details key={title} className="agent-prompt">
        <summary>{title}</summary>
        <CopyBlock text={prompt} label={title} copy={copy} />
      </details>)}
    </section>
  </>;
}
