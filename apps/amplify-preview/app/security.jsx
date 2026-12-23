'use client';

import { useCallback, useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';

/** Asks before the page is left or reloaded while it shows something that cannot be shown again. */
export function useLeaveWarning(active) {
  useEffect(() => {
    if (!active) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);
}

/** An inline SVG, because the library's policy allows no data: images. */
function QrCode({ value, label }) {
  const code = qrcode(0, 'M');
  code.addData(value);
  code.make();
  const size = code.getModuleCount();
  let path = '';
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (code.isDark(row, column)) path += `M${column} ${row}h1v1h-1z`;
    }
  }
  return <svg className="qr-code" viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label={label} shapeRendering="crispEdges">
    <path fill="#fff" d={`M-4-4h${size + 8}v${size + 8}h-${size + 8}z`} />
    <path fill="#000" d={path} />
  </svg>;
}

/** Runs one change at a time. The action returns the notice to show once it has worked. */
export function useAction(copy, fallback) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function clear() {
    setNotice('');
    setError('');
  }

  async function run(action) {
    if (pending) return;
    setPending(true);
    clear();
    try {
      setNotice(await action() ?? '');
    } catch (cause) {
      setError(accountError(cause, copy, fallback));
    } finally {
      setPending(false);
    }
  }

  const status = <>
    {notice && <p className="portal-status portal-notice" role="status">{notice}</p>}
    {error && <p className="portal-status portal-error" role="alert">{error}</p>}
  </>;
  return { pending, run, clear, setError, status };
}

