import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const password = () => randomBytes(24).toString('base64url');
const serviceUser = (prefix) => prefix + randomBytes(8).toString('hex');

const values = {
  GALLERY_PUBLIC_ORIGIN: 'http://localhost:8080',
  GALLERY_PORT: '8080',
  GRAFANA_PORT: '3001',
  GALLERY_REPOSITORY: process.env.GALLERY_REPOSITORY ?? '',
  GALLERY_PRODUCTION_URL: process.env.GALLERY_PRODUCTION_URL ?? '',
  GALLERY_DEVELOP_URL: process.env.GALLERY_DEVELOP_URL ?? '',
  GALLERY_PORTAL_ORIGIN: process.env.GALLERY_PORTAL_ORIGIN ?? '',
  POSTGRES_ROOT_PASSWORD: password(),
  GALLERY_DATABASE_PASSWORD: password(),
  KEYCLOAK_DATABASE_PASSWORD: password(),
  KEYCLOAK_ROOT_USER: serviceUser('identity-'),
  KEYCLOAK_ROOT_PASSWORD: password(),
  GALLERY_ADMIN_USERNAME: 'gallery-admin',
  GALLERY_ADMIN_PASSWORD: password(),
  GALLERY_MEMBER_USERNAME: 'gallery-user',
  GALLERY_MEMBER_PASSWORD: password(),
  REDIS_PASSWORD: password(),
  MINIO_ROOT_USER: serviceUser('storage-'),
  MINIO_ROOT_PASSWORD: password(),
  MINIO_ACCESS_KEY: serviceUser('gallery-'),
  MINIO_SECRET_KEY: password(),
  ARTIFACT_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  GRAFANA_ADMIN_PASSWORD: password()
};

try {
  await writeFile(new URL('../.env', import.meta.url), Object.entries(values)
    .map(([name, value]) => `${name}=${value}`).join('\n') + '\n', { flag: 'wx', mode: 0o600 });
  console.log('Created .env. Default portal credentials are in that file.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Existing .env preserved.');
}
