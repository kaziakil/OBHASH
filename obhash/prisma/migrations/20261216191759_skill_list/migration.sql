-- CreateTable
CREATE TABLE "Skill" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "aliases" TEXT[],
    "onetId" TEXT,
    "onetName" TEXT,
    "taxonomyRef" TEXT,
    "escoLabel" TEXT,
    "occupations" INTEGER NOT NULL DEFAULT 0,
    "onetVersion" TEXT NOT NULL,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);
