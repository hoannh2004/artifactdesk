import {
  BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, NotFoundException,
  Param, ParseUUIDPipe, Post, Req, UseGuards
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AccessGuard, type Identity, type SecuredRequest } from './access.js';
import { Database } from './database.js';
import { ArtifactEvents } from './events.js';
import { open, seal } from './storage.js';

const nameContext = (id: string) => `group/${id}`;
const withMembers = {
  members: { select: { member: { select: { id: true, username: true } } }, orderBy: { member: { username: 'asc' } } }
} as const;
type GroupRecord = {
  id: string; name: Uint8Array; ownerId: string; members: { member: { id: string; username: string } }[];
};

function shortText(value: unknown, limit: number): string {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new BadRequestException();
  return value.trim();
}

@Injectable()
export class GroupService {
  constructor(private readonly db: Database, private readonly events: ArtifactEvents) {}

  private present({ id, name, ownerId, members }: GroupRecord, identity: Identity) {
    return {
      id,
      name: open(name, nameContext(id)),
      ownerId,
      canManage: identity.admin || ownerId === identity.id,
      members: members.map(({ member }) => member)
    };
  }

  private async find(id: string, identity: Identity) {
    const group = await this.db.group.findFirst({
      where: { id, ...(identity.admin ? {} : { members: { some: { memberId: identity.id } } }) }, include: withMembers
    });
    if (!group) throw new NotFoundException();
    return group;
  }

  private async findManaged(id: string, identity: Identity) {
    const group = await this.find(id, identity);
    if (!identity.admin && group.ownerId !== identity.id) throw new ForbiddenException();
    return group;
  }

  async list(identity: Identity) {
    const groups = await this.db.group.findMany({
      where: identity.admin ? {} : { members: { some: { memberId: identity.id } } },
      include: withMembers,
      orderBy: { createdAt: 'asc' }
    });
    return groups.map((group) => this.present(group, identity));
  }

  async create(name: string, identity: Identity) {
    await this.db.remember(identity);
    const id = randomUUID();
    const group = await this.db.group.create({
      data: {
        id, ownerId: identity.id, name: Uint8Array.from(seal(name, nameContext(id))), members: { create: { memberId: identity.id } }
      },
      include: withMembers
    });
    this.events.changed([identity.id]);
    return this.present(group, identity);
  }

  /** Artifacts in the group stay with the people who made them. */
  async remove(id: string, identity: Identity) {
    const { members } = await this.findManaged(id, identity);
    await this.db.group.delete({ where: { id } });
    this.events.changed(members.map(({ member }) => member.id));
  }

  async addMember(id: string, username: string, identity: Identity) {
    await this.findManaged(id, identity);
    const member = await this.db.member.findUnique({ where: { username } });
    if (!member) throw new NotFoundException('Unknown member');
    await this.db.groupMember.upsert({
      where: { groupId_memberId: { groupId: id, memberId: member.id } }, update: {}, create: { groupId: id, memberId: member.id }
    });
    const group = await this.find(id, identity);
    this.events.changed(group.members.map((entry) => entry.member.id));
    return this.present(group, identity);
  }

  async removeMember(id: string, memberId: string, identity: Identity) {
    const group = await (memberId === identity.id ? this.find(id, identity) : this.findManaged(id, identity));
    if (memberId === group.ownerId) throw new BadRequestException('The owner cannot leave the group');
    await this.db.groupMember.deleteMany({ where: { groupId: id, memberId } });
    this.events.changed(group.members.map(({ member }) => member.id));
  }
}

@Controller('api/v1/groups')
@UseGuards(AccessGuard)
export class GroupController {
  constructor(private readonly groups: GroupService) {}

  @Get()
  list(@Req() { identity }: SecuredRequest) {
    return this.groups.list(identity);
  }

  @Post()
  create(@Req() { identity }: SecuredRequest, @Body() body: { name?: unknown } | undefined) {
    return this.groups.create(shortText(body?.name, 80), identity);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @Req() { identity }: SecuredRequest) {
    return this.groups.remove(id, identity);
  }

  @Post(':id/members')
  addMember(@Param('id', new ParseUUIDPipe()) id: string, @Req() { identity }: SecuredRequest,
    @Body() body: { username?: unknown } | undefined) {
    return this.groups.addMember(id, shortText(body?.username, 255).toLowerCase(), identity);
  }

  @Delete(':id/members/:memberId')
  @HttpCode(204)
  removeMember(@Param('id', new ParseUUIDPipe()) id: string, @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Req() { identity }: SecuredRequest) {
    return this.groups.removeMember(id, memberId, identity);
  }
}
