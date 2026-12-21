-- CreateTable
CREATE TABLE "TestSession" (
    "id" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline" TIMESTAMP(3) NOT NULL,
    "questionIds" TEXT[],
    "optionOrder" JSONB NOT NULL DEFAULT '{}',
    "answers" JSONB NOT NULL DEFAULT '{}',
    "unlocked" INTEGER NOT NULL DEFAULT 1,
    "waitingSince" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),

    CONSTRAINT "TestSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TestSession_learnerId_roleId_form_idx" ON "TestSession"("learnerId", "roleId", "form");

-- AddForeignKey
ALTER TABLE "TestSession" ADD CONSTRAINT "TestSession_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
