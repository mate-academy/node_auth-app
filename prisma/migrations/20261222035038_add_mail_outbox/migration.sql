-- CreateTable
CREATE TABLE "mail_outbox" (
    "id" UUID NOT NULL,
    "encrypted_payload" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_attempt_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_until" TIMESTAMP(3),
    "lock_token" UUID,
    "sent_at" TIMESTAMP(3),
    "failed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mail_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mail_cooldowns" (
    "key" VARCHAR(128) NOT NULL,
    "next_allowed_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mail_cooldowns_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "mail_outbox_sent_at_failed_at_next_attempt_at_idx" ON "mail_outbox"("sent_at", "failed_at", "next_attempt_at");
