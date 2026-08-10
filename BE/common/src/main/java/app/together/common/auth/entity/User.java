package app.together.common.auth.entity;

import app.together.common.shared.persistence.BaseAuditEntity;

import app.together.common.auth.enums.SystemRole;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "users", schema = "auth")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class User extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    @EqualsAndHashCode.Include
    Long userId;

    @Column(name = "user_sso", unique = true, nullable = false)
    String userSso;

    @Column(nullable = false, unique = true)
    String email;

    @JsonIgnore
    @Column(name = "password_hash")
    String passwordHash;

    @Column(name = "full_name")
    String fullName;

    @Column(name = "avatar_url", columnDefinition = "TEXT")
    String avatarUrl;

    @Column(name = "plan_type")
    String planType;

    @Column(name = "plan_expires_at")
    Instant planExpiresAt;

    /** Shareable invite code — unique per user. */
    @Column(name = "referral_code", unique = true, nullable = false, length = 32)
    String referralCode;

    /** User who invited this account (nullable). */
    @Column(name = "referred_by_user_id")
    Long referredByUserId;

    /** Google first-login: show enter-referral popup until applied or dismissed. */
    @Column(name = "referral_prompt_pending", nullable = false)
    Boolean referralPromptPending;

    @Column(name = "referral_applied_at")
    Instant referralAppliedAt;

    @Column(name = "exp")
    Integer exp;

    @Column(name = "level")
    Integer level;

    @Column(name = "streak")
    Integer streak;

    @Column(name = "longest_streak")
    Integer longestStreak;

    @Column(name = "last_active_date")
    LocalDate lastActiveDate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metadata", columnDefinition = "jsonb")
    String metadata;

    @Column(name = "status")
    String status;

    @Column(name = "email_verified", nullable = false)
    Boolean emailVerified;

    @Enumerated(EnumType.STRING)
    @Column(name = "system_role", nullable = false, length = 32)
    SystemRole systemRole;

    /** Kept for backward compatibility with DB column and legacy JWT claim {@code is_admin}. */
    @Column(name = "is_admin")
    Boolean isAdmin;

    @PrePersist
    @PreUpdate
    void syncLegacyAdminFlag() {
        if (emailVerified == null) {
            emailVerified = false;
        }
        if (systemRole == null) {
            systemRole = SystemRole.USER;
        }
        if (referralPromptPending == null) {
            referralPromptPending = false;
        }
        isAdmin = systemRole == SystemRole.ADMIN;
    }
}
