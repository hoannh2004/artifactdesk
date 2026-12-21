# K3s deployment

Install the chart once per namespace. Use a distinct hostname, PostgreSQL database, Redis instance or logical database, MinIO bucket access and encryption key per environment. Store private settings in a Kubernetes Secret from an untracked environment file.

Provision PostgreSQL, Redis, MinIO and Keycloak with persistent storage. Run the same MinIO bucket and account setup as Compose. Mount `infra/keycloak/theme` at `/opt/keycloak/themes/artifactdesk` in the Keycloak container for the sign-in pages, then initialize the realm with `infra/keycloak/init.mjs` and register the environment's HTTPS origin. Keycloak must be available as a Service in the release namespace and serve `/auth`. The chart routes the identity endpoints and leaves the identity administration console reachable through the internal service.

Create the runtime secret from an environment file containing only `GALLERY_PUBLIC_ORIGIN`, `DATABASE_URL`, `REDIS_URL`, `KEYCLOAK_INTERNAL_URL`, `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY` and `ARTIFACT_ENCRYPTION_KEY`.

```sh
kubectl --namespace gallery-develop create secret generic artifactdesk-runtime \
  --from-env-file=.env.k3s.develop
helm upgrade --install gallery infra/k3s \
  --namespace gallery-develop \
  --values .env.k3s.develop.values.yaml
```

Set `host`, `tlsSecret`, and the three `workloads.<name>.image` values in the private values file. Use commit SHA tags for reproducible releases. Set `imagePullSecrets` for private GHCR packages. Enable `monitoring.serviceMonitor` when Prometheus Operator is available and connect Grafana to that Prometheus instance.
