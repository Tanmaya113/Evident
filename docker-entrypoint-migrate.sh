#!/bin/sh
set -e

echo "[migrate] Applying Prisma migrations…"
pnpm --filter @evident/database exec prisma migrate deploy --schema prisma/schema.prisma

echo "[migrate] Ensuring storage bucket exists…"
if [ -n "${STORAGE_S3_ENDPOINT:-}" ] && [ -n "${STORAGE_S3_BUCKET:-}" ]; then
  # The S3 client is a dependency of the API package, so resolve it from there
  cd apps/api
  node -e '
    const { S3Client, CreateBucketCommand, HeadBucketCommand } = require("@aws-sdk/client-s3");
    const client = new S3Client({
      region: process.env.STORAGE_S3_REGION || "us-east-1",
      endpoint: process.env.STORAGE_S3_ENDPOINT,
      forcePathStyle: String(process.env.STORAGE_S3_FORCE_PATH_STYLE) === "true",
      credentials: {
        accessKeyId: process.env.STORAGE_S3_ACCESS_KEY,
        secretAccessKey: process.env.STORAGE_S3_SECRET_KEY,
      },
    });
    (async () => {
      try {
        await client.send(new HeadBucketCommand({ Bucket: process.env.STORAGE_S3_BUCKET }));
        console.log("[migrate] Bucket already exists:", process.env.STORAGE_S3_BUCKET);
      } catch {
        await client.send(new CreateBucketCommand({ Bucket: process.env.STORAGE_S3_BUCKET }));
        console.log("[migrate] Created bucket:", process.env.STORAGE_S3_BUCKET);
      }
    })().catch((err) => {
      console.error("[migrate] Bucket setup failed:", err.message);
      process.exit(1);
    });
  '
else
  echo "[migrate] S3 storage not configured — skipping bucket creation."
fi

echo "[migrate] Done."
