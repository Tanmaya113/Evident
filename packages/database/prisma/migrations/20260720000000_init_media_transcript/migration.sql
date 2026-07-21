-- Sprint 4: Media & Transcript Foundation
-- Adds MediaType enum, extends TimelineEventType, upgrades media_file.media_type,
-- and introduces the transcript table.

-- ─── 1. Extend TimelineEventType enum ────────────────────────────────────────
ALTER TYPE "TimelineEventType" ADD VALUE 'TRANSCRIPT_ADDED';
ALTER TYPE "TimelineEventType" ADD VALUE 'MEDIA_UPLOADED';
ALTER TYPE "TimelineEventType" ADD VALUE 'MEDIA_REMOVED';

-- ─── 2. Create MediaType enum ─────────────────────────────────────────────────
CREATE TYPE "MediaType" AS ENUM ('AUDIO', 'VIDEO', 'DOCUMENT');

-- ─── 3. Convert media_file.media_type to use MediaType enum ──────────────────
ALTER TABLE "media_file"
  ALTER COLUMN "media_type" TYPE "MediaType"
  USING "media_type"::"MediaType";

-- ─── 4. Create transcript table ───────────────────────────────────────────────
CREATE TABLE "transcript" (
    "id"         TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "content"    TEXT NOT NULL,
    "language"   TEXT DEFAULT 'en',
    "word_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transcript_pkey" PRIMARY KEY ("id")
);

-- ─── 5. Unique constraint and foreign key for transcript ──────────────────────
CREATE UNIQUE INDEX "transcript_session_id_key" ON "transcript"("session_id");

ALTER TABLE "transcript"
  ADD CONSTRAINT "transcript_session_id_fkey"
  FOREIGN KEY ("session_id")
  REFERENCES "session"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;
