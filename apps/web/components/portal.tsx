'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type Keycloak from 'keycloak-js';
import { io } from 'socket.io-client';
import { ArtifactForm } from '@/components/artifact-form';
import { ConfirmButton } from '@/components/confirm-button';
import { GroupPanel } from '@/components/group-panel';
import { Logo, shapes } from '@/components/logo';
import { ThemeSwitch } from '@/components/theme-switch';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { connectIdentity, privateApi, PrivateApiError } from '@/lib/identity';
import { privateText } from '@/lib/private-text';
import type { Artifact, Draft, Group, Member, User } from '@/lib/vault';

// Artifacts run their own inline code in an isolated frame with no network access and no access to this page.
const previewPolicy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'";
const returnPathKey = 'gallery.returnPath';
const allowedReturnPath = /^\/(?:en\/)?(?:gallery|(?:a|previews)\/[a-z0-9-]+)\/(?:index\.html)?$/;
const flag = 'h-3.5 w-5 rounded-[3px] object-cover shadow-[0_0_0_1px_#0000001a]';
const languageLink = 'flex h-8 items-center gap-1.5 px-2.5 max-sm:px-1.5 rounded-full text-xs font-semibold text-muted hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-sm';
const filter = 'min-h-10 max-w-60 truncate rounded-full bg-surface px-4 text-sm font-semibold text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas';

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
  const [groups, setGroups] = useState<Group[]>([]);
  const [view, setView] = useState('all');
  const [form, setForm] = useState<{ artifact?: Artifact; source?: string }>();
  const unsaved = useRef(false);
  const [formKey, setFormKey] = useState(0);
  const [namingGroup, setNamingGroup] = useState(false);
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
  // A group can disappear while it is open, for example when its owner deletes it.
  const group = groups.find(({ id }) => id === view);
  const visible = artifacts.filter((artifact) => group ? artifact.groupId === group.id : view !== 'mine' || artifact.mine);
  const title = text[portal === 'login' ? 'private' : portal];

  const refresh = useCallback(async (adapter: Keycloak) => {
    const [nextArtifacts, nextGroups] = await Promise.all([
      privateApi<Artifact[]>(adapter, 'artifacts'), privateApi<Group[]>(adapter, 'groups')
    ]);
    setArtifacts(nextArtifacts);
    setGroups(nextGroups);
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
      if (query.get('create') === '1') setForm({});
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
    if (user?.admin) privateApi<Member[]>(adapter, 'members').then((list) => {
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
  }, [identity, canUsePortal, user?.admin, refresh, text.error]);

  /** Runs one change, reloads the lists and shows a message if it fails. */
  async function change(action: (adapter: Keycloak) => Promise<unknown>, messages: Record<number, string> = {}) {
    if (!identity) return false;
    setBusy(true);
    setAlert('');
    try {
      await action(identity);
      // The change is saved by now, so a failed reload must not invite a second attempt.
      await refresh(identity).catch(() => setAlert(text.refreshError));
      return true;
    } catch (error) {
      setAlert((error instanceof PrivateApiError && messages[error.status]) || text.error);
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** Opens, replaces or closes the form, asking first if that would lose unsaved work. */
  function showForm(next?: { artifact?: Artifact; source?: string }) {
    if (form && unsaved.current && !window.confirm(text.discardQuestion)) return;
    unsaved.current = false;
    setFormKey((key) => key + 1);
    setForm(next);
  }

  async function save(draft: Draft) {
    const id = form?.artifact?.id;
    const saved = await change((adapter) => id
      ? privateApi(adapter, `artifacts/${id}`, draft, 'PUT')
      : privateApi(adapter, 'artifacts', draft), {
        400: text.tooLarge, 403: text.audienceDenied, 409: id ? text.conflict : text.limit, 413: text.tooLarge
      });
    if (!saved) return;
    unsaved.current = false;
    setForm(undefined);
  }

  async function edit(artifact: Artifact) {
    if (!identity) return;
    try {
      // Content that failed its check cannot be read, so the form starts empty and saving replaces it.
      const source = artifact.status === 'FAILED' ? undefined
        : (await privateApi<{ html: string }>(identity, `artifacts/${artifact.id}/content`)).html;
      showForm({ artifact, source });
      window.scrollTo({ top: 0 });
    } catch {
      setAlert(text.error);
    }
  }

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name');
    const created = await change(async (adapter) => {
      const { id } = await privateApi<Group>(adapter, 'groups', { name });
      setView(id);
    });
    if (created) setNamingGroup(false);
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
          <Button onClick={() => showForm({})}><span aria-hidden="true">+</span> {text.create}</Button>
          <Button variant="outline" onClick={() => setNamingGroup(true)}><span aria-hidden="true">+</span> {text.createGroup}</Button>
          <Button asChild variant="outline"><a href={gallery}>{text.gallery}</a></Button>
          {admin && <Button asChild variant="outline"><a href={`/${locale}/user`}>{text.user}</a></Button>}
          {user?.admin && !admin && <Button asChild variant="outline"><a href={`/${locale}/admin`}>{text.access}</a></Button>}
        </div>
        {namingGroup && <Card>
          <form onSubmit={createGroup} className="grid max-w-xl gap-2">
            <label htmlFor="group-name" className="text-sm font-semibold">{text.groupName}</label>
            <Input id="group-name" name="name" required maxLength={80} autoFocus aria-describedby="group-hint" />
            <p id="group-hint" className="text-sm text-muted">{text.groupHint}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>{text.createGroup}</Button>
              <Button type="button" variant="ghost" onClick={() => setNamingGroup(false)}>{text.cancel}</Button>
            </div>
          </form>
        </Card>}
        {form && <ArtifactForm key={formKey} text={text} artifact={form.artifact} source={form.source} groupId={group?.id}
          groups={groups} members={members} admin={Boolean(user?.admin)} busy={busy}
          onChange={() => { unsaved.current = true; }} onSave={(draft) => void save(draft)}
          onPreview={(name, html) => setPreview({ title: name, html })} onCancel={() => showForm()} onError={() => setAlert(text.error)} />}
        <div role="group" aria-label={text.filter} className="flex flex-wrap gap-2">
          <button type="button" className={filter} aria-pressed={!group && view !== 'mine'} onClick={() => setView('all')}>{text.all}</button>
          <button type="button" className={filter} aria-pressed={view === 'mine'} onClick={() => setView('mine')}>{text.mine}</button>
          {groups.map(({ id, name }) => <button key={id} type="button" className={filter} aria-pressed={view === id} onClick={() => setView(id)}>{name}</button>)}
        </div>
        {group && user && <GroupPanel key={group.id} text={text} group={group} memberId={user.id} busy={busy}
          onAdd={(username) => change((adapter) => privateApi(adapter, `groups/${group.id}/members`, { username }), { 404: text.unknownMember })}
          onRemove={(memberId) => void change((adapter) => privateApi(adapter, `groups/${group.id}/members/${memberId}`, undefined, 'DELETE'))}
          onDelete={() => void change((adapter) => privateApi(adapter, `groups/${group.id}`, undefined, 'DELETE'))} />}
        <Card aria-label={text.overview}>
          <h2 className="text-2xl font-semibold">{text.overview}</h2>
          {!visible.length && <div className="mt-5 rounded-3xl bg-field px-6 py-12 text-center text-muted">
            <p>{text.empty}</p><p className="mt-1 text-sm">{text.emptyHint}</p>
          </div>}
          {visible.length > 0 && <ul className="mt-5 space-y-2.5">{visible.map((artifact) => {
            const [label, tone] = statuses[artifact.status];
            const place = artifact.shared ? text.members : artifact.viewerId ? text.assigned
              : artifact.groupId ? groups.find(({ id }) => id === artifact.groupId)?.name ?? text.group : text.privateAudience;
            const notReady = artifact.status !== 'READY';
            return <li key={artifact.id} className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-field p-5">
              <div className="min-w-0 flex-1 basis-64 break-words">
                <h3 className="text-lg font-semibold">{artifact.title}</h3>
                {artifact.description && <p className="mt-0.5 text-muted">{artifact.description}</p>}
                {artifact.owner && !artifact.mine && <p className="mt-0.5 text-sm text-muted">{text.by} {artifact.owner}</p>}
                <p className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className={`rounded-full px-3 py-1 ${tone}`}>{label}</span>
                  <span className="max-w-full truncate rounded-full bg-surface px-3 py-1">{place}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={notReady} onClick={() => void content(artifact)}>{text.preview}</Button>
                <Button variant="outline" disabled={notReady} onClick={() => void content(artifact, true)}>{text.download}</Button>
                {artifact.canManage && <>
                  <Button variant="outline" disabled={artifact.status === 'PENDING'} onClick={() => void edit(artifact)}>{text.edit}</Button>
                  <ConfirmButton label={text.remove} question={text.removeQuestion}
                    onConfirm={() => void change((adapter) => privateApi(adapter, `artifacts/${artifact.id}`, undefined, 'DELETE'), { 409: text.conflict })} />
                </>}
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
    <iframe className="h-[70vh] w-full rounded-3xl bg-white" title={title} sandbox="allow-scripts" referrerPolicy="no-referrer"
      srcDoc={`<!doctype html><meta http-equiv="Content-Security-Policy" content="${previewPolicy}">${html}`} />
  </dialog>;
}
