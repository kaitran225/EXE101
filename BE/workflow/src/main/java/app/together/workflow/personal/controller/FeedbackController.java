package app.together.workflow.personal.controller;

import app.together.common.shared.dto.ApiResponse;
import app.together.common.shared.util.SecurityUtils;
import app.together.workflow.personal.dto.FeedbackDtos.FeedbackResponse;
import app.together.workflow.personal.dto.FeedbackDtos.SubmitFeedbackRequest;
import app.together.workflow.personal.service.FeedbackService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/workflow/personal/feedback")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackService feedbackService;

    @PostMapping
    public ApiResponse<FeedbackResponse> submit(@RequestBody SubmitFeedbackRequest request) {
        String userSso = SecurityUtils.requireCurrentUserSso();
        return ApiResponse.ok(feedbackService.submit(userSso, request));
    }

    @GetMapping("/mine")
    public ApiResponse<List<FeedbackResponse>> listMine() {
        String userSso = SecurityUtils.requireCurrentUserSso();
        return ApiResponse.ok(feedbackService.listMine(userSso));
    }
}
