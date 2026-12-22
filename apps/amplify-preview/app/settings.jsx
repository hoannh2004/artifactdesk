import { useState } from 'react';
import Agents from './agents';
import { SignOutButton, TypeIcon } from './resources';
import Security, { useAction } from './security';

function Profile({ backend, copy, user, onChange }) {
  const { pending, run, status } = useAction(copy, copy.profileError);

  function submit(event) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem('name');
    const name = input.value.trim();
    void run(async () => {
      const { error } = await backend.auth.updateUser({ name });
      if (error) throw error;
      input.value = name;
      onChange({ name });
      return copy.profileSaved;
    });
  }

  return <section className="settings-block" aria-labelledby="profile-title">
    <h3 id="profile-title">{copy.profile}</h3>
    <p>{copy.profileHint}</p>
    {status}
    <form className="settings-form" onSubmit={submit}>
      <label className="field">{copy.fullName}
        <input name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*" defaultValue={user.name} /></label>
      <label className="field">Email
        <input type="email" value={user.email ?? ''} readOnly /></label>
      <div className="security-actions"><button className="button primary" disabled={pending}>{copy.save}</button></div>
    </form>
  </section>;
}

/** Every section stays mounted, so new backup codes or a new agent key are not lost when the member looks at another one. */
export default function Settings({ backend, copy, locale, user, section, onSection, onUserChange, onSignOut, tools }) {
  const [message, setMessage] = useState('');
  const sections = [['settings', copy.account, 'slides'], ['security', copy.security, 'document'], ['agents', copy.agents, 'design']];
  return <>
    <div className="resource-heading">
      <h1>{copy.settings}</h1>
      {tools}
      <SignOutButton backend={backend} copy={copy} onSignOut={onSignOut} onError={setMessage} />
    </div>
    {message && <p className="portal-status portal-error" role="alert">{message}</p>}
    <div className="library-workspace">
      <aside className="library-categories" aria-label={copy.settingsSections}>
        <p>{copy.settingsSections}</p>
        {sections.map(([id, label, type]) => <button type="button" key={id} className="category-filter" data-type={type}
          aria-pressed={section === id} onClick={() => onSection(id)}>
          <span className="category-icon"><TypeIcon type={type} /></span>{label}
        </button>)}
      </aside>
      <div className="resource-panel">
        <div hidden={section !== 'settings'}>
          <h2>{copy.account}</h2>
          <Profile backend={backend} copy={copy} user={user} onChange={onUserChange} />
        </div>
        <div hidden={section !== 'security'}>
          <h2>{copy.security}</h2>
          <Security backend={backend} copy={copy} email={user.email} active={section === 'security'}
            twoFactor={Boolean(user.twoFactorEnabled)} onTwoFactor={(twoFactorEnabled) => onUserChange({ twoFactorEnabled })} />
        </div>
        <div hidden={section !== 'agents'}>
          <h2>{copy.agents}</h2>
          <Agents backend={backend} copy={copy} locale={locale} active={section === 'agents'} />
        </div>
      </div>
    </div>
  </>;
}
