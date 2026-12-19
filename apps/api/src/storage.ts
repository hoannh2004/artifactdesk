import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { settings } from './config.js';

const storage = new S3Client({
  endpoint: settings.storage.endpoint,
  region: settings.vault.region,
  forcePathStyle: true,
  credentials: {
    accessKeyId: settings.storage.accessKeyId,
    secretAccessKey: settings.storage.secretAccessKey
  }
});
const bucket = settings.vault.bucket;
const version = 1;
const ivBytes = 12;
const tagBytes = 16;
const headerBytes = 1 + ivBytes + tagBytes;

export function seal(value: string, context: string): Buffer {
  const iv = randomBytes(ivBytes);
  const cipher = createCipheriv('aes-256-gcm', settings.encryptionKey, iv, { authTagLength: tagBytes });
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([Buffer.of(version), iv, cipher.getAuthTag(), data]);
}

export function open(value: Uint8Array, context: string): string {
  if (value.length < headerBytes || value[0] !== version) throw new Error('Unsupported encrypted record');
  const iv = value.subarray(1, 1 + ivBytes);
  const decipher = createDecipheriv('aes-256-gcm', settings.encryptionKey, iv, { authTagLength: tagBytes });
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(value.subarray(1 + ivBytes, headerBytes));
  return Buffer.concat([decipher.update(value.subarray(headerBytes)), decipher.final()]).toString('utf8');
}

const keyFor = (id: string) => `artifacts/${id}.bin`;

export async function storeArtifact(id: string, html: string) {
  const Key = keyFor(id);
  await storage.send(new PutObjectCommand({
    Bucket: bucket,
    Key,
    Body: seal(html, Key),
    ContentType: 'application/octet-stream',
    IfNoneMatch: '*'
  }));
}

export async function readArtifact(id: string) {
  const Key = keyFor(id);
  const result = await storage.send(new GetObjectCommand({ Bucket: bucket, Key }));
  if (!result.Body) throw new Error('Missing encrypted artifact');
  return open(await result.Body.transformToByteArray(), Key);
}

export async function removeArtifact(id: string) {
  await storage.send(new DeleteObjectCommand({ Bucket: bucket, Key: keyFor(id) }));
}
