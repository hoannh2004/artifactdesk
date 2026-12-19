import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Request } from 'express';
import { settings } from './config.js';

export type Identity = { id: string; username: string; admin: boolean; expiresAt: number };
export type SecuredRequest = Request & { identity: Identity };

const jwks = createRemoteJWKSet(settings.jwks);
const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function authenticate(token: unknown): Promise<Identity> {
  if (typeof token !== 'string' || token.length > 8192) throw new UnauthorizedException();
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: settings.issuer,
      audience: settings.identity.audience,
      algorithms: ['RS256'],
      requiredClaims: ['sub', 'exp', 'iat']
    });
    const { sub, exp, preferred_username: username, realm_access: access } = payload;
    const roles = (access as { roles?: unknown } | undefined)?.roles;
    if (payload.typ !== 'Bearer' || !sub || !validId.test(sub) || !exp ||
      typeof username !== 'string' || !username || !Array.isArray(roles)) {
      throw new Error('Invalid identity');
    }
    if (!roles.includes('gallery-admin') && !roles.includes('gallery-user')) throw new ForbiddenException();
    return { id: sub, username, admin: roles.includes('gallery-admin'), expiresAt: exp * 1000 };
  } catch (error) {
    if (error instanceof ForbiddenException) throw error;
    throw new UnauthorizedException();
  }
}

export function requireAdmin(identity: Identity): void {
  if (!identity.admin) throw new ForbiddenException();
}

@Injectable()
export class AccessGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<SecuredRequest>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException();
    request.identity = await authenticate(header.slice(7));
    return true;
  }
}
