<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg">
    <img src="brand/logo.svg" width="400" alt="ArtifactDesk">
  </picture>
</h1>

<p align="center">A library for documents, slides, reports, and interactive artifacts.</p>

<p align="center">English · <a href="README.vi.md">Tiếng Việt</a></p>

<p align="center"><a href="https://github.com/hoannh2004/artifactdesk/actions/workflows/ci.yml"><img src="https://github.com/hoannh2004/artifactdesk/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a></p>

<table>
<tr>
<td width="60" align="center"><img src="brand/icons/languages.svg" width="40" height="40" alt=""></td>
<td><strong>Two languages</strong><br>The site is available in Vietnamese and English.</td>
</tr>
<tr>
<td width="60" align="center"><img src="brand/icons/library.svg" width="40" height="40" alt=""></td>
<td><strong>Personal library</strong><br>Search saved links and filter them by type, from documents to code.</td>
</tr>
<tr>
<td width="60" align="center"><img src="brand/icons/vault.svg" width="40" height="40" alt=""></td>
<td><strong>Private vault</strong><br>Publish encrypted HTML artifacts and choose who can open each one.</td>
</tr>
<tr>
<td width="60" align="center"><img src="brand/icons/appearance.svg" width="40" height="40" alt=""></td>
<td><strong>Light, dark, or system</strong><br>Choose an appearance, or follow your device setting.</td>
</tr>
</table>

ArtifactDesk is a library for documents, slides, reports, and interactive artifacts. Vercel hosts the bilingual site. Amplify manages accounts, email verification, and each account's saved links, HTML artifacts, and groups in PostgreSQL. The Docker stack provides a private vault with Keycloak and separate portals for administrators and members.

