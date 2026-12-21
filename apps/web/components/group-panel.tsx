'use client';

import type { FormEvent } from 'react';
import { ConfirmButton } from '@/components/confirm-button';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { PrivateText } from '@/lib/private-text';
import type { Group } from '@/lib/vault';

export function GroupPanel({ text, group, memberId, busy, onAdd, onRemove, onDelete }: {
  text: PrivateText;
  group: Group;
  /** The signed-in account. */
  memberId: string;
  busy: boolean;
  onAdd: (username: string) => Promise<boolean>;
  onRemove: (memberId: string) => void;
  onDelete: () => void;
}) {
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await onAdd(String(new FormData(form).get('username')))) form.reset();
  }

  const canLeave = group.ownerId !== memberId && group.members.some(({ id }) => id === memberId);
  return <Card aria-labelledby="group-title">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="group-title" className="min-w-0 text-2xl font-semibold break-words">{group.name}</h2>
      <div className="flex flex-wrap gap-2">
        {canLeave && <ConfirmButton label={text.leaveGroup} question={text.leaveQuestion} onConfirm={() => onRemove(memberId)} />}
        {group.canManage && <ConfirmButton label={text.deleteGroup} question={text.deleteGroupQuestion} onConfirm={onDelete} />}
      </div>
    </div>
    <h3 className="mt-5 text-sm font-semibold text-muted">{text.groupMembers}</h3>
    <ul className="mt-2.5 flex flex-wrap gap-2">{group.members.map((member) =>
      <li key={member.id} className="flex min-h-10 max-w-full items-center gap-2 rounded-full bg-field px-4 text-sm font-semibold">
        <span className="truncate">{member.username}</span>
        {member.id === group.ownerId && <span className="font-normal text-muted">{text.groupOwner}</span>}
        {group.canManage && member.id !== group.ownerId && member.id !== memberId &&
          <button type="button" className="-mr-2.5 grid size-8 shrink-0 place-items-center rounded-full text-lg leading-none text-muted hover:bg-hover hover:text-ink"
            aria-label={`${text.removeMember} ${member.username}`} disabled={busy} onClick={() => onRemove(member.id)}>×</button>}
      </li>)}</ul>
    {group.canManage && <form onSubmit={add} className="mt-5 grid max-w-xl gap-2">
      <label htmlFor="group-username" className="text-sm font-semibold">{text.addMember}</label>
      <div className="flex gap-2">
        <Input id="group-username" name="username" required maxLength={255} autoComplete="off" autoCapitalize="none" spellCheck={false}
          placeholder={text.username} aria-describedby="group-username-hint" />
        <Button type="submit" className="min-h-12" disabled={busy}>{text.add}</Button>
      </div>
      <p id="group-username-hint" className="text-sm text-muted">{text.addMemberHint}</p>
    </form>}
  </Card>;
}
