# Codex Gallery

English · [Tiếng Việt](README.vi.md)

Codex Gallery is a shared lab library for documents, slides, interactive tools, and other resources. Its bilingual public collection runs on Vercel. The Docker stack adds a private vault with Keycloak sign-in and separate portals for administrators and members.

The project roadmap includes MCP uploads and downloads for AI agents, with access scoped to each lab group.

## Run with Docker

```sh
npm run setup:env
docker compose --profile monitoring up --build -d
```

Open the local gallery at [localhost:8080](http://localhost:8080). Use **Sign in** or navigate to `/vi/admin` and `/en/user`. The generated `.env` contains the initial account credentials, encryption key and service credentials. The setup command preserves an existing `.env`. Keycloak creates the initial accounts on its first run. Change existing accounts in the local Keycloak administration console at `/auth/admin/`.

Grafana is available locally at [localhost:3001](http://localhost:3001) when the monitoring profile is enabled. Its Prometheus data source is provisioned. PostgreSQL, Redis and MinIO stay on the internal Docker network. Keep the encryption key with your encrypted backups. Use an HTTPS origin for deployments that accept traffic beyond localhost.

## Add an artifact

The private admin portal accepts HTML in a local Monaco editor and can share an artifact with all members or with one person. Members appear in the admin list after their first sign-in. The NestJS API authorizes each read, encrypts content before upload to MinIO and encrypts artifact metadata in PostgreSQL. BullMQ verifies saved content and sends status changes through Socket.IO. Private previews render HTML in a sandbox with scripts disabled.

For the public collection, add a standalone HTML file or an HTTPS link to a published resource. Write the title, description, and category in either Vietnamese or English.

```sh
npm run add -- --slug weekly-planner --title 'Weekly Planner' \
  --description 'Organize your work by day.' --category 'Productivity' \
  --file ./weekly-planner.html
```

To add an English translation to a Vietnamese entry, use `--title-en`, `--description-en`, and `--category-en` together. Use `--file-en` for a separate English HTML file. Shareable routes are `/a/<slug>/` and `/en/a/<slug>/`. Run `npm run dev` for the public site without Docker.

## Environments

| Git branch | Target |
| --- | --- |
| `develop` | Development |
| `main` | Production |

`ci.yml` tests builds and calls `cd.yml` on pushes to the two release branches. CD uses short-lived, project-scoped OIDC credentials for Vercel and publishes Gallery, API and Web container images to GHCR. Deployment addresses are kept in local environment configuration. Use [the K3s chart](infra/k3s/README.md) to deploy those images into a cluster with persistent services.
