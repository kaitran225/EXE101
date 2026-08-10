-- Align subscription plan tiers and user plan_type with product:
-- FREE / PERSONAL / COMBO / TEAMS

-- Rename legacy seed tier codes carefully (avoid unique conflicts)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'PRO')
     AND NOT EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'PERSONAL') THEN
    UPDATE subscription_plans SET tier_code = 'PERSONAL', name = 'Personal' WHERE tier_code = 'PRO';
  ELSIF EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'PRO') THEN
    UPDATE subscription_plans SET is_active = false WHERE tier_code = 'PRO';
  END IF;

  IF EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'TEAM')
     AND NOT EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'TEAMS') THEN
    UPDATE subscription_plans SET tier_code = 'TEAMS', name = 'Teams' WHERE tier_code = 'TEAM';
  ELSIF EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'TEAM') THEN
    UPDATE subscription_plans SET is_active = false WHERE tier_code = 'TEAM';
  END IF;

  IF EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'PLUS')
     AND NOT EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'COMBO') THEN
    UPDATE subscription_plans SET tier_code = 'COMBO', name = 'Combo' WHERE tier_code = 'PLUS';
  ELSIF EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'PLUS') THEN
    UPDATE subscription_plans SET is_active = false WHERE tier_code = 'PLUS';
  END IF;
END $$;

-- Ensure COMBO row exists
INSERT INTO subscription_plans (
  tier_code, name, description, price_per_day_coins, price_vnd, duration_days,
  is_active, is_popular, display_order, features, created_at, updated_at
)
SELECT
  'COMBO',
  'Combo',
  'Gói kết hợp Personal + Teams.',
  15,
  COALESCE((SELECT MAX(price_vnd) FROM subscription_plans), 199000),
  30,
  true,
  false,
  3,
  '["Toàn bộ quyền lợi Personal","Toàn bộ quyền lợi Teams"]',
  NOW(),
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM subscription_plans WHERE tier_code = 'COMBO');

-- Sync existing users.plan_type from legacy names
UPDATE auth.users SET plan_type = 'PERSONAL'
WHERE UPPER(TRIM(plan_type)) IN ('PRO', 'BASIC', 'PREMIUM');

UPDATE auth.users SET plan_type = 'COMBO'
WHERE UPPER(TRIM(plan_type)) IN ('PLUS', 'ENTERPRISE');

UPDATE auth.users SET plan_type = 'TEAMS'
WHERE UPPER(TRIM(plan_type)) = 'TEAM';

UPDATE auth.users SET plan_type = 'FREE'
WHERE plan_type IS NULL OR TRIM(plan_type) = '';
