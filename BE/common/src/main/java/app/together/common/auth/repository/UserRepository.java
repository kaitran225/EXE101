package app.together.common.auth.repository;

import app.together.common.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUserSso(String userSso);

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByReferralCodeIgnoreCase(String referralCode);

    boolean existsByReferralCodeIgnoreCase(String referralCode);

    @Query("""
            SELECT u FROM User u
            WHERE LOWER(u.userSso) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(u.fullName, '')) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(u.email, '')) LIKE LOWER(CONCAT('%', :q, '%'))
            ORDER BY u.createdAt DESC
            """)
    List<User> searchByNameSsoOrEmail(@Param("q") String q);
}
