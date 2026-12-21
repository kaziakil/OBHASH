-- CreateTable
CREATE TABLE "AiRequest" (
    "id" BIGSERIAL NOT NULL,
    "model" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiRequest_model_at_idx" ON "AiRequest"("model", "at");
