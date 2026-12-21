'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type Keycloak from 'keycloak-js';
import { io } from 'socket.io-client';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { connectIdentity, privateApi, PrivateApiError } from '@/lib/identity';
import { privateText } from '@/lib/private-text';

const HtmlEditor = dynamic(() => import('./html-editor').then((module) => module.HtmlEditor), { ssr: false });
const previewPolicy = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";
const initialHtml = '<!doctype html>\n<html>\n<body>\n  <h1>Artifact</h1>\n</body>\n</html>';
const returnPathKey = 'gallery.returnPath';
const allowedReturnPath = /^\/(?:en\/)?(?:gallery|(?:a|previews)\/[a-z0-9-]+)\/(?:index\.html)?$/;
type Member = { id: string; username: string };
type User = { username: string; admin: boolean };
type Artifact = {
  id: string;
  title: string;
  description: string;
  shared: boolean;
  viewerId?: string;
  status: 'PENDING' | 'READY' | 'FAILED';
  createdAt: string;
};

export function Portal({ locale, portal }: { locale: 'vi' | 'en'; portal: 'login' | 'admin' | 'user' }) {
  const text = privateText[locale];
  const home = locale === 'vi' ? '/' : '/en/';
  const gallery = home + 'gallery/';
  const [identity, setIdentity] = useState<Keycloak>();
  const [user, setUser] = useState<User>();
  const [awaitingAccess, setAwaitingAccess] = useState(false);
  const registrationStarted = useRef(false);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [alert, setAlert] = useState('');
  const [html, setHtml] = useState(initialHtml);
  const [selection, setSelection] = useState('admins');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ title: string; html: string }>();
  const admin = portal === 'admin';
  const signedIn = Boolean(user);
  const canUsePortal = signedIn && (!admin || user?.admin);
  const statuses = { PENDING: text.pending, READY: text.ready, FAILED: text.failed };

  const refresh = useCallback(async (adapter: Keycloak) => {
    setArtifacts(await privateApi<Artifact[]>(adapter, 'artifacts'));
  }, []);

  useEffect(() => {
    let active = true;
    connectIdentity(locale).then(async (adapter) => {
      if (!active) return;
      setIdentity(adapter);
      const query = new URLSearchParams(window.location.search);
      const requestedPath = query.get('next');
      const loginUri = window.location.origin + '/' + locale + '/login';
      if (!adapter.authenticated) {
        if (portal === 'login' && query.get('register') === '1' && !registrationStarted.current) {
          registrationStarted.current = true;
          sessionStorage.setItem(returnPathKey, gallery);
          await adapter.register({ redirectUri: loginUri, locale });
        }
        return;
      }
      const account = await privateApi<User>(adapter, 'session');
      await privateApi<void>(adapter, 'gallery-session', {});
      if (!active) return;
      setUser(account);
      if (portal === 'login') {
        const returnPath = requestedPath ?? sessionStorage.getItem(returnPathKey);
        sessionStorage.removeItem(returnPathKey);
        if (returnPath && allowedReturnPath.test(returnPath)) window.location.replace(returnPath);
      }
    }).catch((error: unknown) => {
      if (!active) return;
      if (error instanceof PrivateApiError && error.status === 403) {
        sessionStorage.removeItem(returnPathKey);
        setAwaitingAccess(true);
      } else {
        setAlert(text.error);
      }
    });
    return () => { active = false; };
  }, [gallery, locale, portal, text.error]);

  useEffect(() => {
    if (!identity || !canUsePortal || portal === 'login') return;
    const adapter = identity;
    let active = true;
    const failure = () => { if (active) setAlert(text.error); };
    refresh(adapter).catch(failure);
    if (admin) privateApi<Member[]>(adapter, 'members').then((list) => {
      if (active) setMembers(list);
    }).catch(failure);

    const socket = io({
      transports: ['websocket'],
      auth: (done) => {
        adapter.updateToken(30)
          .then(() => done({ token: adapter.token }))
          .catch(() => done({}));
      }
    });
    socket.on('connect', () => refresh(adapter).catch(failure));
    socket.on('artifacts:changed', () => refresh(adapter).catch(failure));
    socket.on('disconnect', (reason) => {
      if (active && reason === 'io server disconnect') {
        adapter.updateToken(30).then(() => { if (active) socket.connect(); }).catch(failure);
      }
    });
    return () => {
      active = false;
      socket.disconnect();
    };
  }, [identity, canUsePortal, admin, portal, refresh, text.error]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!identity) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setAlert('');
    try {
      await privateApi(identity, 'artifacts', {
        title: values.get('title'),
        description: values.get('description'),
        html,
        shared: selection === 'members',
        viewerId: selection === 'admins' || selection === 'members' ? null : selection
      });
      form.reset();
      setHtml(initialHtml);
      setSelection('admins');
      await refresh(identity);
    } catch {
      setAlert(text.error);
    } finally {
      setBusy(false);
    }
  }

  async function content(entry: Artifact, download = false) {
    if (!identity) return;
    try {
      const value = await privateApi<{ html: string }>(identity, `artifacts/${entry.id}/content`);
      if (download) {
        const url = URL.createObjectURL(new Blob([value.html], { type: 'text/html' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `artifact-${entry.id}.html`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        setPreview({ html: value.html, title: entry.title });
      }
    } catch {
      setAlert(text.error);
    }
  }

  async function signIn(register = false) {
    if (!identity) return;
    const target = register ? 'login' : portal;
    if (target === 'login') {
      const requestedPath = new URLSearchParams(window.location.search).get('next');
      sessionStorage.setItem(returnPathKey, requestedPath && allowedReturnPath.test(requestedPath) ? requestedPath : gallery);
    }
    const options = { redirectUri: `${window.location.origin}/${locale}/${target}`, locale };
    try {
      await (register ? identity.register(options) : identity.login(options));
    } catch {
      setAlert(text.error);
    }
  }

  async function signOut() {
    if (!identity) return;
    try {
      const result = await fetch('/api/v1/gallery-session', { method: 'DELETE' });
      if (!result.ok) throw new Error('The browser session could not be closed.');
      await identity.logout({ redirectUri: window.location.origin + home });
    } catch {
      setAlert(text.error);
    }
  }

  return <div className="mx-auto min-h-dvh max-w-6xl px-4 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 py-4">
      <a href={home}><Logo /></a>
      <nav aria-label={text.language} className="flex items-center gap-3 text-sm">
        <a href={`/vi/${portal}`} lang="vi" aria-current={locale === 'vi' ? 'page' : undefined}>VI</a>
        <a href={`/en/${portal}`} lang="en" aria-current={locale === 'en' ? 'page' : undefined}>EN</a>
        {(signedIn || awaitingAccess) && <Button variant="outline" onClick={() => void signOut()}>{text.logout}</Button>}
      </nav>
    </header>
    <main className="space-y-6 py-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{text[portal === 'login' ? 'private' : portal]}</h1>
        {signedIn && <span className="text-sm text-zinc-300">{user?.username}</span>}
      </div>
      {alert && <p role="alert" className="rounded-md border border-rose-900 p-3 text-rose-200">{alert}</p>}
      {awaitingAccess && <Card className="max-w-lg"><p>{text.awaitingAccess}</p></Card>}
      {!signedIn && !awaitingAccess && <Card className="max-w-lg space-y-4">
        <p className="text-zinc-300">{identity ? text.loginDescription : text.loading}</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={!identity} onClick={() => void signIn()}>{text.login}</Button>
          <Button variant="outline" disabled={!identity} onClick={() => void signIn(true)}>{text.register}</Button>
        </div>
      </Card>}
      {signedIn && (portal === 'login' || !canUsePortal) && <Card className="flex flex-wrap gap-3">
        {!canUsePortal && <p>{text.denied}</p>}
        <Button asChild><a href={gallery}>{text.gallery}</a></Button>
        <Button asChild><a href={`/${locale}/user`}>{text.user}</a></Button>
        {user?.admin && <Button asChild variant="outline"><a href={`/${locale}/admin`}>{text.admin}</a></Button>}
      </Card>}
      {canUsePortal && portal !== 'login' && <>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><a href={gallery}>{text.gallery}</a></Button>
          {user?.admin && !admin && <Button asChild variant="outline"><a href={`/${locale}/admin`}>{text.access}</a></Button>}
        </div>
        {admin && <Card>
          <h2 className="mb-4 text-xl font-semibold">{text.publish}</h2>
          <form onSubmit={publish} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm">{text.title}<Input name="title" maxLength={160} required /></label>
              <label className="grid gap-2 text-sm">{text.description}<Input name="description" maxLength={800} /></label>
            </div>
            <label className="grid gap-2 text-sm">{text.audience}
              <select className="rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2" value={selection} onChange={(event) => setSelection(event.target.value)}>
                <option value="admins">{text.admins}</option>
                <option value="members">{text.members}</option>
                {members.length > 0 && <optgroup label={text.assigned}>
                  {members.map((member) => <option key={member.id} value={member.id}>{member.username}</option>)}
                </optgroup>}
              </select>
              <span className="text-xs text-zinc-400">{text.assignedHint}</span>
            </label>
            <label className="grid gap-2 text-sm">{text.chooseFile}<Input type="file" accept=".html,.htm,text/html" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void file.text().then(setHtml).catch(() => setAlert(text.error));
            }} /></label>
            <HtmlEditor label={text.html} value={html} edit={setHtml} />
            <Button type="submit" disabled={busy}>{busy ? text.publishing : text.publish}</Button>
          </form>
        </Card>}
        <section className="space-y-3" aria-label={text.overview}>
          <h2 className="text-xl font-semibold">{text.overview}</h2>
          {!artifacts.length && <p className="text-zinc-400">{text.empty}</p>}
          {artifacts.map((artifact) => <Card key={artifact.id} className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 break-words">
              <h3 className="font-semibold">{artifact.title}</h3>
              <p className="text-sm text-zinc-300">{artifact.description}</p>
              <p className="text-xs text-violet-200">{statuses[artifact.status]}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={artifact.status !== 'READY'} onClick={() => void content(artifact)}>{text.preview}</Button>
              <Button variant="outline" disabled={artifact.status !== 'READY'} onClick={() => void content(artifact, true)}>{text.download}</Button>
            </div>
          </Card>)}
        </section>
        {preview && <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">{preview.title}</h2>
            <Button variant="outline" onClick={() => setPreview(undefined)}>{text.close}</Button>
          </div>
          <iframe className="h-96 w-full rounded-md bg-white" title={preview.title} sandbox="" referrerPolicy="no-referrer"
            srcDoc={`<!doctype html><meta http-equiv="Content-Security-Policy" content="${previewPolicy}">${preview.html}`} />
        </Card>}
      </>}
    </main>
  </div>;
}
