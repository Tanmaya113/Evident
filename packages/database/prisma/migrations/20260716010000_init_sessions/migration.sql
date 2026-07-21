-- Migration: 20260716010000_init_sessions
-- Sprint 3: Session Foundation
--
-- Creates the Session, MediaFile, and TimelineEntry tables with enums.
-- Follows the domain model in EVD-DOM-001 and database design in EVD-DB-001.

-- ─── Enums ────────────────────────────────────────────────────────────────────

CREATE TYPE "SessionType" AS ENUM (
    'LIVE',
    'VIDEO',
    'PODCAST',
    'TRANSCRIPT'
);

CREATE TYPE "SessionStatus" AS ENUM (
    'DRAFT',
    'ACTIVE',
    'COMPLETED',
    'FAILED',
    'ARCHIVED'
);

CREATE TYPE "TimelineEventType" AS ENUM (
    'SESSION_CREATED',
    'SESSION_UPDATED',
    'STATUS_CHANGED',
    'MEDIA_REGISTERED'
);

-- ─── session ──────────────────────────────────────────────────────────────────

CREATE TABLE "session" (
    "id"           TEXT NOT NULL,
    "user_id"      TEXT NOT NULL,
    "title"        TEXT NOT NULL,
    "description"  TEXT,
    "session_type" "SessionType" NOT NULL,
    "status"       "SessionStatus" NOT NULL DEFAULT 'DRAFT',
    "started_at"   TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"   TIMESTAMP(3) NOT NULL,
    "deleted_at"   TIMESTAMP(3),

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "session_user_id_idx"   ON "session"("user_id");
CREATE INDEX "session_status_idx"    ON "session"("status");
CREATE INDEX "session_created_at_idx" ON "session"("created_at");

ALTER TABLE "session"
    ADD CONSTRAINT "session_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── media_file ───────────────────────────────────────────────────────────────

CREATE TABLE "media_file" (
    "id"               TEXT NOT NULL,
    "session_id"       TEXT NOT NULL,
    "filename"         TEXT NOT NULL,
    "mime_type"        TEXT NOT NULL,
    "media_type"       TEXT NOT NULL,
    "size_bytes"       INTEGER NOT NULL DEFAULT 0,
    "duration_seconds" INTEGER NOT NULL DEFAULT 0,
    "storage_key"      TEXT NOT NULL,
    "uploaded_at"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_file_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "media_file_session_id_idx" ON "media_file"("session_id");

ALTER TABLE "media_file"
    ADD CONSTRAINT "media_file_session_id_fkey"
    FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── timeline_entry ───────────────────────────────────────────────────────────

CREATE TABLE "timeline_entry" (
    "id"         TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "timestamp"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "event_type" "TimelineEventType" NOT NULL,
    "message"    TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "timeline_entry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "timeline_entry_session_id_idx" ON "timeline_entry"("session_id");
CREATE INDEX "timeline_entry_timestamp_idx"  ON "timeline_entry"("timestamp");

ALTER TABLE "timeline_entry"
    ADD CONSTRAINT "timeline_entry_session_id_fkey"
    FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE CASCADE ON UPDATE CASCADE;
