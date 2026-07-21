-- AlterEnum
ALTER TYPE "TimelineEventType" ADD VALUE 'CLAIMS_DETECTED';
ALTER TYPE "TimelineEventType" ADD VALUE 'VERIFICATION_STARTED';
ALTER TYPE "TimelineEventType" ADD VALUE 'VERIFICATION_COMPLETED';

-- CreateEnum
CREATE TYPE "VerificationVerdict" AS ENUM ('TRUE', 'MOSTLY_TRUE', 'PARTLY_TRUE', 'MISLEADING', 'FALSE', 'NOT_ENOUGH_EVIDENCE');

-- CreateTable
CREATE TABLE "claim" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "transcript_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "claim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "verdict" "VerificationVerdict" NOT NULL,
    "confidence" INTEGER NOT NULL,
    "explanation" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence" (
    "id" TEXT NOT NULL,
    "verification_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "snippet" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "claim_session_id_idx" ON "claim"("session_id");

-- CreateIndex
CREATE INDEX "claim_transcript_id_idx" ON "claim"("transcript_id");

-- CreateIndex
CREATE UNIQUE INDEX "verification_claim_id_key" ON "verification"("claim_id");

-- CreateIndex
CREATE INDEX "evidence_verification_id_idx" ON "evidence"("verification_id");

-- AddForeignKey
ALTER TABLE "claim" ADD CONSTRAINT "claim_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claim" ADD CONSTRAINT "claim_transcript_id_fkey" FOREIGN KEY ("transcript_id") REFERENCES "transcript"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification" ADD CONSTRAINT "verification_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "claim"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_verification_id_fkey" FOREIGN KEY ("verification_id") REFERENCES "verification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
