CREATE TABLE "Group" (
  "id" UUID NOT NULL,
  "name" BYTEA NOT NULL,
  "ownerId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Group_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Group_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "GroupMember" (
  "groupId" UUID NOT NULL,
  "memberId" UUID NOT NULL,
  CONSTRAINT "GroupMember_pkey" PRIMARY KEY ("groupId", "memberId"),
  CONSTRAINT "GroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "GroupMember_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "Artifact"
  ADD COLUMN "ownerId" UUID,
  ADD COLUMN "groupId" UUID,
  ADD COLUMN "contentId" UUID;

-- Artifacts saved before this migration keep their content under their own id.
UPDATE "Artifact" SET "contentId" = "id";
ALTER TABLE "Artifact"
  ALTER COLUMN "contentId" SET NOT NULL,
  ADD CONSTRAINT "Artifact_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "Artifact_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "GroupMember_memberId_idx" ON "GroupMember"("memberId");
CREATE INDEX "Artifact_ownerId_idx" ON "Artifact"("ownerId");
CREATE INDEX "Artifact_groupId_status_idx" ON "Artifact"("groupId", "status");
