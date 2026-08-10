package app.together.workflow.personal.dto;

import java.time.Instant;

public final class FeedbackDtos {

    private FeedbackDtos() {
    }

    public record SubmitFeedbackRequest(
            Integer rating,
            String category,
            String message) {
    }

    public record UpdateFeedbackStatusRequest(String status) {
    }

    public record FeedbackResponse(
            Long feedbackId,
            String userSso,
            String username,
            String email,
            Integer rating,
            String category,
            String message,
            String status,
            Instant createdAt,
            Instant updatedAt) {
    }
}
