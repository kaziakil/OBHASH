-- CreateTable
CREATE TABLE "AgentConnection" (
    "id" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "appName" TEXT NOT NULL,
    "permissions" TEXT[],
    "allowedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentCall" (
    "id" BIGSERIAL NOT NULL,
    "connectionId" TEXT NOT NULL,
    "tool" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentCall_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AgentConnection_learnerId_clientId_key" ON "AgentConnection"("learnerId", "clientId");

-- CreateIndex
CREATE INDEX "AgentCall_connectionId_at_idx" ON "AgentCall"("connectionId", "at");

-- CreateIndex
CREATE INDEX "AgentCall_at_idx" ON "AgentCall"("at");

-- AddForeignKey
ALTER TABLE "AgentConnection" ADD CONSTRAINT "AgentConnection_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentCall" ADD CONSTRAINT "AgentCall_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AgentConnection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

