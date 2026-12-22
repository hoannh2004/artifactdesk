'use client';

import { useEffect, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';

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

export function twoFactorError(cause, copy, fallback) {
  if (cause?.code === 'INVALID_PASSWORD') return copy.wrongPassword;
  if (cause?.code === 'INVALID_CODE' || cause?.code === 'INVALID_BACKUP_CODE') return copy.wrongCode;
  if (cause?.code === 'ACCOUNT_TEMPORARILY_LOCKED') return copy.codeLocked;
  if (cause?.status === 429) return copy.tryLater;
  if (cause?.status === 0 || cause?.status >= 500) return copy.connectionError;
  return fallback;
}

function SecurityDialog({ backend, copy, enabled, codes, onCodes, onChange, onClose }) {
  const dialog = useRef(null);
  const [setup, setSetup] = useState(null);
  // What the password is for. While two-factor is on, the member picks this first.
  const [action, setAction] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function run(action) {
    if (pending) return;
    setPending(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (cause) {
      setError(twoFactorError(cause, copy, copy.twoFactorError));
    } finally {
      setPending(false);
    }
  }

  function choose(next) {
    setAction(next);
    setError('');
    setNotice('');
  }

  function submitPassword(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    void run(async () => {
      if (!enabled) {
        const { data, error } = await backend.auth.twoFactor.enable({ password, issuer: 'ArtifactDesk' });
        if (error) throw error;
        setSetup(data);
      } else if (action === 'disable') {
        const { error } = await backend.auth.twoFactor.disable({ password });
        if (error) throw error;
        onCodes(null);
        onChange(false);
        setNotice(copy.twoFactorDisabled);
      } else if (action === 'codes') {
        const { data, error } = await backend.auth.twoFactor.generateBackupCodes({ password });
        if (error) throw error;
        onCodes(data.backupCodes);
      }
      setAction('');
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
      setNotice(copy.twoFactorEnabled);
    });
  }

  const secret = setup && new URL(setup.totpURI).searchParams.get('secret');
  return <dialog ref={dialog} className="artifact-preview security-dialog" onClose={onClose} aria-labelledby="security-title"
    onCancel={(event) => { if (pending) event.preventDefault(); }}>
    <div className="artifact-preview-heading">
      <h2 id="security-title">{copy.twoFactor}</h2>
      <button type="button" className="button" disabled={pending} onClick={() => dialog.current?.close()}>{copy.close}</button>
    </div>
    {notice && <p className="portal-status portal-notice" role="status">{notice}</p>}
    {error && <p className="portal-status portal-error" role="alert">{error}</p>}
    {setup ? <form className="security-form" onSubmit={confirmSetup}>
      <h3>{copy.scanTitle}</h3>
      <p>{copy.scanHint}</p>
      <QrCode value={setup.totpURI} label={copy.qrLabel} />
      <p>{copy.secretHint} <code className="secret-key">{secret.match(/.{1,4}/g).join(' ')}</code></p>
      <h3>{copy.backupTitle}</h3>
      <BackupCodes codes={setup.backupCodes} copy={copy} />
      <h3>{copy.confirmTitle}</h3>
      <label className="field">{copy.codeLabel}
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required /></label>
      <button className="button primary" disabled={pending}>{copy.confirmEnable}</button>
    </form> : <div className="security-form">
      <p>{enabled ? copy.twoFactorOn : copy.twoFactorOff}</p>
      {codes && <><h3>{copy.backupTitle}</h3><BackupCodes codes={codes} copy={copy} /></>}
      {enabled && !action ? <div className="security-actions">
        <button type="button" className="button" onClick={() => choose('codes')}>{copy.newBackupCodes}</button>
        <button type="button" className="button" onClick={() => choose('disable')}>{copy.disableTwoFactor}</button>
      </div> : <form key={action} className="security-form" onSubmit={submitPassword}>
        {action === 'codes' && <p>{copy.newBackupCodesHint}</p>}
        <label className="field">{copy.currentPassword}
          <input name="password" type="password" autoComplete="current-password" required maxLength={128} autoFocus={enabled} /></label>
        <div className="security-actions">
          <button className="button primary" disabled={pending}>
            {!enabled ? copy.enableTwoFactor : action === 'disable' ? copy.disableTwoFactor : copy.newBackupCodes}</button>
          {enabled && <button type="button" className="button" disabled={pending} onClick={() => choose('')}>{copy.cancel}</button>}
        </div>
      </form>}
    </div>}
  </dialog>;
}

/** Opens the two-factor settings. */
export default function Security({ backend, copy, enabled, onChange }) {
  const [open, setOpen] = useState(false);
  // Kept here rather than in the dialog: a browser can close a dialog despite onCancel, and new codes
  // have already replaced the old ones by the time they arrive. They reopen it so they are always seen.
  const [codes, setCodes] = useState(null);
  function showCodes(next) {
    setCodes(next);
    if (next) setOpen(true);
  }
  function close() {
    setOpen(false);
    setCodes(null);
  }
  return <>
    <button type="button" className="button" onClick={() => setOpen(true)}>{copy.security}</button>
    {open && <SecurityDialog backend={backend} copy={copy} enabled={enabled} codes={codes} onCodes={showCodes} onChange={onChange} onClose={close} />}
  </>;
}
