package app.together.workflow.payment.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    public record CheckoutResponse(
            Long paymentId,
            String checkoutUrl,
            BigDecimal amount,
            Integer coinsAmount
    ) {
    }

    /**
     * PayOS webhook body. {@code data} is kept as a map so HMAC covers every field
     * PayOS sends (accountNumber, currency, transactionDateTime, …).
     */
    public record PayOsWebhookPayload(
            String code,
            String desc,
            Boolean success,
            String checkoutUrl,
            Map<String, Object> data,
            String signature
    ) {
    }

    public record PaymentConfirmResponse(
            Long paymentId,
            String status,
            String productType,
            String message
    ) {
    }

    public record TransactionResponse(
            Long transactionId,
            Integer amount,
            String type,
            String category,
            String description,
            Instant createdAt
    ) {
    }
}
