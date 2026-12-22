import { createClient } from '@aws-amplifygen3/backend-client-js';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Artifacts from '../app/artifacts';
import Resources, { TypeIcon } from '../app/resources';
import { accountError } from '../app/security';
import Settings from '../app/settings';
import { text } from '../app/text';

const locale = document.documentElement.lang;
const copy = text[locale];
const login = `/${locale}/login/`;
const library = `/${locale}/library/`;
const query = new URLSearchParams(window.location.search);
const callbackURL = new URL(login + '?verified=1', window.location.origin).href;
const turnstileSiteKey = process.env.GALLERY_TURNSTILE_SITE_KEY;
const signupUrl = process.env.GALLERY_SIGNUP_URL;
const signinUrl = signupUrl && new URL('/api/signin', signupUrl).href;
const signupOrigin = process.env.GALLERY_TURNSTILE_SIGNUP_ORIGIN;
const backend = createClient(process.env.AMPLIFY_BACKEND_URL, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY, {
  auth: { authMode: 'token' }
});

function Aside({ register }) {
  if (register) return <aside className="auth-aside auth-aside--steps" aria-labelledby="steps-title">
    <h2 id="steps-title">{copy.stepsTitle}</h2>
    <ol className="auth-steps">{copy.steps.map(([type, title, description], index) => (
      <li key={type} data-type={type}>
        <span className="step-mark" aria-hidden="true"><TypeIcon type={type} />{index + 1}</span>
        <div><strong>{title}</strong><p>{description}</p></div>
      </li>
    ))}</ol>
  </aside>;
  return <aside className="auth-aside" aria-hidden="true">
    <h2>{copy.asideTitle}</h2>
    <div className="auth-search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" /></svg><span>{copy.asideQuery}</span></div>
    <ul className="auth-results">{copy.asideResults.map(([type, title, source]) => (
      <li key={type}><TypeIcon type={type} /><div><strong>{title}</strong><small>{source}</small></div></li>
    ))}</ul>
  </aside>;
}

/** The second sign-in step: a code from the authenticator app, or a backup code. */
function CodeStep({ onRestart }) {
  const [backup, setBackup] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const code = new FormData(event.currentTarget).get('code').replace(/\s/g, '');
    setPending(true);
    setError('');
    try {
      const { data, error } = await (backup
        ? backend.auth.twoFactor.verifyBackupCode({ code })
        : backend.auth.twoFactor.verifyTotp({ code }));
      if (error) throw error;
      if (!data.session?.user?.emailVerified) throw Error(copy.signInError);
      window.location.replace(library);
    } catch (cause) {
      // The backend ends the step after five wrong codes. Later codes fail even when they are right.
      if (cause.code === 'TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE') onRestart(copy.codeAttempts);
      else if (cause.code === 'INVALID_TWO_FACTOR_COOKIE') onRestart(copy.codeExpired);
      else setError(accountError(cause, copy, copy.wrongCode));
      setPending(false);
    }
  }

  return <div className="auth-body">
    <h1>{copy.twoFactor}</h1>
    <p className="auth-switch">{backup ? copy.backupCodeHint : copy.codeHint}</p>
    <form className="auth-form" method="post" onSubmit={submit}>
      <label className="field">{backup ? copy.backupLabel : copy.codeLabel}
        {backup
          ? <input key="backup" name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={32} autoFocus />
          : <input key="app" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required maxLength={7} autoFocus />}
      </label>
      {error && <p className="portal-status portal-error" role="alert">{error}</p>}
      <button className="button primary auth-submit" aria-busy={pending} disabled={pending}>{pending ? copy.verifyingCode : copy.verifyCode}</button>
    </form>
    <div className="code-options">
      <button type="button" className="auth-plain auth-link" onClick={() => { setBackup(!backup); setError(''); }}>{backup ? copy.useAppCode : copy.useBackupCode}</button>
      <button type="button" className="auth-plain auth-link" onClick={() => onRestart('')}>{copy.backToSignIn}</button>
    </div>
  </div>;
}

