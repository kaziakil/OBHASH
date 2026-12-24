-- AlterTable
ALTER TABLE "Lesson" ADD COLUMN     "quiz" JSONB;

-- AlterTable
ALTER TABLE "LessonPrep" ADD COLUMN     "quizAfter" TIMESTAMP(3),
ADD COLUMN     "quizFailures" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "quizDraft" JSONB;

-- AlterTable
ALTER TABLE "LessonProgress" ADD COLUMN     "passedAt" TIMESTAMP(3),
ADD COLUMN     "seconds" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "timedAt" TIMESTAMP(3);
