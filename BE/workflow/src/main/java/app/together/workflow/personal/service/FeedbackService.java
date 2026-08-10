package app.together.workflow.personal.service;

import app.together.common.auth.entity.User;
import app.together.common.auth.repository.UserRepository;
import app.together.common.shared.exception.BadRequestException;
import app.together.common.shared.exception.ResourceNotFoundException;
import app.together.common.shared.security.Permission;
import app.together.common.shared.security.PermissionCheckService;
import app.together.common.workflow.entity.UserFeedback;
import app.together.common.workflow.repository.UserFeedbackRepository;
import app.together.workflow.personal.dto.FeedbackDtos.FeedbackResponse;
import app.together.workflow.personal.dto.FeedbackDtos.SubmitFeedbackRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class FeedbackService {

    private static final Set<String> CATEGORIES = Set.of("BUG", "FEATURE", "UX", "OTHER");
    private static final Set<String> STATUSES = Set.of("NEW", "REVIEWED", "RESOLVED");

    private final UserFeedbackRepository userFeedbackRepository;
    private final UserRepository userRepository;
    private final PermissionCheckService permissionCheckService;

    public FeedbackResponse submit(String userSso, SubmitFeedbackRequest request) {
        if (request == null) {
            throw new BadRequestException("Feedback request is required.");
        }
        if (request.rating() == null || request.rating() < 1 || request.rating() > 5) {
            throw new BadRequestException("Rating must be between 1 and 5.");
        }
        String category = normalizeCategory(request.category());
        String message = request.message() == null ? "" : request.message().trim();
        if (message.isBlank()) {
            throw new BadRequestException("Message cannot be empty.");
        }

        UserFeedback entity = UserFeedback.builder()
                .userSso(userSso)
                .rating(request.rating())
                .category(category)
                .message(message)
                .status("NEW")
                .build();
        entity.setCreatedBy(userSso);
        entity.setUpdatedBy(userSso);
        return toResponse(userFeedbackRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> listMine(String userSso) {
        return userFeedbackRepository.findByUserSsoOrderByCreatedAtDesc(userSso).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> listForAdmin(String status) {
        permissionCheckService.requireSystemPermission(Permission.PLATFORM_AUDIT_READ);
        String filter = status == null || status.isBlank() || "all".equalsIgnoreCase(status)
                ? null
                : normalizeStatus(status);
        List<UserFeedback> rows = filter == null
                ? userFeedbackRepository.findAllByOrderByCreatedAtDesc()
                : userFeedbackRepository.findByStatusOrderByCreatedAtDesc(filter);
        return rows.stream().map(this::toResponse).toList();
    }

    public FeedbackResponse updateStatus(Long feedbackId, String status, String adminSso) {
        permissionCheckService.requireSystemPermission(Permission.ORG_ADMIN_ACTIONS);
        String next = normalizeStatus(status);
        UserFeedback entity = userFeedbackRepository.findById(feedbackId)
                .orElseThrow(() -> new ResourceNotFoundException("UserFeedback", feedbackId));
        entity.setStatus(next);
        entity.setUpdatedBy(adminSso);
        return toResponse(userFeedbackRepository.save(entity));
    }

    private String normalizeCategory(String category) {
        if (category == null || category.isBlank()) {
            throw new BadRequestException("Category is required.");
        }
        String value = category.trim().toUpperCase(Locale.ROOT);
        if (!CATEGORIES.contains(value)) {
            throw new BadRequestException("Invalid category: " + category);
        }
        return value;
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new BadRequestException("Status is required.");
        }
        String value = status.trim().toUpperCase(Locale.ROOT);
        if (!STATUSES.contains(value)) {
            throw new BadRequestException("Invalid status: " + status);
        }
        return value;
    }

    private FeedbackResponse toResponse(UserFeedback entity) {
        User user = userRepository.findByUserSso(entity.getUserSso()).orElse(null);
        String username = user != null && user.getFullName() != null && !user.getFullName().isBlank()
                ? user.getFullName()
                : entity.getUserSso();
        String email = user != null ? user.getEmail() : null;
        return new FeedbackResponse(
                entity.getFeedbackId(),
                entity.getUserSso(),
                username,
                email,
                entity.getRating(),
                entity.getCategory(),
                entity.getMessage(),
                entity.getStatus(),
                entity.getCreatedAt(),
                entity.getUpdatedAt());
    }
}
