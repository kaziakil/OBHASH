-- AlterTable
ALTER TABLE "LearnerProfile" ADD COLUMN     "aiTextOptOutAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "AiRequestLog" (
    "id" TEXT NOT NULL,
    "authUserId" TEXT,
    "feature" TEXT NOT NULL,
    "requestedModel" TEXT NOT NULL,
    "usedModel" TEXT,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "durationMs" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "finishReason" TEXT,
    "errorType" TEXT,
    "statusCode" INTEGER,
    "environment" TEXT NOT NULL,
    "textTable" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiRequestLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiRequestText" (
    "requestId" TEXT NOT NULL,
    "input" TEXT NOT NULL,
    "output" TEXT NOT NULL,
    "batchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiRequestText_pkey" PRIMARY KEY ("requestId")
);

-- CreateTable
CREATE TABLE "AiTextBatch" (
    "id" TEXT NOT NULL,
    "tableName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "leaseUntil" TIMESTAMP(3),
    "rows" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "AiTextBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTextErase" (
    "requestId" TEXT NOT NULL,
    "tableName" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "doneAt" TIMESTAMP(3),

    CONSTRAINT "AiTextErase_pkey" PRIMARY KEY ("requestId")
);

-- CreateIndex
CREATE INDEX "AiRequestLog_createdAt_idx" ON "AiRequestLog"("createdAt");

-- CreateIndex
CREATE INDEX "AiRequestLog_feature_createdAt_idx" ON "AiRequestLog"("feature", "createdAt");

-- CreateIndex
CREATE INDEX "AiRequestLog_authUserId_createdAt_idx" ON "AiRequestLog"("authUserId", "createdAt");

-- CreateIndex
CREATE INDEX "AiRequestText_batchId_createdAt_idx" ON "AiRequestText"("batchId", "createdAt");

-- CreateIndex
CREATE INDEX "AiTextBatch_status_idx" ON "AiTextBatch"("status");

-- CreateIndex
CREATE INDEX "AiTextErase_doneAt_idx" ON "AiTextErase"("doneAt");

-- AddForeignKey
ALTER TABLE "AiRequestText" ADD CONSTRAINT "AiRequestText_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "AiRequestLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

