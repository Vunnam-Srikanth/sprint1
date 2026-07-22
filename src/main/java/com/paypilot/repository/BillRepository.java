package com.paypilot.repository;

import com.paypilot.entity.Bill;

import com.paypilot.entity.Category;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
/** Repository interface for Bill database operations. */
public interface BillRepository extends JpaRepository<Bill, Long> {

    /** Finds bills by category. */
    List<Bill> findByCategory(Category category);

    /** Finds bills by user id. */
    List<Bill> findByUserId(Long userId);

    /** Finds bills by user id and category. */
    List<Bill> findByUserIdAndCategory(Long userId, Category category);

}
 