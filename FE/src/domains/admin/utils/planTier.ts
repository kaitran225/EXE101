/** Canonical product tiers used across admin charts / badges. */
export type PlanTierCode = 'FREE' | 'PERSONAL' | 'COMBO' | 'TEAMS'

const PLAN_COLORS: Record<PlanTierCode, string> = {
  FREE: '#8FC766',
  PERSONAL: '#5CB5F2',
  TEAMS: '#A896F2',
  COMBO: '#F2B05C',
}

const PLAN_I18N_KEYS: Record<PlanTierCode, string> = {
  FREE: 'admin.planFree',
  PERSONAL: 'admin.planPersonal',
  TEAMS: 'admin.planTeams',
  COMBO: 'admin.planCombo',
}

/** Normalize legacy PRO/PLUS/TEAM/... into FREE/PERSONAL/COMBO/TEAMS. */
export function normalizePlanTier(raw: unknown): PlanTierCode {
  const value = String(raw ?? 'FREE').trim().toUpperCase()
  if (value === 'PRO' || value === 'BASIC' || value === 'PREMIUM') return 'PERSONAL'
  if (value === 'PLUS' || value === 'ENTERPRISE') return 'COMBO'
  if (value === 'TEAM' || value === 'TEAMS') return 'TEAMS'
  if (value === 'PERSONAL') return 'PERSONAL'
  if (value === 'COMBO') return 'COMBO'
  if (value === 'FREE') return 'FREE'
  return 'FREE'
}

export function planTierLabelKey(code: PlanTierCode): string {
  return PLAN_I18N_KEYS[code]
}

export function planTierColor(code: PlanTierCode): string {
  return PLAN_COLORS[code]
}

/**
 * Merge API slices that may still use legacy names, then localize labels.
 */
export function mapPlanDistribution(
  rows: { label: string; value: number }[],
  t: (key: string) => string,
): { code: PlanTierCode; label: string; value: number; color: string }[] {
  const merged = new Map<PlanTierCode, number>()
  for (const row of rows ?? []) {
    const code = normalizePlanTier(row.label)
    merged.set(code, (merged.get(code) ?? 0) + Number(row.value ?? 0))
  }

  const order: PlanTierCode[] = ['FREE', 'PERSONAL', 'TEAMS', 'COMBO']
  return order
    .map((code) => ({
      code,
      label: t(planTierLabelKey(code)),
      value: merged.get(code) ?? 0,
      color: planTierColor(code),
    }))
    .filter((item) => item.value > 0)
}

export const PLAN_LEGEND = (t: (key: string) => string) =>
  (['FREE', 'PERSONAL', 'TEAMS', 'COMBO'] as PlanTierCode[]).map((code) => ({
    label: t(planTierLabelKey(code)),
    color: planTierColor(code),
  }))
