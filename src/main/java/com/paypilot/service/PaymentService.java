package com.paypilot.service;

import com.paypilot.entity.Payment;
import com.paypilot.entity.ScheduledPayment;
import com.paypilot.repository.PaymentRepository;
import com.paypilot.repository.ScheduledPaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;


/**
* PaymentService class.
* This service handles payment-related business logic.
*/

@Service
public class PaymentService {

   /**
     * PaymentRepository object is injected here.
     * It is used for payment database operations.
     */
    @Autowired
    private PaymentRepository repo;

   /**
     * ScheduledPaymentRepository object is injected here.
     * It is used to update scheduled payment status.
     */

    @Autowired
    private ScheduledPaymentRepository scheduledPaymentRepository;

   /**
     * Add payment method.
     * This method saves payment in the database
     * and marks related scheduled payments as paid.
     * @param payment payment object
     * @return saved payment object
     */

    public Payment addPayment(Payment payment) {
        Payment savedPayment = repo.save(payment);
        List<ScheduledPayment> scheduledPayments = scheduledPaymentRepository.findByUserId(payment.getUserId());
        for (ScheduledPayment scheduledPayment : scheduledPayments) {
            if (scheduledPayment.getBillId().equals(payment.getBillId())) {
                scheduledPayment.setIsPaid(true);
               scheduledPaymentRepository.save(scheduledPayment);
            }
        }
        return savedPayment;
    }

    /**
     * Get all payments method.
     * @return list of all payments
     */

    public List<Payment> getAllPayments() {
        return repo.findAll();
    }

    /**
     * Get payments by user ID method.
     * @param userId user ID
     * @return list of payments
     */

    public List<Payment> getPaymentsByUserId(Long userId) {
        return repo.findByUserIdOrderByScheduledDateAsc(userId);
    }

    /**
     * Update payment method.
     * @param id payment ID
     * @param payment updated payment object
     * @return updated payment object
     */

    public Payment updatePayment(Long id, Payment payment) {
        Payment existingPayment = repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Payment not found"));
        existingPayment.setAmount(payment.getAmount());
        existingPayment.setMethod(payment.getMethod());
        existingPayment.setScheduledDate(payment.getScheduledDate());
        return repo.save(existingPayment);
    }


    /**
     * Delete payment method.
     * @param id payment ID
     */

    public void deletePayment(Long id) {
        if (!repo.existsById(id)) {
            throw new RuntimeException("Payment not found with id: " + id);
        }
        repo.deleteById(id);
    }
}
 