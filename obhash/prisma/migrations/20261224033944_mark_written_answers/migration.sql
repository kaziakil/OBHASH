-- AlterTable
ALTER TABLE "TestResult" ADD COLUMN     "scoringVersion" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "TestSession" ADD COLUMN     "integrity" JSONB,
ADD COLUMN     "markAfter" TIMESTAMP(3),
ADD COLUMN     "markTries" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "marking" TEXT,
ADD COLUMN     "sheet" JSONB;
