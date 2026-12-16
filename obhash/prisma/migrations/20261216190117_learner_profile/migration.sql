-- CreateTable
CREATE TABLE "LearnerProfile" (
    "id" TEXT NOT NULL,
    "authUserId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "education" TEXT NOT NULL,
    "weeklyHours" INTEGER NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "targetRoleId" TEXT,
    "cvConsent" BOOLEAN NOT NULL DEFAULT false,
    "cvProfile" JSONB,
    "cvFile" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearnerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearnerSkill" (
    "learnerId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "confidence" TEXT NOT NULL,
    "evidence" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "LearnerSkill_pkey" PRIMARY KEY ("learnerId","skillId")
);

-- CreateIndex
CREATE UNIQUE INDEX "LearnerProfile_authUserId_key" ON "LearnerProfile"("authUserId");

-- AddForeignKey
ALTER TABLE "LearnerSkill" ADD CONSTRAINT "LearnerSkill_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
