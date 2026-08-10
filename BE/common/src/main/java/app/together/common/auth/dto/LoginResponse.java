package app.together.common.auth.dto;

public record LoginResponse(
        String accessToken,
        String refreshToken,
        /** True when this Google/login call just created the account. */
        Boolean isNewUser
) {
    public LoginResponse(String accessToken, String refreshToken) {
        this(accessToken, refreshToken, false);
    }
}
