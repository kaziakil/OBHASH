-- AlterTable
ALTER TABLE "LearnerProfile" ADD COLUMN     "ageConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "cvConsentAt" TIMESTAMP(3),
ADD COLUMN     "cvConsentVersion" TEXT,
ADD COLUMN     "cvConsentWithdrawnAt" TIMESTAMP(3),
ADD COLUMN     "deletionRequestedAt" TIMESTAMP(3);