function BackupCodes({ codes, copy }) {
  function download() {
    const url = URL.createObjectURL(new Blob([`ArtifactDesk\n${copy.backupTitle}\n\n${codes.join('\n')}\n`], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'artifactdesk-backup-codes.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <>
    <p>{copy.backupHint}</p>
    <ul className="backup-codes">{codes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
    <button type="button" className="button" onClick={download}>{copy.backupDownload}</button>
  </>;
}

export function accountError(cause, copy, fallback) {
  if (cause?.code === 'INVALID_PASSWORD') return copy.wrongPassword;
  if (cause?.code === 'INVALID_CODE' || cause?.code === 'INVALID_BACKUP_CODE') return copy.wrongCode;
  if (cause?.code === 'ACCOUNT_TEMPORARILY_LOCKED') return copy.codeLocked;
  if (cause?.code === 'KEYS_LEFT') return copy.passwordChangedKeysLeft;
  if (cause?.status === 429) return copy.tryLater;
  if (cause?.status === 0 || cause?.status >= 500) return copy.connectionError;
  return fallback;
}

function PasswordForm({ backend, copy, email, onChanged }) {
  const { pending, run, clear, setError, status } = useAction(copy, copy.changePasswordError);

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const newPassword = values.get('new-password');
    if (newPassword !== values.get('repeat-password')) {
      clear();
      setError(copy.passwordMismatch);
      return;
    }
    void run(async () => {
      const { error } = await backend.auth.changePassword({
        currentPassword: values.get('current-password'), newPassword, revokeOtherSessions: true
      });
      if (error) throw error;
      form.reset();
      onChanged();
      if (!values.has('remove-keys')) return copy.passwordChanged;
      // A delete needs a filter. The backend only lets members reach their own keys.
      const removal = await backend.from('agent_keys').delete().not('id', 'is', null);
      if (removal.error) throw Object.assign(new Error('Keys left'), { code: 'KEYS_LEFT' });
      return copy.passwordChangedKeysRemoved;
    });
  }

  return <section className="settings-block" aria-labelledby="change-password-title">
    <h3 id="change-password-title">{copy.changePassword}</h3>
    <p>{copy.changePasswordHint}</p>
    {status}
    <form className="settings-form" method="post" onSubmit={submit}>
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <label className="field">{copy.currentPassword}
        <input name="current-password" type="password" autoComplete="current-password" required maxLength={128} /></label>
      <label className="field">{copy.newPassword}
        <input name="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} aria-describedby="new-password-rule" />
        <span className="field-hint" id="new-password-rule">{copy.passwordRule}</span></label>
      <label className="field">{copy.repeatPassword}
        <input name="repeat-password" type="password" autoComplete="new-password" required maxLength={128} /></label>
      <label className="settings-check"><input name="remove-keys" type="checkbox" aria-describedby="remove-keys-hint" />
        <span>{copy.removeAgentKeys}<span className="field-hint" id="remove-keys-hint">{copy.removeAgentKeysHint}</span></span></label>
      <div className="security-actions"><button className="button primary" disabled={pending}>{copy.changePassword}</button></div>
    </form>
  </section>;
}

function TwoFactor({ backend, copy, enabled, onChange }) {
  const { pending, run, clear, status } = useAction(copy, copy.twoFactorError);
  const [setup, setSetup] = useState(null);
  // New codes replace the old ones as soon as they arrive, so they stay until the member puts them away.
  const [codes, setCodes] = useState(null);
  useLeaveWarning(codes !== null);
  // What the password is for. While two-factor is on, the member picks this first.
  const [action, setAction] = useState('');

  function choose(next) {
    setAction(next);
    clear();
  }

  function submitPassword(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    void run(async () => {
      let notice;
      if (!enabled) {
        const { data, error } = await backend.auth.twoFactor.enable({ password, issuer: 'ArtifactDesk' });
        if (error) throw error;
        setSetup(data);
      } else if (action === 'disable') {
        const { error } = await backend.auth.twoFactor.disable({ password });
        if (error) throw error;
        setCodes(null);
        onChange(false);
        notice = copy.twoFactorDisabled;
      } else if (action === 'codes') {
        const { data, error } = await backend.auth.twoFactor.generateBackupCodes({ password });
        if (error) throw error;
        setCodes(data.backupCodes);
      }
      setAction('');
      return notice;
    });
  }

  function confirmSetup(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get('code').replace(/\s/g, '');
    void run(async () => {
      const { error } = await backend.auth.twoFactor.verifyTotp({ code });
      if (error) throw error;
      setSetup(null);
      onChange(true);
      return copy.twoFactorEnabled;
    });
  }

  const secret = setup && new URL(setup.totpURI).searchParams.get('secret');
  return <section className="settings-block" aria-labelledby="two-factor-title">
    <h3 id="two-factor-title">{copy.twoFactor}</h3>
    {!setup && <p>{enabled ? copy.twoFactorOn : copy.twoFactorOff}</p>}
    {status}
    {setup ? <form className="settings-form" onSubmit={confirmSetup}>
      <h4>{copy.scanTitle}</h4>
      <p>{copy.scanHint}</p>
      <QrCode value={setup.totpURI} label={copy.qrLabel} />
      <p>{copy.secretHint} <code className="secret-key">{secret.match(/.{1,4}/g).join(' ')}</code></p>
      <h4>{copy.saveCodesTitle}</h4>
      <BackupCodes codes={setup.backupCodes} copy={copy} />
      <h4>{copy.confirmTitle}</h4>
      <label className="field">{copy.codeLabel}
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required /></label>
      <div className="security-actions">
        <button className="button primary" disabled={pending}>{copy.confirmEnable}</button>
        <button type="button" className="button" disabled={pending} onClick={() => { setSetup(null); clear(); }}>{copy.cancel}</button>
      </div>
    </form> : <>
      {codes && <div className="settings-form">
        <h4>{copy.backupTitle}</h4>
        <BackupCodes codes={codes} copy={copy} />
        <div className="security-actions"><button type="button" className="button" onClick={() => setCodes(null)}>{copy.codesSaved}</button></div>
      </div>}
      {enabled && !action ? <div className="security-actions">
        <button type="button" className="button" onClick={() => choose('codes')}>{copy.newBackupCodes}</button>
        <button type="button" className="button" onClick={() => choose('disable')}>{copy.disableTwoFactor}</button>
      </div> : <form key={action} className="settings-form" method="post" onSubmit={submitPassword}>
        {action === 'codes' && <p>{copy.newBackupCodesHint}</p>}
        <label className="field">{copy.currentPassword}
          <input name="password" type="password" autoComplete="current-password" required maxLength={128} autoFocus={enabled} /></label>
        <div className="security-actions">
          <button className="button primary" disabled={pending}>
            {!enabled ? copy.enableTwoFactor : action === 'disable' ? copy.disableTwoFactor : copy.newBackupCodes}</button>
          {enabled && <button type="button" className="button" disabled={pending} onClick={() => choose('')}>{copy.cancel}</button>}
        </div>
      </form>}
    </>}
  </section>;
}

// The first match wins: Edge and Opera also call themselves Chrome, and Chrome calls itself Safari.
const browsers = [[/Edg/, 'Edge'], [/OPR\//, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'],
  [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']];
const systems = [[/iPhone|iPad/, 'iOS'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/CrOS/, 'ChromeOS'], [/Mac OS/, 'macOS'], [/Linux/, 'Linux']];

function deviceName(agent = '', copy) {
  const nameIn = (list) => list.find(([pattern]) => pattern.test(agent))?.[1];
  const [browser, system] = [nameIn(browsers), nameIn(systems)];
  return browser && system ? copy.browserOn(browser, system) : browser ?? system ?? copy.unknownDevice;
}

/** The id of the session this page uses, which the backend puts in the access token. */
async function currentSessionId(backend) {
  const { data } = await backend.auth.getSession();
  const payload = data.session?.access_token.split('.')[1];
  if (!payload) return undefined;
  const claims = JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/')).replace(/[^\x20-\x7e]/g, '?'));
  // The library's types call it session_id.
  return claims.sid ?? claims.session_id;
}

function Devices({ backend, copy, active, version }) {
  const { pending, run, status } = useAction(copy, copy.actionError);
  // null while loading, 'old' when the backend no longer lists them, 'failed' when it could not be reached.
  const [devices, setDevices] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data, error } = await backend.auth.listSessions();
      if (error) throw error;
      let current = await currentSessionId(backend);
      if (!data.sessions.some(({ id }) => id === current)) {
        // Turning two-factor on or off replaces the session, while the cached token still names the old one.
        await backend.auth.refreshSession();
        current = await currentSessionId(backend);
      }
      return data.sessions.map((session) => ({ ...session, current: session.id === current }))
        .sort((a, b) => b.current - a.current || b.createdAt.localeCompare(a.createdAt));
    } catch (cause) {
      // The backend only lists sessions during the first day after signing in.
      return cause?.code === 'SESSION_NOT_FRESH' ? 'old' : 'failed';
    }
  }, [backend]);

  useEffect(() => {
    if (!active) return;
    let shown = true;
    void load().then((next) => { if (shown) setDevices(next); });
    return () => { shown = false; };
  }, [load, active, version]);

  function signOut(change, notice) {
    void run(async () => {
      const { error } = await change();
      if (error) throw error;
      setDevices(await load());
      return notice;
    });
  }

  const listed = Array.isArray(devices);
  return <section className="settings-block" aria-labelledby="devices-title">
    <h3 id="devices-title">{copy.devices}</h3>
    <p>{copy.devicesHint}</p>
    {status}
    {devices === null && <p role="status">{copy.loadingDevices}</p>}
    {devices === 'old' && <p>{copy.devicesOld}</p>}
    {devices === 'failed' && <p className="portal-status portal-error" role="alert">{copy.devicesError}</p>}
    {listed && <ul className="device-list">{devices.map((device) => <li key={device.id}>
      <div><strong>{deviceName(device.userAgent, copy)}</strong>
        <small>{copy.signedInAt} {new Date(device.createdAt).toLocaleString(document.documentElement.lang, { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
      {device.current ? <em>{copy.thisDevice}</em> : <button type="button" className="button" disabled={pending}
        aria-label={`${copy.signOut}: ${deviceName(device.userAgent, copy)}`}
        onClick={() => signOut(() => backend.auth.revokeSession({ token: device.token }), copy.deviceSignedOut)}>{copy.signOut}</button>}
    </li>)}</ul>}
    {(devices === 'old' || (listed && devices.length > 1)) && <div className="security-actions">
      <button type="button" className="button" disabled={pending}
        onClick={() => signOut(() => backend.auth.revokeOtherSessions(), copy.othersSignedOut)}>{copy.signOutOthers}</button>
    </div>}
  </section>;
}

/** Password, two-factor and signed-in devices. `active` is false while the section is hidden. */
export default function Security({ backend, copy, email, active, twoFactor, onTwoFactor }) {
  // Changing the password signs the other devices out, so their list is read again.
  const [passwordChanges, setPasswordChanges] = useState(0);
  return <>
    <PasswordForm backend={backend} copy={copy} email={email} onChanged={() => setPasswordChanges((count) => count + 1)} />
    <TwoFactor backend={backend} copy={copy} enabled={twoFactor} onChange={onTwoFactor} />
    <Devices backend={backend} copy={copy} active={active} version={passwordChanges} />
  </>;
}
