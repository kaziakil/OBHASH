-- AlterTable
ALTER TABLE "AssessmentPrep" ADD COLUMN     "checkAfter" TIMESTAMP(3),
ADD COLUMN     "slowCheckAfter" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "AssessmentQuestion" ADD COLUMN     "checkState" TEXT,
ADD COLUMN     "checkedAt" TIMESTAMP(3),
ADD COLUMN     "checkedBy" TEXT,
ADD COLUMN     "retiredAt" TIMESTAMP(3),
ADD COLUMN     "writtenBy" TEXT;

-- CreateTable
CREATE TABLE "QuestionReport" (
    "learnerId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionReport_pkey" PRIMARY KEY ("learnerId","questionId")
);

-- CreateTable
CREATE TABLE "RoleStart" (
    "learnerId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoleStart_pkey" PRIMARY KEY ("learnerId","roleId")
);

-- CreateIndex
CREATE INDEX "QuestionReport_questionId_idx" ON "QuestionReport"("questionId");

-- CreateIndex
CREATE INDEX "AssessmentQuestion_checkState_idx" ON "AssessmentQuestion"("checkState");

-- AddForeignKey
ALTER TABLE "QuestionReport" ADD CONSTRAINT "QuestionReport_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionReport" ADD CONSTRAINT "QuestionReport_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "AssessmentQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoleStart" ADD CONSTRAINT "RoleStart_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Questions that AI wrote before there was a check are checked from now on too. Only questions written in the app have a
-- UUID as their id; the ones loaded by a script have their own ids.
UPDATE "AssessmentQuestion" SET "checkState" = 'waiting'
WHERE "id" ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
