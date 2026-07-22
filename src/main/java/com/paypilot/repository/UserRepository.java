package com.paypilot.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.paypilot.entity.User;

/**
* UserRepository interface.
* This repository is used to perform database operations
* related to the User entity.
* By extending JpaRepository, Spring Data JPA automatically
* provides built-in methods like:
* - save()
* - findAll()
* - findById()
* - deleteById()
*/
public interface UserRepository extends JpaRepository<User, Long> {
    /**
     * Custom finder method.
     * This method is used to search a user by email.
     * Spring Data JPA automatically creates the query
     * based on the method name.
     * @param email user email
     * @return Optional<User> object
     */
    Optional<User> findByEmail(String email);

}


 