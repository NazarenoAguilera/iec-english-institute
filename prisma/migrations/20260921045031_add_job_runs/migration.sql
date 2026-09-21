-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'SYSTEM_ALERT';

-- CreateTable
CREATE TABLE "JobRun" (
    "id" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3) NOT NULL,
    "ok" BOOLEAN NOT NULL,
    "results" JSONB NOT NULL,

    CONSTRAINT "JobRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "JobRun_startedAt_idx" ON "JobRun"("startedAt");

-- Row Level Security (ver nota en la migracion de grupos).
ALTER TABLE "JobRun" ENABLE ROW LEVEL SECURITY;
