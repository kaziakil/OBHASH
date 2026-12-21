-- CreateTable
CREATE TABLE "TestResult" (
    "id" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "takenAt" TIMESTAMP(3) NOT NULL,
    "scorePct" INTEGER NOT NULL,
    "bySkill" JSONB NOT NULL,
    "answers" JSONB NOT NULL,
    "integrity" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TestResult_learnerId_roleId_form_key" ON "TestResult"("learnerId", "roleId", "form");

-- AddForeignKey
ALTER TABLE "TestResult" ADD CONSTRAINT "TestResult_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
