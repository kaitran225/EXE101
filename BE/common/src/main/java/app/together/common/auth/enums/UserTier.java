package app.together.common.auth.enums;

/**
 * Product / billing tier for entitlements and {@link app.together.common.shared.security.PermissionRule}.
 * Persisted in {@code users.plan_type} and JWT claims {@code user_tier} / {@code plan_type}.
 * <p>
 * Canonical values: {@code FREE}, {@code PERSONAL}, {@code COMBO}, {@code TEAMS}.
 */
public enum UserTier {

    FREE,
    PERSONAL,
    COMBO,
    TEAMS;

    /**
     * Resolves tier from JWT or DB string. Blank → {@link #FREE}.
     * Accepts canonical names and legacy aliases ({@code PRO}/{@code PLUS}/{@code TEAM}/{@code ENTERPRISE}).
     */
    public static UserTier parse(String raw) {
        if (raw == null || raw.isBlank()) {
            return FREE;
        }
        String s = raw.trim().toUpperCase();
        try {
            return UserTier.valueOf(s);
        } catch (IllegalArgumentException ignored) {
            return switch (s) {
                case "PRO", "BASIC", "PREMIUM" -> PERSONAL;
                case "PLUS", "ENTERPRISE" -> COMBO;
                case "TEAM" -> TEAMS;
                default -> FREE;
            };
        }
    }

    /** Canonical DB / JWT string for this tier. */
    public String code() {
        return name();
    }
}
