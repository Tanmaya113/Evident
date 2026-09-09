-- CreateEnum
CREATE TYPE "ShareVisibility" AS ENUM ('OWNER', 'ANYONE');

-- CreateTable
CREATE TABLE "session_share" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "visibility" "ShareVisibility" NOT NULL DEFAULT 'ANYONE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "session_share_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "session_share_session_id_key" ON "session_share"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "session_share_token_key" ON "session_share"("token");

-- AddForeignKey
ALTER TABLE "session_share" ADD CONSTRAINT "session_share_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE CASCADE ON UPDATE CASCADE;
