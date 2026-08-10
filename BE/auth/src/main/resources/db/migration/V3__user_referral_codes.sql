-- Referral codes for invite rewards (referrer gets PERSONAL days).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS referral_code VARCHAR(32);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS referred_by_user_id BIGINT;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS referral_prompt_pending BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS referral_applied_at TIMESTAMP;

-- Backfill unique codes for existing users (stable from user_id + sso)
UPDATE users
SET referral_code = 'TG' || lpad(user_id::text, 6, '0') || upper(substr(md5(coalesce(user_sso, email)), 1, 4))
WHERE referral_code IS NULL OR trim(referral_code) = '';

ALTER TABLE users
  ALTER COLUMN referral_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_referral_code ON users (referral_code);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_users_referred_by'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_referred_by
      FOREIGN KEY (referred_by_user_id) REFERENCES users (user_id);
  END IF;
END $$;
