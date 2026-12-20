import {
  BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, NotFoundException,
  OnModuleDestroy, OnModuleInit, Param, ParseUUIDPipe, Post, Req, Res, UnauthorizedException, UseGuards, type PipeTransform
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Artifact } from './generated/prisma/client.js';
import { Redis } from 'ioredis';
import { Queue, Worker } from 'bullmq';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { AccessGuard, requireAdmin, type Identity, type SecuredRequest } from './access.js';
import { ArtifactEvents } from './events.js';
import { settings } from './config.js';
import { seal, open, storeArtifact, readArtifact, removeArtifact } from './storage.js';

type Details = { title: string; description: string };
type Upload = Details & { html: string; shared: boolean; viewerId: string | null };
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
const publicArtifact = (record: Artifact) => ({
  id: record.id,
  ...JSON.parse(open(record.metadata, metadataContext(record.id))) as Details,
  shared: record.shared,
  viewerId: record.viewerId,
  status: record.status,
  createdAt: record.createdAt
});

class UploadPipe implements PipeTransform<unknown, Upload> {
  transform(value: unknown): Upload {
    if (!value || typeof value !== 'object') throw new BadRequestException();
    const { title, description, html, shared, viewerId } = value as Partial<Upload>;
    if (typeof title !== 'string' || !title.trim() || title.length > 160 ||
      typeof description !== 'string' || description.length > 800 ||
      typeof html !== 'string' || !html.trim() || Buffer.byteLength(html) > settings.vault.maxArtifactBytes ||
      typeof shared !== 'boolean' || (viewerId !== null && typeof viewerId !== 'string') ||
      (shared && viewerId !== null)) {
      throw new BadRequestException('Invalid artifact');
    }
    return { title: title.trim(), description: description.trim(), html, shared, viewerId };
  }
}

@Injectable()
export class VaultService implements OnModuleInit, OnModuleDestroy {
  private readonly db = new PrismaClient({ adapter: new PrismaPg({ connectionString: settings.databaseUrl }) });
  private readonly queueRedis = new Redis({ ...settings.redis, maxRetriesPerRequest: 1 });
  private readonly workerRedis = new Redis({ ...settings.redis, maxRetriesPerRequest: null });
  private readonly queue = new Queue<{ id: string }>(queueName, {
    connection: this.queueRedis
  });
  private worker?: Worker<{ id: string }>;
  private sweep?: NodeJS.Timeout;

  constructor(private readonly events: ArtifactEvents) {}

  async onModuleInit() {
    await this.db.$connect();
    this.queue.on('error', () => console.error('Queue connection unavailable'));
    await this.queue.waitUntilReady();
    this.worker = new Worker<{ id: string }>(queueName, async ({ data }) => {
      const record = await this.db.artifact.findUnique({ where: { id: data.id } });
      if (!record || record.status !== 'PENDING') return;
      await readArtifact(data.id);
      await this.db.artifact.update({ where: { id: data.id }, data: { status: 'READY' } });
      this.events.changed(record.shared, record.viewerId);
    }, { connection: this.workerRedis, concurrency: 2 });
    this.worker.on('error', () => console.error('Artifact verification worker unavailable'));
    this.worker.on('failed', (job) => {
      if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
        this.fail(job.data.id).catch(() => console.error('Could not record failed artifact verification'));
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
    await this.db.$disconnect();
  }

  private async fail(id: string) {
    const updated = await this.db.artifact.updateMany({
      where: { id, status: 'PENDING' }, data: { status: 'FAILED' }
    });
    if (updated.count) this.events.changed(false, null, true);
  }

  private async enqueue(id: string) {
    await this.queue.add('verify', { id }, {
      jobId: id, attempts: 3, backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: { age: 3600 }, removeOnFail: { age: 86400 }
    });
  }

  private async requeuePending() {
    const pending = await this.db.artifact.findMany({ where: { status: 'PENDING' }, select: { id: true } });
    for (const { id } of pending) await this.enqueue(id);
  }

  async session(identity: Identity) {
    if (!identity.admin) {
      await this.db.member.upsert({
        where: { id: identity.id },
        update: { username: identity.username },
        create: { id: identity.id, username: identity.username }
      });
    }
    return { username: identity.username, admin: identity.admin };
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
      where: identity.admin ? {} : {
        status: 'READY',
        OR: [{ shared: true }, { viewerId: identity.id }]
      },
      orderBy: { createdAt: 'desc' }
    });
    return records.map(publicArtifact);
  }

  async publish(upload: Upload) {
    const { title, description, html, shared, viewerId } = upload;
    if (viewerId && !(await this.db.member.findUnique({ where: { id: viewerId } }))) {
      throw new BadRequestException('Unknown member');
    }
    const id = randomUUID();
    await storeArtifact(id, html);
    let record: Artifact;
    try {
      record = await this.db.artifact.create({
        data: { id, shared, viewerId, metadata: Uint8Array.from(seal(JSON.stringify({ title, description }), metadataContext(id))) }
      });
    } catch (error) {
      await removeArtifact(id).catch(() => console.error('Could not remove an unlisted encrypted object'));
      throw error;
    }
    await this.enqueue(id).catch(() => console.error('Artifact is pending queue recovery'));
    return publicArtifact(record);
  }

  async html(id: string, identity: Identity) {
    const record = await this.db.artifact.findUnique({ where: { id } });
    if (!record || record.status !== 'READY' ||
      !(identity.admin || record.shared || record.viewerId === identity.id)) {
      throw new NotFoundException();
    }
    return { html: await readArtifact(id) };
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
    requireAdmin(request.identity);
    return this.vault.publish(upload);
  }

  @Get('artifacts/:id/content')
  html(@Param('id', new ParseUUIDPipe()) id: string, @Req() request: SecuredRequest) {
    return this.vault.html(id, request.identity);
  }
}
