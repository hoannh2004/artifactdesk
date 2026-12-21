import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Identity } from './access.js';
import { settings } from './config.js';
import { PrismaClient } from './generated/prisma/client.js';

@Injectable()
export class Database extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: settings.databaseUrl }) });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /** Records the signed-in account so it can own artifacts and join groups. */
  async remember({ id, username }: Identity) {
    await this.$transaction([
      // A recreated account keeps its name but gets a new id, so the old record gives the name up.
      this.member.updateMany({ where: { username, id: { not: id } }, data: { username: `${username} (${Date.now().toString(36)})` } }),
      this.member.upsert({ where: { id }, update: { username }, create: { id, username } })
    ]);
  }
}
