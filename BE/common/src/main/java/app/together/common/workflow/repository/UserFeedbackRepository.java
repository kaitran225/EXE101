package app.together.common.workflow.repository;

import app.together.common.workflow.entity.UserFeedback;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserFeedbackRepository extends JpaRepository<UserFeedback, Long> {

    List<UserFeedback> findAllByOrderByCreatedAtDesc();

    List<UserFeedback> findByStatusOrderByCreatedAtDesc(String status);

    List<UserFeedback> findByUserSsoOrderByCreatedAtDesc(String userSso);
}
