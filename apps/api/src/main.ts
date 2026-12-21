import 'reflect-metadata';
import { Controller, Get, Header, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Request, Response, NextFunction } from "express";
import { collectDefaultMetrics, Histogram, register } from 'prom-client';
import { AccessGuard } from './access.js';
import { Database } from './database.js';
import { ArtifactEvents } from './events.js';
import { GroupController, GroupService } from './groups.js';
import { GallerySessionController, VaultController, VaultService } from './vault.js';
import { settings } from './config.js';

collectDefaultMetrics({ prefix: 'gallery_api_' });
const requestDuration = new Histogram({
  name: 'gallery_api_request_duration_seconds',
  help: 'Duration of vault API requests in seconds',
  labelNames: ['status_group'] as const
});

@Controller()
class InfrastructureController {
  @Get('health')
  health() {
    return { status: 'ok' };
  }

  @Get('metrics')
  @Header('Content-Type', register.contentType)
  metrics() {
    return register.metrics();
  }
}

@Module({
  controllers: [VaultController, GroupController, GallerySessionController, InfrastructureController],
  providers: [Database, AccessGuard, VaultService, GroupService, ArtifactEvents]
})
class AppModule {}

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  cors: false,
  bodyParser: false,
  logger: ['error', 'warn', 'log']
});
app.use("/api/v1", (_request: Request, response: Response, next: NextFunction) => {
  const stop = requestDuration.startTimer();
  response.once('finish', () => stop({ status_group: Math.floor(response.statusCode / 100) + 'xx' }));
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  next();
});
app.useBodyParser('json', { limit: settings.vault.maxArtifactBytes * 6 + 4096 });
app.enableShutdownHooks();
await app.listen(3001, '0.0.0.0');
