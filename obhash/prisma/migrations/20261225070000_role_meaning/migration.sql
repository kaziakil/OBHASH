-- For the role search by meaning (lib/roles/meaning.ts). Filled only by scripts/seed-role-meaning.mjs.
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateTable
CREATE TABLE "RoleMeaning" (
    "roleId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "textHash" TEXT NOT NULL,
    "vector" vector(1536) NOT NULL,

    CONSTRAINT "RoleMeaning_pkey" PRIMARY KEY ("roleId")
);

-- AddForeignKey
ALTER TABLE "RoleMeaning" ADD CONSTRAINT "RoleMeaning_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;
