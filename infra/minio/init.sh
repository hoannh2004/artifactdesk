#!/bin/sh
set -eu
export MC_CONFIG_DIR=/tmp/mc
bucket=$(jq -er '.vault.bucket' /config.json)
attempt=0
# "--" keeps a password that starts with a dash from being read as an option.
until mc alias set -- gallery http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 90 ]; then echo 'MinIO did not become ready or refused the root credentials' >&2; exit 1; fi
  sleep 2
done
mc mb --ignore-existing "gallery/$bucket" >/dev/null
jq -n --arg bucket "$bucket" '{
  Version: "2012-10-17",
  Statement: [
    {Effect: "Allow", Action: ["s3:GetBucketLocation"], Resource: ["arn:aws:s3:::" + $bucket]},
    {Effect: "Allow", Action: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], Resource: ["arn:aws:s3:::" + $bucket + "/artifacts/*"]}
  ]
}' > /tmp/gallery-policy.json
mc admin policy create gallery gallery-artifacts /tmp/gallery-policy.json >/dev/null
mc admin user add -- gallery "$MINIO_ACCESS_KEY" "$MINIO_SECRET_KEY" >/dev/null
mc admin policy attach gallery gallery-artifacts --user "$MINIO_ACCESS_KEY" >/dev/null
echo 'Private artifact bucket is ready.'
