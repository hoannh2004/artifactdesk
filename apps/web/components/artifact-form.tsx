'use client';

import dynamic from 'next/dynamic';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { PrivateText } from '@/lib/private-text';
import type { Artifact, Audience, Draft, Group, Member } from '@/lib/vault';

const HtmlEditor = dynamic(() => import('./html-editor').then((module) => module.HtmlEditor), { ssr: false });
const field = 'grid content-start gap-2 text-sm font-semibold';
const initialHtml = '<!doctype html>\n<html>\n<body>\n  <h1>Artifact</h1>\n</body>\n</html>';

function selectionFor(artifact: Artifact, admin: boolean) {
  if (artifact.groupId) return `group:${artifact.groupId}`;
  if (!artifact.shared && !artifact.viewerId) return 'private';
  if (!admin) return 'keep';
  return artifact.shared ? 'everyone' : `member:${artifact.viewerId}`;
}

export function ArtifactForm({ text, artifact, source, groupId, groups, members, admin, busy, onChange, onSave, onPreview, onCancel, onError }: {
  text: PrivateText;
  /** The artifact being edited. Leave it out to create one. */
  artifact?: Artifact;
  source?: string;
  groupId?: string;
  groups: Group[];
  members: Member[];
  admin: boolean;
  busy: boolean;
  /** Called when there is something to lose by closing the form. */
  onChange: () => void;
  onSave: (draft: Draft) => void;
  onPreview: (title: string, html: string) => void;
  onCancel: () => void;
  onError: () => void;
}) {
  const [title, setTitle] = useState(artifact?.title ?? '');
  const [html, setHtml] = useState(source ?? initialHtml);
  const [selection, setSelection] = useState(artifact ? selectionFor(artifact, admin) : groupId ? `group:${groupId}` : 'private');

  // A group can be deleted, or the account removed from it, while the form is open.
  const lostGroup = selection.startsWith('group:') && !groups.some(({ id }) => selection === `group:${id}`);
  // A group owner can edit someone else's artifact, but only its creator decides who else sees it.
  const ownsAudience = !artifact || artifact.mine || admin;
  const groupChoices = ownsAudience ? groups : groups.filter(({ id }) => id === artifact.groupId);

  function audience(): Audience {
    if (selection === 'keep' && artifact) {
      return { shared: artifact.shared, viewerId: artifact.viewerId, groupId: artifact.groupId };
    }
    const [kind, id] = selection.split(':');
    return { shared: kind === 'everyone', viewerId: kind === 'member' ? id : null, groupId: kind === 'group' ? id : null };
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const description = String(new FormData(event.currentTarget).get('description'));
    onSave({ title, description, html, version: artifact?.version, ...audience() });
  }

  function changeHtml(value: string) {
    setHtml(value);
    if (value !== (source ?? initialHtml)) onChange();
  }

  async function openFile(file: File) {
    try {
      changeHtml(await file.text());
      setTitle((current) => current || file.name.replace(/\.html?$/i, '').slice(0, 160));
    } catch {
      onError();
    }
  }

  return <Card aria-labelledby="artifact-form-title">
    <h2 id="artifact-form-title" className="mb-6 text-2xl font-semibold">{artifact ? text.editArtifact : text.create}</h2>
    <form onSubmit={submit} onInput={onChange} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={field}>{text.title}
          <Input name="title" maxLength={160} required autoFocus value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className={field}>{text.description}<Input name="description" maxLength={800} defaultValue={artifact?.description} /></label>
        <label className={field}>{text.audience}
          <span className="rounded-2xl border border-transparent bg-field pr-3 hover:border-line-strong">
            <select className="min-h-[46px] w-full rounded-2xl bg-transparent pl-4 text-base font-normal" required
              value={lostGroup ? '' : selection} onChange={(event) => setSelection(event.target.value)}>
              {lostGroup && <option value="" disabled>{text.chooseAudience}</option>}
              {artifact && selectionFor(artifact, admin) === 'keep' && <option value="keep">{text.keepAudience}</option>}
              <option value="private">{ownsAudience ? text.privateAudience : text.removeFromGroup}</option>
              {groupChoices.length > 0 && <optgroup label={text.groups}>
                {groupChoices.map((group) => <option key={group.id} value={`group:${group.id}`}>{group.name}</option>)}
              </optgroup>}
              {admin && <option value="everyone">{text.members}</option>}
              {admin && members.length > 0 && <optgroup label={text.assigned}>
                {members.map((member) => <option key={member.id} value={`member:${member.id}`}>{member.username}</option>)}
              </optgroup>}
            </select>
          </span>
          <span className="text-sm font-normal text-muted">{text.audienceHint}</span>
        </label>
        <label className={field}>{text.chooseFile}
          <Input type="file" accept=".html,.htm,text/html"
            className="py-1.5 pl-2 text-sm leading-9 file:mr-3 file:h-9 file:rounded-xl file:bg-surface file:px-4 file:font-semibold file:text-ink"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void openFile(file);
            }} />
        </label>
      </div>
      <HtmlEditor label={text.html} value={html} edit={changeHtml} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="min-h-12 px-6 text-base" disabled={busy}>{busy ? text.saving : text.save}</Button>
        <Button type="button" variant="outline" className="min-h-12" onClick={() => onPreview(title || text.preview, html)}>{text.preview}</Button>
        <Button type="button" variant="ghost" className="min-h-12" onClick={onCancel}>{text.cancel}</Button>
      </div>
    </form>
  </Card>;
}
