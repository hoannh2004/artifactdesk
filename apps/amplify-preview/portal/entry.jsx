import { createClient } from '@aws-amplifygen3/backend-client-js';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Resources from '../app/resources';
import { text } from '../app/text';

const locale = document.documentElement.lang;
const copy = text[locale];
const login = `/${locale}/login/`;
const library = `/${locale}/library/`;
const query = new URLSearchParams(window.location.search);
const callbackURL = new URL(login + '?verified=1', window.location.origin).href;
const backend = createClient(process.env.AMPLIFY_BACKEND_URL, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY, {
  auth: { authMode: 'token' }
});

function Login() {
  const register = query.get('register') === '1';
  const [notice, setNotice] = useState(query.get('verified') === '1' && !query.has('error') ? copy.verified : '');
  const [error, setError] = useState(query.has('error') ? copy.verificationError : '');
  const [pending, setPending] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = values.get('email').trim();
    const password = values.get('password');
    setPending(true);
    setError('');
    setNotice('');
    setUnverifiedEmail('');

    try {
      if (register) {
        const { error } = await backend.auth.signUp.email({
          email, password, name: values.get('name').trim(), callbackURL
        });
        if (error) throw error;
        form.reset();
        setNotice(copy.checkEmail);
        setUnverifiedEmail(email);
      } else {
        const { data, error } = await backend.auth.signIn.email({ email, password });
        if (error) throw error;
        if (!data.session?.user?.emailVerified) throw Error(copy.signInError);
        window.location.replace(library);
      }
    } catch (cause) {
      if (cause.code === 'EMAIL_NOT_VERIFIED') {
        setError(copy.unverified);
        setUnverifiedEmail(email);
      } else if (cause.status === 0 || cause.status >= 500) {
        setError(copy.connectionError);
      } else if (cause.status === 429) {
        setError(copy.tryLater);
      } else {
        setError(register ? copy.signUpError : copy.signInError);
      }
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    setPending(true);
    setNotice('');
    setError('');
    try {
      const { error } = await backend.auth.resendVerificationEmail({ email: unverifiedEmail, callbackURL });
      if (error) throw error;
      setNotice(copy.checkEmail);
    } catch (cause) {
      setError(cause.status === 429 ? copy.tryLater : copy.verificationError);
    } finally {
      setPending(false);
    }
  }

  return <>
    <nav className="auth-tabs" aria-label={copy.access}>
      <a href={login} aria-current={register ? undefined : 'page'}>{copy.signIn}</a>
      <a href={login + '?register=1'} aria-current={register ? 'page' : undefined}>{copy.signUp}</a>
    </nav>
    <h1>{register ? copy.signUp : copy.signIn}</h1>
    {register && <p className="auth-intro">{copy.registerIntro}</p>}
    <form className="auth-form" method="post" onSubmit={submit} aria-busy={pending}>
      {register && <label>{copy.fullName}<input name="name" autoComplete="name" required maxLength={100} /></label>}
      <label>Email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <div className="password-field">
        <label htmlFor="password">{copy.password}</label>
        <div className="password-input">
          <input id="password" name="password" type={showPassword ? 'text' : 'password'}
            autoComplete={register ? 'new-password' : 'current-password'} required
            minLength={register ? 8 : undefined} maxLength={128} />
          <button type="button" aria-controls="password" aria-label={showPassword ? copy.hidePasswordLabel : copy.showPasswordLabel}
            onClick={() => setShowPassword((visible) => !visible)}>
            {showPassword ? copy.hidePassword : copy.showPassword}
          </button>
        </div>
      </div>
      <button className="button primary" disabled={pending}>{register ? copy.signUp : copy.signIn}<span aria-hidden="true">→</span></button>
    </form>
    {notice && <p className="portal-status portal-notice" role="status">{notice}</p>}
    {error && <p className="portal-status portal-error" role="alert">{error}</p>}
    {unverifiedEmail && <button type="button" className="button auth-resend" disabled={pending} onClick={resend}>{copy.resend}</button>}
  </>;
}

function Portal({ route }) {
  const [ready, setReady] = useState(false);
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
      else setReady(true);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [route]);

  if (error) return <p className="portal-status portal-error" role="alert">{copy.connectionError}</p>;
  if (!ready) return <p className="portal-status" role="status">{copy.checking}</p>;
  if (route === 'login') return <Login />;

  return <Resources backend={backend} copy={copy} titleAs="h1" onSignOut={() => window.location.replace(login)} />;
}

const portal = document.querySelector('[data-portal]');
if (portal) {
  const languageSwitch = document.querySelector('.languages a:not([aria-current])');
  if (languageSwitch && query.get('register') === '1') languageSwitch.href += '?register=1';
  createRoot(portal).render(<Portal route={portal.dataset.portal} />);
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
