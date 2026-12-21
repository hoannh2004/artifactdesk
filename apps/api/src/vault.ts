import {
  BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable,
  NotFoundException, OnModuleDestroy, OnModuleInit, Param, ParseUUIDPipe, Post, Put, Req, Res, UnauthorizedException, UseGuards, type PipeTransform
} from '@nestjs/common';
import type { Artifact, Prisma } from './generated/prisma/client.js';
import { Redis } from 'ioredis';
import { Queue, Worker } from 'bullmq';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { AccessGuard, requireAdmin, type Identity, type SecuredRequest } from './access.js';
import { Database } from './database.js';
import { ArtifactEvents } from './events.js';
import { settings } from './config.js';
import { seal, open, storeArtifact, readArtifact, removeArtifact } from './storage.js';

type Details = { title: string; description: string };
type Audience = { shared: boolean; viewerId: string | null; groupId: string | null };
type Upload = Details & Audience & { html: string; /** The version an edit started from. */ version: string | null };
type OwnedArtifact = Artifact & { owner: { username: string } | null; group: { ownerId: string } | null };
type VerifyJob = { id: string; contentId: string };
const queueName = 'verify-artifact';
const secureCookie = settings.origin.startsWith('https:');
const galleryCookie = secureCookie ? '__Host-gallery-session' : 'gallery-session';
const galleryCookieOptions = { httpOnly: true, secure: secureCookie, sameSite: 'lax', path: '/' } as const;
const gallerySessionKey = (token: string) => 'gallery:browser-session:' + createHash('sha256').update(token).digest('hex');

function browserSession(request: Request) {
  const cookie = request.headers.cookie?.split(';').map((value) => value.trim())
    .find((value) => value.startsWith(galleryCookie + '='));
  const token = cookie?.slice(galleryCookie.length + 1);
  return token && /^[a-zA-Z0-9_-]{43}$/.test(token) ? token : undefined;
}
const metadataContext = (id: string) => `metadata/${id}`;
const withOwner = { owner: { select: { username: true } }, group: { select: { ownerId: true } } } as const;
const canManage = ({ ownerId, group }: OwnedArtifact, identity: Identity) =>
  identity.admin || ownerId === identity.id || group?.ownerId === identity.id;

const publicArtifact = (record: OwnedArtifact, identity: Identity) => ({
  id: record.id,
  version: record.contentId,
  ...JSON.parse(open(record.metadata, metadataContext(record.id))) as Details,
  shared: record.shared,
  viewerId: record.viewerId,
  groupId: record.groupId,
  owner: record.owner?.username ?? null,
  mine: record.ownerId === identity.id,
  canManage: canManage(record, identity),
  status: record.status,
  createdAt: record.createdAt
});
const sealDetails = (id: string, { title, description }: Details) =>
  Uint8Array.from(seal(JSON.stringify({ title, description }), metadataContext(id)));

/** What a member may see: their own work, plus finished work shared with them, their groups or everyone. */
const visibleTo = (identity: Identity): Prisma.ArtifactWhereInput => identity.admin ? {} : {
  OR: [
    { ownerId: identity.id },
    {
      status: 'READY',
      OR: [{ shared: true }, { viewerId: identity.id }, { group: { members: { some: { memberId: identity.id } } } }]
    }
  ]
};

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const optionalId = (value: unknown) => value === null || (typeof value === 'string' && uuid.test(value));

class UploadPipe implements PipeTransform<unknown, Upload> {
  transform(value: unknown): Upload {
    if (!value || typeof value !== 'object') throw new BadRequestException();
    const { title, description, html, shared, viewerId = null, groupId = null, version = null } = value as Partial<Upload>;
    if (typeof title !== 'string' || !title.trim() || title.length > 160 ||
      typeof description !== 'string' || description.length > 800 ||
      typeof html !== 'string' || !html.trim() || Buffer.byteLength(html) > settings.vault.maxArtifactBytes ||
      typeof shared !== 'boolean' || !optionalId(viewerId) || !optionalId(groupId) || !optionalId(version) ||
      [shared, viewerId, groupId].filter(Boolean).length > 1) {
      throw new BadRequestException('Invalid artifact');
    }
    return { title: title.trim(), description: description.trim(), html, shared, viewerId, groupId, version };
  }
}

@Injectable()
export class VaultService implements OnModuleInit, OnModuleDestroy {
  private readonly queueRedis = new Redis({ ...settings.redis, maxRetriesPerRequest: 1 });
  private readonly workerRedis = new Redis({ ...settings.redis, maxRetriesPerRequest: null });
  private readonly queue = new Queue<VerifyJob>(queueName, {
    connection: this.queueRedis
  });
  private worker?: Worker<VerifyJob>;
  private sweep?: NodeJS.Timeout;

  constructor(private readonly db: Database, private readonly events: ArtifactEvents) {}

