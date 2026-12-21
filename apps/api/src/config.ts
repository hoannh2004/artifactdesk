import { readFileSync } from 'node:fs';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

const publicConfig = JSON.parse(readFileSync(new URL('../../../config.json', import.meta.url), 'utf8')) as {
  vault: { bucket: string; region: string; maxArtifactBytes: number; maxArtifactsPerMember: number };
};

const identity = JSON.parse(readFileSync(new URL('../../../infra/keycloak/identity.config.json', import.meta.url), 'utf8')) as {
  realm: string;
  audience: string;
};

const origin = new URL(required('GALLERY_PUBLIC_ORIGIN'));
const keycloak = new URL(required('KEYCLOAK_INTERNAL_URL'));
const realmPath = `/auth/realms/${identity.realm}`;
const redis = new URL(required('REDIS_URL'));
const encryptionKey = Buffer.from(required('ARTIFACT_ENCRYPTION_KEY'), 'base64');

if (encryptionKey.length !== 32) throw new Error('ARTIFACT_ENCRYPTION_KEY must contain 32 bytes in base64.');

export const settings = {
  ...publicConfig,
  identity,
  databaseUrl: required("DATABASE_URL"),
  origin: origin.origin,
  issuer: origin.origin + realmPath,
  jwks: new URL(realmPath + '/protocol/openid-connect/certs', keycloak),
  redis: {
    host: redis.hostname,
    port: Number(redis.port || '6379'),
    username: redis.username ? decodeURIComponent(redis.username) : undefined,
    password: decodeURIComponent(redis.password),
    db: Number(redis.pathname.slice(1) || '0'),
    tls: redis.protocol === 'rediss:' ? {} : undefined
  },
  storage: {
    endpoint: required('MINIO_ENDPOINT'),
    accessKeyId: required('MINIO_ACCESS_KEY'),
    secretAccessKey: required('MINIO_SECRET_KEY')
  },
  encryptionKey
};
