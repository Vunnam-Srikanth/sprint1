package com.paypilot.repository;

import com.paypilot.entity.ScheduledPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

/**
* ScheduledPaymentRepository interface.
* This repository handles database operations for ScheduledPayment entity.
* It provides methods to:
* 1. Find payments by user ID
* 2. Find payments by scheduled date
* 3. Delete payments by bill ID
* 4. Get upcoming payments
* 5. Get past payments
* 6. Get sorted payments for a user
* 7. Get overdue and upcoming count
* 8. Delete one scheduled payment row using multiple fields
*/

public interface ScheduledPaymentRepository extends JpaRepository<ScheduledPayment, Long> {

   /**
     * Find scheduled payments by user ID.
     * @param userId user ID
     * @return list of scheduled payments for the given user
     */

    List<ScheduledPayment> findByUserId(Long userId);

   /**
     * Find scheduled payments by scheduled date.
     * @param scheduledDate scheduled payment date
     * @return list of scheduled payments for the given date
     */

    List<ScheduledPayment> findByScheduledDate(LocalDate scheduledDate);

    /**
     * Delete scheduled payments by bill ID.
     * @param billId bill ID
     */
    void deleteByBillId(Long billId);

   /**
     * Get upcoming scheduled payments for a user.
     * This query returns only unpaid payments whose date is after today.
     * @param userId user ID
     * @return list of upcoming scheduled payments
     */

    @Query("""
           SELECT sp
           FROM ScheduledPayment sp
           WHERE sp.userId = :userId
             AND sp.isPaid = false
             AND sp.scheduledDate > CURRENT_DATE
           ORDER BY sp.scheduledDate
           """)
    List<ScheduledPayment> getUpcomingPayments(@Param("userId") Long userId);

   /**
     * Get past scheduled payments for a user.
     * This query returns payments that are already paid
     * or payments whose scheduled date is before today.
     * @param userId user ID
     * @return list of past scheduled payments
     */

    @Query("""
           SELECT sp
           FROM ScheduledPayment sp
           WHERE sp.userId = :userId
             AND (sp.scheduledDate < CURRENT_DATE OR sp.isPaid = true)
           ORDER BY sp.isPaid ASC, sp.scheduledDate ASC
           """)

    List<ScheduledPayment> getPastPayments(@Param("userId") Long userId);

   /**
     * Get all scheduled payments for a user in sorted order.
     * Unpaid payments appear first, then sorting is done by scheduled date.
     * @param userId user ID
     * @return list of sorted scheduled payments
     */

    @Query("""
           SELECT sp
           FROM ScheduledPayment sp
           WHERE sp.userId = :userId
           ORDER BY sp.isPaid ASC, sp.scheduledDate ASC
           """)
    List<ScheduledPayment> getPaymentsByUserSorted(@Param("userId") Long userId);

   /**
     * Get overdue and upcoming payment counts for a user.
     * This query returns:
     * 1. count of overdue unpaid payments
     * 2. count of upcoming unpaid payments between today and reminder date
     * @param userId user ID
     * @param reminderDate reminder date
     * @return array containing overdue count and upcoming count
     */

    @Query("""
           SELECT
             SUM(CASE WHEN sp.isPaid = false AND sp.scheduledDate < CURRENT_DATE THEN 1 ELSE 0 END),
             SUM(CASE WHEN sp.isPaid = false AND sp.scheduledDate BETWEEN CURRENT_DATE AND :reminderDate THEN 1 ELSE 0 END)
           FROM ScheduledPayment sp
           WHERE sp.userId = :userId
           """)
    Object[] getOverdueAndUpcomingCounts(@Param("userId") Long userId,
                                         @Param("reminderDate") LocalDate reminderDate);

   /**
     * Delete exactly one scheduled payment row using bill ID, amount,
     * payment method, and scheduled date.
     * @param billId bill ID
     * @param amount payment amount
     * @param paymentMethod payment method
     * @param scheduledDate scheduled date
     * @return number of rows deleted
     */

   @Modifying
    @Transactional
    int deleteByBillIdAndAmountAndPaymentMethodAndScheduledDate(
           Long billId,
            Double amount,
            String paymentMethod,
            LocalDate scheduledDate

    );
}
 