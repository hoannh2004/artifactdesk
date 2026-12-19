import { cp, copyFile, mkdir } from 'node:fs/promises';

const publicDirectory = new URL('../public/', import.meta.url);
await mkdir(publicDirectory, { recursive: true });
await cp(new URL('../node_modules/monaco-editor/min/vs/', import.meta.url), new URL('monaco/vs/', publicDirectory), { recursive: true });
await copyFile(new URL('../../../infra/keycloak/identity.config.json', import.meta.url), new URL('../lib/identity.generated.json', import.meta.url));
