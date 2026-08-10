CREATE TABLE "user_feedbacks" (
  "feedback_id" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "user_sso" VARCHAR NOT NULL,
  "rating" INTEGER NOT NULL,
  "category" VARCHAR NOT NULL,
  "message" TEXT NOT NULL,
  "status" VARCHAR NOT NULL DEFAULT 'NEW',
  "created_at" TIMESTAMP,
  "created_by" VARCHAR,
  "updated_at" TIMESTAMP,
  "updated_by" VARCHAR,
  CONSTRAINT chk_user_feedbacks_rating CHECK ("rating" >= 1 AND "rating" <= 5)
);

CREATE INDEX idx_user_feedbacks_status ON "user_feedbacks" ("status");
CREATE INDEX idx_user_feedbacks_created_at ON "user_feedbacks" ("created_at");
CREATE INDEX idx_user_feedbacks_user_sso ON "user_feedbacks" ("user_sso");
