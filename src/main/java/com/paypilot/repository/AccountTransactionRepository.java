package com.paypilot.repository;

import com.paypilot.entity.AccountTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface AccountTransactionRepository extends JpaRepository<AccountTransaction, Long> {

    @Query("SELECT t FROM AccountTransaction t WHERE t.userId = :userId ORDER BY t.createdDate DESC")
    List<AccountTransaction> findByUserIdOrderByCreatedDateDesc(@Param("userId") Long userId);
}