AI agents such as Claude Code and Codex can find, read, create and edit artifacts [over MCP](#connect-an-ai-agent), with keys that can be limited to one group.

A new library interface is in [`apps/library`](apps/library/README.md). It runs on its own with sample data.

<a id="run-with-docker"></a>

## <img src="brand/icons/docker.svg" width="28" height="28" align="top" alt=""> Run with Docker

```sh
npm run setup:env
docker compose --profile monitoring up --build -d
```

Open [localhost:8080](http://localhost:8080) and choose **Sign in** or **Create an account**. New accounts can sign in and wait for access. Assign the `gallery-user` realm role in the Keycloak administration console at `/auth/admin/` to grant membership. The generated `.env` contains the initial account credentials, encryption key and service credentials. The setup command preserves an existing `.env`.

Grafana is available locally at [localhost:3001](http://localhost:3001) when the monitoring profile is enabled. Its Prometheus data source is provisioned. PostgreSQL, Redis and MinIO stay on the internal Docker network. Keep the encryption key with your encrypted backups. Use an HTTPS origin for deployments that accept traffic beyond localhost.

<a id="connect-the-welcome-page-to-a-sign-in-portal"></a>

## <img src="brand/icons/portal.svg" width="28" height="28" align="top" alt=""> Connect the welcome page to a sign-in portal

To serve sign-in and registration on the same domain as the welcome page, set `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` in the Vercel project for that environment. Use the publishable key from its Amplify deployment. Add the exact Vercel HTTPS origin to `backend.auth.trustedOrigins` in the Amplify deployment configuration kept outside Git, then deploy that Amplify environment before deploying Vercel. Keep its `requireEmailVerification` setting enabled.

For a separately hosted Docker/K3s or Amplify portal, set `GALLERY_PORTAL_ORIGIN` to its HTTPS origin. The welcome page generates links to that portal when the Amplify backend variables are unset.

To measure the public welcome pages with Cloudflare Web Analytics, add the hostname in Cloudflare and set `GALLERY_CLOUDFLARE_WEB_ANALYTICS_TOKEN` to the public site token from the generated snippet in the corresponding Vercel project. Redeploy to apply it. The beacon runs for signed-out visits to the welcome pages without a query string or fragment. [Cloudflare Web Analytics setup](https://developers.cloudflare.com/web-analytics/get-started/)

### Protect registration and sign-in with Cloudflare Turnstile

1. Use a managed widget that allows the registration hostname, such as `dev.artifactdesk.space` for develop. [Cloudflare Turnstile setup](https://developers.cloudflare.com/turnstile/get-started/)
2. In the matching Amplify environment, set `TURNSTILE_SIGNUP_ORIGIN` to the exact Vercel registration origin and store `TURNSTILE_SECRET` as a server-side secret. Deploy the Amplify app with that origin in `trustedOrigins`. The preview and production configs allow `dev.artifactdesk.space` and `artifactdesk.space` and disable direct email-and-password sign-ups. Apply the same `emailAndPassword.disableSignUp` setting before enabling another environment. [Amplify auth configuration](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-config.html)
3. In the matching Vercel project, set `GALLERY_TURNSTILE_SITE_KEY` to the public sitekey and `GALLERY_PORTAL_ORIGIN` to the Amplify **hosting** origin that serves `/api/signup`. If the Vercel project has multiple domains, set `GALLERY_TURNSTILE_SIGNUP_ORIGIN` to the same registration origin configured in Amplify. Registration links opened on other domains then redirect there. Redeploy Vercel, then check registration, email verification and sign-in.

The sign-in and registration forms need `/api/signin` and `/api/signup`, so Amplify always goes before the website. CD does this on every push: it deploys Amplify (`develop` to preview, `main` to production, migrations included), checks both routes, and only then deploys Vercel. If Amplify fails, the website keeps its current version. GitHub signs in to AWS with OIDC through the two roles in [`infra/aws/github-deploy.yml`](infra/aws/github-deploy.yml), whose ARNs are the repository variables `AWS_ROLE_DEVELOP` and `AWS_ROLE_PRODUCTION`.

When you deploy by hand, keep the same order and check the routes first:

```sh
node scripts/check-turnstile-routes.mjs https://<amplify-hosting-origin> https://<registration-origin>
```

The same widget guards the sign-in form, and `/api/signin` checks its token. Amplify has no CAPTCHA setting for sign-in, so this stops bots that use the form but not requests sent straight to the backend. For stronger protection, each member can turn on two-factor authentication (authenticator app and backup codes) in the library, under **Settings**, **Security**. The same section changes the password and signs out other devices.

<a id="add-an-artifact"></a>

## <img src="brand/icons/add.svg" width="28" height="28" align="top" alt=""> Add an artifact

Every member can create artifacts. Open the **Private vault**, choose **Create artifact**, then paste HTML or open an HTML file (up to 2 MB). Only the creator and administrators can see a new artifact. The creator can edit or delete it at any time.

To keep a team's work in one place, choose **Create group** and add members by username. They need to have signed in at least once. Everyone in the group can see its artifacts and add new ones. An artifact's creator and the group owner can edit or delete it, but only the creator can share it elsewhere. Work stays in the group when its creator leaves. When a group is deleted, its artifacts become private to their creators. Administrators can also share with one person or with all members.

The NestJS API authorizes each read and encrypts content before upload to MinIO. Group names and artifact metadata are encrypted in PostgreSQL. BullMQ verifies saved content and sends status changes through Socket.IO. Previews run the JavaScript written in the file, inside an isolated frame that cannot load or open other sites and has no access to the ArtifactDesk page.

On the Amplify site, open **My library** and choose **Artifacts**. Artifacts and groups follow the same rules, except that members are added by the email of a verified account. Each account can create up to 200 artifacts. PostgreSQL row-level security policies decide who can see and change what. Previews run in the `/sandbox/` page, under its own security policy in `vercel.json`. Unlike the Docker vault, this version does not encrypt content. CD applies the migrations in `apps/amplify-preview/migrations` before it deploys the website.

<a id="connect-an-ai-agent"></a>

### Connect an AI agent over MCP

1. In **My library**, open **Settings**, **AI agents** and create a key. Choose its scope (everything you can see, or one group), whether it can write, and how long it lasts.
2. Copy the setup shown for Claude Code, Codex or another agent. The key is shown once, and only its hash is stored.
3. Paste one of the sample prompts from the same page into the agent.

The server is at `/mcp/` on the website's domain and offers `get_access`, `list_artifacts`, `get_artifact`, `create_artifact` and `update_artifact`, plus the prompts `create-artifact` and `improve-artifact`. A key acts as the member who made it, under the same rules as the library, and cannot delete artifacts. It stops working when it expires or is deleted, not when the password changes (the password form can delete every key), and a key for one group ends with that group. Clients must be able to send an `Authorization` header; claude.ai connectors that need OAuth are not supported.

[`api/mcp.js`](api/mcp.js) runs as a Vercel function and uses the project's `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`. It sends artifact content to Amplify as base64, as the library form does, because Amplify's firewall answers `403` to a request body that shows HTML. The Docker vault has no MCP server.

For the authenticated gallery, add a standalone HTML file or an HTTPS link to a published resource. Write the title, description, and category in either Vietnamese or English.

```sh
npm run add -- --slug weekly-planner --title 'Weekly Planner' \
  --description 'Organize your work by day.' --category 'Productivity' \
  --file ./weekly-planner.html
```

To add an English translation to a Vietnamese entry, use `--title-en`, `--description-en`, and `--category-en` together. Use `--file-en` for a separate English HTML file. Signed-in members can open shared routes at `/a/<slug>/` and `/en/a/<slug>/`. Run `npm run dev` to preview the welcome page without Docker.

<a id="environments"></a>

## <img src="brand/icons/environments.svg" width="28" height="28" align="top" alt=""> Environments

| Git branch | Target |
| --- | --- |
| `develop` | Development |
| `main` | Production |

`ci.yml` tests builds and calls `cd.yml` on pushes to the two release branches. CD deploys Amplify, then Vercel, with short-lived OIDC credentials limited to this project, and publishes Gallery, API and Web container images to GHCR. Deployment addresses are kept in local environment configuration. Use [the K3s chart](infra/k3s/README.md) to deploy those images into a cluster with persistent services.

## Copyright

© 2026 ArtifactDesk. All rights reserved. This repository has no open-source license, so please ask for permission before using its code.

The Be Vietnam Pro font in `site/fonts` belongs to its authors and is licensed under the [SIL Open Font License 1.1](site/fonts/OFL.txt). Other third-party components keep their own licenses.
