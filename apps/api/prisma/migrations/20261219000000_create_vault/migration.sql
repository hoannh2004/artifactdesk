CREATE TYPE "ArtifactStatus" AS ENUM ('PENDING', 'READY', 'FAILED');

CREATE TABLE "Member" (
  "id" UUID NOT NULL,
  "username" TEXT NOT NULL,
  CONSTRAINT "Member_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Artifact" (
  "id" UUID NOT NULL,
  "metadata" BYTEA NOT NULL,
  "shared" BOOLEAN NOT NULL,
  "viewerId" UUID,
  "status" "ArtifactStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Artifact_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Artifact_viewerId_fkey" FOREIGN KEY ("viewerId") REFERENCES "Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Member_username_key" ON "Member"("username");
CREATE INDEX "Artifact_viewerId_status_idx" ON "Artifact"("viewerId", "status");
CREATE INDEX "Artifact_shared_status_idx" ON "Artifact"("shared", "status");
