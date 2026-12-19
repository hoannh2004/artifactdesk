FROM golang:1.25-alpine AS build
RUN apk add --no-cache ca-certificates
ENV GOBIN=/out CGO_ENABLED=0
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    go install github.com/minio/minio@RELEASE.2025-10-15T17-29-55Z && \
    go install github.com/minio/mc@RELEASE.2025-08-13T08-35-41Z

FROM alpine:3.23
RUN apk add --no-cache ca-certificates jq && addgroup -S storage && adduser -S storage -G storage && \
    mkdir -p /data && chown storage:storage /data
COPY --from=build /out/minio /out/mc /usr/local/bin/
USER storage
EXPOSE 9000
ENTRYPOINT ["minio"]
CMD ["server", "/data", "--address", ":9000"]