function Login({ register, connectionError }) {
  const guarded = Boolean(turnstileSiteKey && signupUrl);
  const [notice, setNotice] = useState(query.get('verified') === '1' && !query.has('error') ? copy.verified : '');
  const [error, setError] = useState(query.has('error') ? copy.verificationError : '');
  const [sentTo, setSentTo] = useState('');
  const [longEnough, setLongEnough] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [pending, setPending] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [codeStep, setCodeStep] = useState(false);
  const [token, setToken] = useState('');
  const [widgetFailed, setWidgetFailed] = useState(false);
  const widgetContainer = useRef(null);
  const widgetId = useRef(null);
  const submitting = useRef(false);
  const showWidget = guarded && !sentTo && !codeStep;

  useEffect(() => {
    if (!showWidget) return;
    let script;
    function renderWidget() {
      try {
        const container = widgetContainer.current;
        widgetId.current = window.turnstile.render(container, {
          sitekey: turnstileSiteKey,
          action: register ? 'signup' : 'signin',
          language: locale,
          size: container.clientWidth < 300 ? 'compact' : 'normal',
          'response-field': false,
          callback: (value) => {
            setToken(value);
            setWidgetFailed(false);
          },
          'expired-callback': () => setToken(''),
          'error-callback': () => {
            setToken('');
            setWidgetFailed(true);
          }
        });
      } catch {
        setWidgetFailed(true);
      }
    }
    if (window.turnstile) {
      renderWidget();
    } else {
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = renderWidget;
      script.onerror = () => setWidgetFailed(true);
      document.head.append(script);
    }
    return () => {
      if (script) {
        script.onload = null;
        script.onerror = null;
        script.remove();
      }
      if (widgetId.current !== null) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [showWidget, register]);

  async function submit(event) {
    event.preventDefault();
    if (pending || submitting.current || (guarded && !token)) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = values.get('email').trim();
    const password = values.get('password');
    submitting.current = true;
    setPending(true);
    setError('');
    setNotice('');
    setUnverifiedEmail('');

    try {
      if (register) {
        const name = values.get('name').trim();
        if (guarded) {
          const result = await fetch(signupUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, name, locale, token })
          });
          if (!result.ok) throw Object.assign(new Error(copy.signUpError), { status: result.status, turnstile: result.status === 403 });
          setToken('');
        } else {
          const { error } = await backend.auth.signUp.email({ email, password, name, callbackURL });
          if (error) throw error;
        }
        form.reset();
        setLongEnough(false);
        setSentTo(email);
      } else {
        if (guarded) {
          const check = await fetch(signinUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token })
          }).catch(() => ({ ok: false, status: 0 }));
          if (!check.ok) throw Object.assign(new Error(copy.turnstileError), { status: check.status, turnstile: check.status === 403 });
        }
        const { data, error } = await backend.auth.signIn.email({ email, password });
        if (error) throw error;
        if (data.twoFactorRedirect) {
          form.reset();
          setToken('');
          setCodeStep(true);
          return;
        }
        if (!data.session?.user?.emailVerified) throw Error(copy.signInError);
        window.location.replace(library);
      }
    } catch (cause) {
      if (cause.turnstile) {
        setError(copy.turnstileError);
      } else if (cause.code === 'EMAIL_NOT_VERIFIED') {
        setError(copy.unverified);
        setUnverifiedEmail(email);
      } else if (cause.status === 0 || cause.status >= 500) {
        setError(copy.connectionError);
      } else if (cause.status === 429) {
        setError(copy.tryLater);
      } else {
        setError(register ? copy.signUpError : copy.signInError);
      }
      if (guarded) {
        setToken('');
        if (widgetId.current !== null) window.turnstile.reset(widgetId.current);
      }
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  async function resend(email) {
    setPending(true);
    setNotice('');
    setError('');
    try {
      const { error } = await backend.auth.resendVerificationEmail({ email, callbackURL });
      if (error) throw error;
      setNotice(copy.checkEmail);
    } catch (cause) {
      setError(cause.status === 429 ? copy.tryLater : copy.verificationError);
    } finally {
      setPending(false);
    }
  }

  const alerts = <>
    {widgetFailed && !sentTo && <p className="portal-status portal-error" role="alert">{copy.turnstileError}</p>}
    {notice && <p className="portal-status portal-notice" role="status">{notice}</p>}
    {(error || connectionError) && <p className="portal-status portal-error" role="alert">{error || connectionError}</p>}
  </>;

  return <>
    <section className="auth-card">
      {sentTo && <div className="auth-body auth-sent">
        <span className="auth-envelope" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7.5 8 6 8-6" /></svg></span>
        <h1>{copy.inboxTitle}</h1>
        <p role="status">{copy.inboxText} <strong>{sentTo}</strong>.</p>
        {alerts}
        <div className="welcome-actions">
          <a className="button primary" href={login}>{copy.signIn}</a>
          <button type="button" className="button" disabled={pending} onClick={() => resend(sentTo)}>{copy.resend}</button>
        </div>
        <button type="button" className="auth-plain auth-link" onClick={() => { setSentTo(''); setNotice(''); setError(''); }}>{copy.otherEmail}</button>
      </div>}
      {codeStep && <CodeStep onRestart={(message) => { setCodeStep(false); setError(message); }} />}
      <div className="auth-body" hidden={Boolean(sentTo) || codeStep}>
        <h1>{register ? copy.signUp : copy.signIn}</h1>
        <p className="auth-switch">{register ? copy.haveAccount : copy.noAccount}{' '}
          <a href={register ? login : login + '?register=1'}>{register ? copy.signIn : copy.signUp}</a></p>
        <form className="auth-form" method="post" onSubmit={submit}>
          {register && <label className="field">{copy.fullName}<input name="name" autoComplete="name" required maxLength={100} /></label>}
          <label className="field">Email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
          <div className="field">
            <label htmlFor="password">{copy.password}</label>
            <div className="password-input">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'} required
                minLength={register ? 8 : undefined} maxLength={128} aria-describedby={register ? 'password-rule' : undefined}
                onChange={(event) => setLongEnough(event.target.value.length >= 8)}
                onKeyUp={(event) => setCapsLock(event.getModifierState('CapsLock'))} onBlur={() => setCapsLock(false)} />
              <button type="button" aria-controls="password" aria-label={showPassword ? copy.hidePasswordLabel : copy.showPasswordLabel}
                data-shown={showPassword || undefined} onClick={() => setShowPassword((visible) => !visible)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /><path className="slash" d="m4 4 16 16" /></svg>
              </button>
            </div>
            {register && <p className="field-rule" id="password-rule" data-met={longEnough || undefined}>{copy.passwordRule}</p>}
            {capsLock && <p className="field-caps" role="status">{copy.capsLock}</p>}
          </div>
          {guarded && <div ref={widgetContainer}></div>}
          {!sentTo && alerts}
          <button className="button primary auth-submit" aria-busy={pending} disabled={pending || (guarded && !token)}>
            {pending ? (register ? copy.signingUp : copy.signingIn) : register ? copy.signUp : copy.signIn}</button>
        </form>
        {unverifiedEmail && <button type="button" className="button auth-submit" disabled={pending} onClick={() => resend(unverifiedEmail)}>{copy.resend}</button>}
      </div>
    </section>
    <Aside register={register} />
  </>;
}

const settingsModes = ['settings', 'security', 'agents'];
const modes = ['links', 'artifacts', ...settingsModes];
const hashOf = (mode) => mode === 'links' ? '' : '#' + mode;
const modeInAddress = () => modes.find((mode) => mode !== 'links' && hashOf(mode) === window.location.hash) ?? 'links';

/** Switches between saved links, artifacts and the settings sections, and keeps the choice in the address. */
function Library({ user: signedIn }) {
  const [user, setUser] = useState(signedIn);
  const [mode, setMode] = useState(modeInAddress);
  // Once opened, artifacts and settings stay mounted, so a draft, new backup codes or a new agent key survive the switch.
  const [opened, setOpened] = useState([mode]);
  useEffect(() => {
    const follow = () => setMode(modeInAddress());
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);
  useEffect(() => {
    setOpened((current) => current.includes(mode) ? current : [...current, mode]);
    const languageSwitch = document.querySelector('.languages a:not([aria-current])');
    if (languageSwitch) languageSwitch.setAttribute('href', languageSwitch.pathname + hashOf(mode));
  }, [mode]);
  function choose(next) {
    setMode(next);
    window.history.replaceState(null, '', hashOf(next) || window.location.pathname + window.location.search);
  }
  const inSettings = settingsModes.includes(mode);
  const tools = <><div className="library-modes" role="group" aria-label={copy.content}>
    {[['links', copy.links], ['artifacts', copy.artifacts]].map(([value, label]) =>
      <button type="button" key={value} aria-pressed={mode === value} onClick={() => choose(value)}>{label}</button>)}
  </div>
  <button type="button" className="button settings-button" aria-pressed={inSettings} onClick={() => { if (!inSettings) choose('settings'); }}>{copy.settings}</button></>;
  const signOut = () => window.location.replace(login);
  return <>
    {mode === 'links' && <Resources backend={backend} copy={copy} titleAs="h1" onSignOut={signOut} tools={tools} />}
    {(mode === 'artifacts' || opened.includes('artifacts')) && <div className="library-mode" hidden={mode !== 'artifacts'}>
      <Artifacts backend={backend} copy={copy} me={user.id} onSignOut={signOut} tools={tools} />
    </div>}
    {(inSettings || opened.some((entry) => settingsModes.includes(entry))) && <div className="library-mode" hidden={!inSettings}>
      <Settings backend={backend} copy={copy} locale={locale} user={user} section={mode} onSection={choose}
        onUserChange={(change) => setUser((current) => ({ ...current, ...change }))} onSignOut={signOut} tools={tools} />
    </div>}
  </>;
}

function Portal({ route }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    backend.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setError(true);
        return;
      }
      const signedIn = data.session?.user?.emailVerified;
      if (signedIn && route === 'login') window.location.replace(library);
      else if (!signedIn && route === 'library') window.location.replace(login);
      else if (signedIn) setUser(data.session.user);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [route]);

  // Form hiện ngay, không chờ kiểm tra phiên. Ai đã đăng nhập sẽ được chuyển sang thư viện.
  if (route === 'login') {
    return <Login register={query.get('register') === '1'} connectionError={error ? copy.connectionError : ''} />;
  }
  if (error) return <p className="portal-status portal-error" role="alert">{copy.connectionError}</p>;
  if (!user) return <p className="portal-status" role="status">{copy.checking}</p>;

  return <Library user={user} />;
}

const portal = document.querySelector('[data-portal]');
if (portal) {
  const languageSwitch = document.querySelector('.languages a:not([aria-current])');
  const register = portal.dataset.portal === 'login' && query.get('register') === '1';
  // The Turnstile widget only works on this origin, so the whole sign-in page moves there.
  if (portal.dataset.portal === 'login' && signupOrigin && signupOrigin !== window.location.origin) {
    window.location.replace(new URL(login + window.location.search + window.location.hash, signupOrigin));
  } else {
    if (languageSwitch && register) languageSwitch.href += '?register=1';
    createRoot(portal).render(<Portal route={portal.dataset.portal} />);
  }
}

const analytics = document.querySelector('script[data-web-analytics]')?.dataset.webAnalytics;
// AWS email verification can return to the welcome route with a query or fragment.
if (analytics && !window.location.search && !window.location.hash) {
  void backend.auth.getSession().then(({ data, error }) => {
    if (error || data.session) return;
    const beacon = document.createElement('script');
    beacon.type = 'module';
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.dataset.cfBeacon = JSON.stringify({ token: analytics, spa: false });
    document.head.append(beacon);
  }).catch(() => {});
}
