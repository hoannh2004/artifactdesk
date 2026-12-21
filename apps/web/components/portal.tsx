'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type Keycloak from 'keycloak-js';
import { io } from 'socket.io-client';
import { Logo, shapes } from '@/components/logo';
import { ThemeSwitch } from '@/components/theme-switch';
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
const flag = 'h-3.5 w-5 rounded-[3px] object-cover shadow-[0_0_0_1px_#0000001a]';
const languageLink = 'flex h-8 items-center gap-1.5 px-2.5 max-sm:px-1.5 rounded-full text-xs font-semibold text-muted hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-sm';
const field = 'grid gap-2 text-sm font-semibold';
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
  const statuses = {
    PENDING: [text.pending, 'bg-pending text-on-pending'],
    READY: [text.ready, 'bg-ready text-on-ready'],
    FAILED: [text.failed, 'bg-danger text-on-danger']
  };
  const title = text[portal === 'login' ? 'private' : portal];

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
      if (!adapter.authenticated) {
        // Chưa đăng nhập thì sang thẳng form của Keycloak. replace() để nút Back không quay lại đây.
        if (portal === 'login') sessionStorage.setItem(returnPathKey, requestedPath ?? gallery);
        const options = { redirectUri: `${window.location.origin}/${locale}/${portal}`, locale };
        const register = portal === 'login' && query.get('register') === '1';
        window.location.replace(await (register ? adapter.createRegisterUrl(options) : adapter.createLoginUrl(options)));
        return;
      }
      const account = await privateApi<User>(adapter, 'session');
      await privateApi<void>(adapter, 'gallery-session', {});
      if (!active) return;
      if (portal === 'login') {
        const returnPath = requestedPath ?? sessionStorage.getItem(returnPathKey);
        sessionStorage.removeItem(returnPathKey);
        window.location.replace(returnPath && allowedReturnPath.test(returnPath) ? returnPath : gallery);
        return;
      }
      setUser(account);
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
    if (!identity || !canUsePortal) return;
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
  }, [identity, canUsePortal, admin, refresh, text.error]);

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

  return <div className="mx-auto flex min-h-dvh max-w-[1200px] flex-col px-3.5 sm:px-6">
    <header className="top-3 z-10 mt-2 sm:sticky flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-[30px] bg-surface/85 py-1.5 pr-2 pl-4 shadow-[0_0_0_1px_var(--color-line),0_12px_32px_#1e1e1e12] backdrop-blur-lg sm:mt-3 sm:pl-5">
      <a href={home} className="mr-auto flex items-center rounded-lg"><Logo /></a>
      <div className="flex items-center gap-2 max-sm:contents">
        <ThemeSwitch locale={locale} />
        <nav aria-label={text.language} className="flex gap-0.5 rounded-full bg-hover p-[3px]">
          <a className={languageLink} href={`/vi/${portal}`} lang="vi" aria-current={locale === 'vi' ? 'page' : undefined}><img src="/flags/vi.svg" alt="" className={flag} /><span className="max-sm:sr-only">VI</span></a>
          <a className={languageLink} href={`/en/${portal}`} lang="en" aria-current={locale === 'en' ? 'page' : undefined}><img src="/flags/en.svg" alt="" className={flag} /><span className="max-sm:sr-only">EN</span></a>
        </nav>
        {(signedIn || awaitingAccess) && <Button variant="outline" className="min-h-10 max-sm:flex-1" onClick={() => void signOut()}>{text.logout}</Button>}
      </div>
    </header>
    {!signedIn && !awaitingAccess && !alert ? <main className="grid flex-1 place-items-center text-muted"><p role="status">{text.loading}</p></main>
    : <main className="flex-1 space-y-5 py-7 sm:py-10">
      <div className="relative isolate flex min-h-44 sm:min-h-56 flex-wrap items-end justify-between gap-4 overflow-hidden rounded-[32px] bg-linear-135 from-[#ff8e61] to-[#ff5c77] p-6 text-[#1e1e1e] sm:p-10">
        <div aria-hidden="true" className="absolute top-7 right-8 -z-10 flex rotate-[-7deg] gap-2.5 max-sm:hidden">
          {shapes.map((shape, index) => <span key={index} className="grid size-14 place-items-center rounded-2xl bg-white shadow-[0_10px_22px_#7c1f2f33]">
            <svg viewBox={shape.box} className="size-7">{shape.path}</svg>
          </span>)}
        </div>
        <h1 className="text-4xl leading-tight font-semibold sm:text-5xl">{title}</h1>
        {signedIn && <span className="max-w-full truncate rounded-full bg-[#1e1e1e] px-4 py-2 text-sm font-semibold text-white">{user?.username}</span>}
      </div>
      {alert && <p role="alert" className="rounded-2xl bg-danger px-5 py-3.5 text-on-danger">{alert}</p>}
      {awaitingAccess && <Card><p className="max-w-prose">{text.awaitingAccess}</p></Card>}
      {!signedIn && !awaitingAccess && <Button className="min-h-12 px-6 text-base" onClick={() => window.location.reload()}>{text.retry}</Button>}
      {signedIn && !canUsePortal && <Card className="flex flex-wrap items-center gap-2.5">
        <p className="w-full">{text.denied}</p>
        <Button asChild><a href={gallery}>{text.gallery}</a></Button>
        <Button asChild variant="outline"><a href={`/${locale}/user`}>{text.user}</a></Button>
        {user?.admin && <Button asChild variant="outline"><a href={`/${locale}/admin`}>{text.admin}</a></Button>}
      </Card>}
      {canUsePortal && <>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><a href={gallery}>{text.gallery}</a></Button>
          {admin && <Button asChild variant="outline"><a href={`/${locale}/user`}>{text.user}</a></Button>}
          {user?.admin && !admin && <Button asChild variant="outline"><a href={`/${locale}/admin`}>{text.access}</a></Button>}
        </div>
        {admin && <Card>
          <h2 className="mb-6 text-2xl font-semibold">{text.publish}</h2>
          <form onSubmit={publish} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className={field}>{text.title}<Input name="title" maxLength={160} required /></label>
              <label className={field}>{text.description}<Input name="description" maxLength={800} /></label>
              <label className={field}>{text.audience}
                <span className="rounded-2xl border border-transparent bg-field pr-3 hover:border-line-strong"><select className="min-h-[46px] w-full rounded-2xl bg-transparent pl-4 text-base font-normal" value={selection} onChange={(event) => setSelection(event.target.value)}>
                  <option value="admins">{text.admins}</option>
                  <option value="members">{text.members}</option>
                  {members.length > 0 && <optgroup label={text.assigned}>
                    {members.map((member) => <option key={member.id} value={member.id}>{member.username}</option>)}
                  </optgroup>}
                </select></span>
                <span className="text-sm font-normal text-muted">{text.assignedHint}</span>
              </label>
              <label className={`${field} content-start`}>{text.chooseFile}<Input type="file" accept=".html,.htm,text/html"
                className="py-1.5 pl-2 text-sm leading-9 file:mr-3 file:h-9 file:rounded-xl file:bg-surface file:px-4 file:font-semibold file:text-ink" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void file.text().then(setHtml).catch(() => setAlert(text.error));
                }} /></label>
            </div>
            <HtmlEditor label={text.html} value={html} edit={setHtml} />
            <Button type="submit" className="min-h-12 px-6 text-base" disabled={busy}>{busy ? text.publishing : text.publish}</Button>
          </form>
        </Card>}
        <Card aria-label={text.overview}>
          <h2 className="text-2xl font-semibold">{text.overview}</h2>
          {!artifacts.length && <p className="mt-5 rounded-3xl bg-field px-6 py-12 text-center text-muted">{text.empty}</p>}
          {artifacts.length > 0 && <ul className="mt-5 space-y-2.5">{artifacts.map((artifact) => {
            const [label, tone] = statuses[artifact.status];
            return <li key={artifact.id} className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-field p-5">
              <div className="min-w-0 flex-1 basis-64 break-words">
                <h3 className="text-lg font-semibold">{artifact.title}</h3>
                {artifact.description && <p className="mt-0.5 text-muted">{artifact.description}</p>}
                <p className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{label}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={artifact.status !== 'READY'} onClick={() => void content(artifact)}>{text.preview}</Button>
                <Button variant="outline" disabled={artifact.status !== 'READY'} onClick={() => void content(artifact, true)}>{text.download}</Button>
              </div>
            </li>;
          })}</ul>}
        </Card>
        {preview && <PreviewDialog title={preview.title} html={preview.html} close={text.close} onClose={() => setPreview(undefined)} />}
      </>}
    </main>}
  </div>;
}

function PreviewDialog({ title, html, close, onClose }: { title: string; html: string; close: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} onClose={onClose} aria-labelledby="preview-title"
    className="m-auto w-[min(1040px,calc(100%-28px))] rounded-[32px] bg-surface p-4 text-ink shadow-2xl backdrop:bg-[#1e1e1e80] backdrop:backdrop-blur-sm sm:p-6">
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 id="preview-title" className="min-w-0 pl-1 text-xl font-semibold break-words">{title}</h2>
      <Button variant="outline" className="shrink-0" onClick={() => dialog.current?.close()}>{close}</Button>
    </div>
    <iframe className="h-[70vh] w-full rounded-3xl bg-white" title={title} sandbox="" referrerPolicy="no-referrer"
      srcDoc={`<!doctype html><meta http-equiv="Content-Security-Policy" content="${previewPolicy}">${html}`} />
  </dialog>;
}