  async onModuleInit() {
    this.queue.on('error', () => console.error('Queue connection unavailable'));
    await this.queue.waitUntilReady();
    this.worker = new Worker<VerifyJob>(queueName, async ({ data }) => {
      // An edit replaces the content and queues its own check, so a check only ever settles the content it was queued for.
      const record = await this.db.artifact.findFirst({ where: { ...data, status: 'PENDING' } });
      if (!record) return;
      await readArtifact(record.contentId);
      const { count } = await this.db.artifact.updateMany({ where: { ...data, status: 'PENDING' }, data: { status: 'READY' } });
      if (count) await this.announce(record);
    }, { connection: this.workerRedis, concurrency: 2 });
    this.worker.on('error', () => console.error('Artifact verification worker unavailable'));
    this.worker.on('failed', (job) => {
      if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
        this.fail(job.data).catch(() => console.error('Could not record failed artifact verification'));
      }
    });
    this.sweep = setInterval(() => {
      this.requeuePending().catch(() => console.error('Could not requeue pending artifacts'));
    }, 15000);
  }

  async onModuleDestroy() {
    clearInterval(this.sweep);
    await this.worker?.close();
    await this.queue.close();
    await Promise.all([this.queueRedis.quit(), this.workerRedis.quit()]);
  }

  private async fail({ id, contentId }: VerifyJob) {
    const { count } = await this.db.artifact.updateMany({
      where: { id, contentId, status: 'PENDING' }, data: { status: 'FAILED' }
    });
    if (!count) return;
    const record = await this.db.artifact.findUnique({ where: { id }, select: { ownerId: true } });
    this.events.changed(record?.ownerId ? [record.ownerId] : []);
  }

  /** Reloads the lists of everyone who can see the artifact. */
  private async announce({ shared, viewerId, ownerId, groupId }: Pick<Artifact, 'shared' | 'viewerId' | 'ownerId' | 'groupId'>) {
    const members = groupId ? await this.db.groupMember.findMany({ where: { groupId } }) : [];
    this.events.changed([viewerId, ownerId, ...members.map(({ memberId }) => memberId)].filter((id) => id !== null), shared);
  }

  private async enqueue({ id, contentId }: VerifyJob) {
    await this.queue.add('verify', { id, contentId }, {
      jobId: contentId, attempts: 3, backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: { age: 3600 }, removeOnFail: { age: 86400 }
    });
  }

  private async requeuePending() {
    const pending = await this.db.artifact.findMany({ where: { status: 'PENDING' }, select: { id: true, contentId: true } });
    for (const record of pending) await this.enqueue(record);
  }

  async session(identity: Identity) {
    await this.db.remember(identity);
    return { id: identity.id, username: identity.username, admin: identity.admin };
  }

  async openBrowserSession(identity: Identity) {
    const maxAge = identity.expiresAt - Date.now();
    if (maxAge <= 0) throw new UnauthorizedException();
    const token = randomBytes(32).toString('base64url');
    await this.queueRedis.set(gallerySessionKey(token), identity.id, 'PX', maxAge);
    return { token, maxAge };
  }

  async verifyBrowserSession(token: string | undefined) {
    if (!token || !(await this.queueRedis.exists(gallerySessionKey(token)))) throw new UnauthorizedException();
  }

  async closeBrowserSession(token: string | undefined) {
    if (token) await this.queueRedis.del(gallerySessionKey(token));
  }

  async members() {
    return this.db.member.findMany({ orderBy: { username: 'asc' }, select: { id: true, username: true } });
  }

  async list(identity: Identity) {
    const records = await this.db.artifact.findMany({
      where: visibleTo(identity), include: withOwner, orderBy: { createdAt: 'desc' }
    });
    return records.map((record) => publicArtifact(record, identity));
  }

  /** Members keep work to themselves or put it in one of their groups. Only administrators choose other audiences. */
  private async checkAudience({ shared, viewerId, groupId }: Audience, identity: Identity) {
    if (!identity.admin && (shared || viewerId)) throw new ForbiddenException();
    if (viewerId && !(await this.db.member.findUnique({ where: { id: viewerId } }))) {
      throw new BadRequestException('Unknown member');
    }
    if (groupId && !(await this.db.group.findFirst({
      where: { id: groupId, ...(identity.admin ? {} : { members: { some: { memberId: identity.id } } }) }
    }))) {
      throw new ForbiddenException('Not in this group');
    }
  }

  /** Stores the content, then saves the record that points to it. */
  private async save<T>(html: string, write: (contentId: string) => Promise<T>) {
    const contentId = randomUUID();
    await storeArtifact(contentId, html);
    try {
      return await write(contentId);
    } catch (error) {
      // The write may have been committed even though its answer was lost, so only remove content that nothing uses.
      await this.db.artifact.count({ where: { contentId } })
        .then((uses) => uses ? undefined : this.discard(contentId))
        .catch(() => console.error('Could not check an unlisted encrypted object'));
      throw error;
    }
  }

  private async discard(contentId: string) {
    await removeArtifact(contentId).catch(() => console.error('Could not remove an unlisted encrypted object'));
  }

  private async findManaged(id: string, identity: Identity) {
    const record = await this.db.artifact.findFirst({ where: { id, ...visibleTo(identity) }, include: withOwner });
    if (!record) throw new NotFoundException();
    if (!canManage(record, identity)) throw new ForbiddenException();
    return record;
  }

  async publish({ html, title, description, version: _, ...audience }: Upload, identity: Identity) {
    await this.checkAudience(audience, identity);
    await this.db.remember(identity);
    if (!identity.admin && await this.db.artifact.count({ where: { ownerId: identity.id } }) >= settings.vault.maxArtifactsPerMember) {
      throw new ConflictException('Artifact limit reached');
    }
    const id = randomUUID();
    const record = await this.save(html, (contentId) => this.db.artifact.create({
      data: { id, contentId, ownerId: identity.id, metadata: sealDetails(id, { title, description }), ...audience },
      include: withOwner
    }));
    await this.enqueue(record).catch(() => console.error('Artifact is pending queue recovery'));
    return publicArtifact(record, identity);
  }

  async update(id: string, { html, title, description, version, ...audience }: Upload, identity: Identity) {
    const before = await this.findManaged(id, identity);
    if (!version) throw new BadRequestException('Missing version');
    if (before.contentId !== version) throw new ConflictException('The artifact changed meanwhile');

    const { shared, viewerId, groupId } = audience;
    const sameAudience = before.shared === shared && before.viewerId === viewerId && before.groupId === groupId;
    // A group owner can take someone else's artifact out of the group, but not show it to other people.
    if (!sameAudience && !identity.admin && before.ownerId !== identity.id && (shared || viewerId || groupId)) {
      throw new ForbiddenException();
    }
    // An audience set by an administrator can stay, but someone who left the group can no longer change what it sees.
    if (!sameAudience || groupId) await this.checkAudience(audience, identity);

    const record = await this.save(html, async (contentId) => {
      // The current content stays in place until the new one has been read back and decrypted.
      await readArtifact(contentId);
      return this.db.$transaction(async (db) => {
        const { count } = await db.artifact.updateMany({
          where: { id, contentId: version },
          data: { contentId, status: 'READY', metadata: sealDetails(id, { title, description }), ...audience }
        });
        if (!count) throw new ConflictException('The artifact changed meanwhile');
        return db.artifact.findUniqueOrThrow({ where: { id }, include: withOwner });
      });
    });
    await this.discard(version);
    await Promise.all([this.announce(before), this.announce(record)]);
    return publicArtifact(record, identity);
  }

  async remove(id: string, identity: Identity) {
    const record = await this.findManaged(id, identity);
    const { count } = await this.db.artifact.deleteMany({ where: { id, contentId: record.contentId } });
    if (!count) throw new ConflictException('The artifact changed meanwhile');
    await this.discard(record.contentId);
    await this.announce(record);
  }

  async html(id: string, identity: Identity) {
    const record = await this.db.artifact.findFirst({ where: { id, status: 'READY', AND: visibleTo(identity) } });
    if (!record) throw new NotFoundException();
    return { html: await readArtifact(record.contentId) };
  }
}

