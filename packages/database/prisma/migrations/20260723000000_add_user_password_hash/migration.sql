-- AlterTable: add password hash for email/password auth
ALTER TABLE "user" ADD COLUMN "password_hash" TEXT;
