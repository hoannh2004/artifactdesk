export type Member = { id: string; username: string };
export type User = Member & { admin: boolean };
export type Group = { id: string; name: string; ownerId: string; canManage: boolean; members: Member[] };
export type Audience = { shared: boolean; viewerId: string | null; groupId: string | null };
export type Draft = Audience & { title: string; description: string; html: string; version?: string };
export type Artifact = Audience & {
  id: string;
  /** Changes with every edit. */
  version: string;
  title: string;
  description: string;
  owner: string | null;
  mine: boolean;
  canManage: boolean;
  status: 'PENDING' | 'READY' | 'FAILED';
  createdAt: string;
};
