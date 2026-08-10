package app.together.common.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ApplyReferralRequest(
        @NotBlank(message = "Referral code is required")
        @Size(max = 32)
        String code
) {
}