@Controller('api/v1/gallery-session')
export class GallerySessionController {
  constructor(private readonly vault: VaultService) {}

  @Post()
  @HttpCode(204)
  @UseGuards(AccessGuard)
  async open(@Req() request: SecuredRequest, @Res({ passthrough: true }) response: Response) {
    if (request.headers.origin !== settings.origin) throw new ForbiddenException();
    const { token, maxAge } = await this.vault.openBrowserSession(request.identity);
    response.cookie(galleryCookie, token, { ...galleryCookieOptions, maxAge });
  }

  @Get()
  @HttpCode(204)
  async verify(@Req() request: Request) {
    await this.vault.verifyBrowserSession(browserSession(request));
  }

  @Delete()
  @HttpCode(204)
  async close(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    if (request.headers.origin !== settings.origin) throw new ForbiddenException();
    await this.vault.closeBrowserSession(browserSession(request));
    response.clearCookie(galleryCookie, galleryCookieOptions);
  }
}

@Controller('api/v1')
@UseGuards(AccessGuard)
export class VaultController {
  constructor(private readonly vault: VaultService) {}

  @Get('session')
  session(@Req() request: SecuredRequest) {
    return this.vault.session(request.identity);
  }

  @Get('members')
  members(@Req() request: SecuredRequest) {
    requireAdmin(request.identity);
    return this.vault.members();
  }

  @Get('artifacts')
  list(@Req() request: SecuredRequest) {
    return this.vault.list(request.identity);
  }

  @Post('artifacts')
  publish(@Req() request: SecuredRequest, @Body(new UploadPipe()) upload: Upload) {
    return this.vault.publish(upload, request.identity);
  }

  @Put('artifacts/:id')
  update(@Param('id', new ParseUUIDPipe()) id: string, @Req() request: SecuredRequest, @Body(new UploadPipe()) upload: Upload) {
    return this.vault.update(id, upload, request.identity);
  }

  @Delete('artifacts/:id')
  @HttpCode(204)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @Req() request: SecuredRequest) {
    return this.vault.remove(id, request.identity);
  }

  @Get('artifacts/:id/content')
  html(@Param('id', new ParseUUIDPipe()) id: string, @Req() request: SecuredRequest) {
    return this.vault.html(id, request.identity);
  }
}
