package com.paypilot.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.paypilot.entity.PasswordResetToken;
/**
* TokenRepository interface.
* This repository is used to perform database operations
* related to PasswordResetToken entity.
* It extends JpaRepository, so Spring Data JPA automatically
* provides basic database methods like save(), findAll(), findById(), deleteById(), etc.
*/

public interface TokenRepository extends JpaRepository<PasswordResetToken, Long> {
    /**
     * Custom finder method.
     * This method is used to get all password reset tokens
     * for a particular user using userId.
     * Spring Data JPA automatically creates the query
     * based on the method name.
     * @param userId id of the user
     * @return list of PasswordResetToken objects for that user
     */
    List<PasswordResetToken> findByUserId(Long userId);

}


 