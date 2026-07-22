package com.paypilot.service;

import com.paypilot.entity.Bill;
import com.paypilot.entity.Frequency;
import com.paypilot.entity.Payment;
import com.paypilot.entity.ScheduledPayment;
import com.paypilot.repository.ScheduledPaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

/**
* Service class for managing scheduled payments.
* This class handles:
* 1. Creating and saving scheduled payments
* 2. Fetching scheduled payments by different conditions
* 3. Marking scheduled payments as paid
* 4. Creating next scheduled payment for recurring bills
* 5. Updating and deleting scheduled payments
* 6. Deleting a bill and all its related payment records
* It works with:
* - ScheduledPaymentRepository for scheduled payment database operations
* - PaymentService for recording completed payments
* - BillService for accessing and updating bill information
*/

@Service
public class ScheduledPaymentService {

   /**
     * Repository used for all scheduled payment database operations.
     */

    @Autowired
    private ScheduledPaymentRepository scheduledPaymentRepository;
    /**
     * Service used to save payment history when a scheduled payment is marked as paid.
     */
    @Autowired
    private PaymentService paymentService;
    /**
     * Service used to get and update bill details.
     */
    @Autowired
    private BillService billService;
    // -------------------------
    // Basic CRUD / Queries
    // -------------------------

    /**
     * Saves a new scheduled payment into the database.
     * @param payment scheduled payment object to save
     * @return saved scheduled payment object
     */

    public ScheduledPayment schedulePayment(ScheduledPayment payment) {
        return scheduledPaymentRepository.save(payment);
    }

    /**
     * Retrieves all scheduled payments from the database.
     * @return list of all scheduled payments
     */

    public List<ScheduledPayment> getAllScheduledPayments() {
        return scheduledPaymentRepository.findAll();
    }

    /**
     * Retrieves all scheduled payments for a specific user.
     * @param userId ID of the user
     * @return list of scheduled payments for the user
     */

    public List<ScheduledPayment> getPaymentsByUserId(Long userId) {
        return scheduledPaymentRepository.getPaymentsByUserSorted(userId);
    }

   /**
     * Retrieves upcoming scheduled payments for a specific user.
     * @param userId ID of the user
     * @return list of upcoming scheduled payments
     */

    public List<ScheduledPayment> getUpcomingPayments(Long userId) {
        return scheduledPaymentRepository.getUpcomingPayments(userId);
    }

    /**
     * Retrieves past scheduled payments for a specific user.
     * @param userId ID of the user
     * @return list of past scheduled payments
     */

    public List<ScheduledPayment> getPastPayments(Long userId) {
        return scheduledPaymentRepository.getPastPayments(userId);
   }

    /**
     * Retrieves a scheduled payment by its ID.
     * @param id scheduled payment ID
     * @return scheduled payment object if found, otherwise null
     */
    public ScheduledPayment getById(Long id) {
        return scheduledPaymentRepository.findById(id).orElse(null);
    }

   // -------------------------
    // Business logic
    // -------------------------

   /**
     * Creates a scheduled payment automatically from a bill
     * when auto-pay is enabled.
     * Logic:
     * 1. Check if bill is null
     * 2. If auto-pay is enabled, create a ScheduledPayment object
     * 3. Save it in the database
     * 4. If auto-pay is not enabled, do nothing
     * @param bill bill object from which scheduled payment is created
     */

    public void createScheduledPaymentFromBill(Bill bill) {
        if (bill == null) {
            return;
        }

        if (bill.isAutoPayEnabled()) {
            ScheduledPayment sp = new ScheduledPayment(
                    bill.getUserId(),
                    bill.getId(),
                    bill.getAmount(),
                    bill.getDueDate(),
                    bill.getPaymentMethod()
            );
            schedulePayment(sp);
        }
        // else: do nothing (manual pay)
    }

   /**
     * Creates a Payment object from an existing ScheduledPayment.
     * This is mainly used when a scheduled payment is marked as paid.
     * @param id scheduled payment ID
     * @return Payment object created from scheduled payment data
     * @throws RuntimeException if scheduled payment is not found
     */
    public Payment getPaymentFromScheduledPayment(Long id) {
        ScheduledPayment sp = scheduledPaymentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Scheduled payment not found with id " + id));
        return new Payment(
                sp.getBillId(),
                sp.getUserId(),
                sp.getAmount(),
                sp.getPaymentMethod(),
                LocalDate.now()
        );
    }

   /**
     * Marks a scheduled payment as paid.
     * Steps:
     * 1. Find the scheduled payment by its ID
     * 2. Create a Payment record with today's date
     * 3. Save the Payment record
     * 4. Mark the scheduled payment as paid
     * 5. Save the updated scheduled payment
     * 6. Check whether the related bill is recurring
     * 7. If recurring, compute the next due date
     * 8. Update the bill's next due date
     * 9. Create and save the next scheduled payment
     * Transactional annotation ensures all operations complete together.
     * @param id scheduled payment ID
     * @throws RuntimeException if scheduled payment is not found
     */

    @Transactional
    public void setScheduledPaymentStatusPaid(Long id) {
        ScheduledPayment sp = scheduledPaymentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Scheduled payment not found with id " + id));
        // (1) Add a Payment record for today
        Payment payment = new Payment(
                sp.getBillId(),
                sp.getUserId(),
                sp.getAmount(),
                sp.getPaymentMethod(),
                LocalDate.now()
        );
        paymentService.addPayment(payment);

        // (2) Mark this scheduled payment as paid
        sp.setIsPaid(true);
        scheduledPaymentRepository.save(sp);
        // (3) Schedule next one if the bill is recurring
        Bill bill = billService.getBillById(sp.getBillId());
        if (bill == null) {
            return;
        }
        Frequency freq = bill.getFrequency();
        if (freq == null || freq == Frequency.ONCE) {
            // one-time bill -> nothing more to schedule
            return;
        }

        // Compute the next due date from bill.nextDueDate if present, otherwise from this schedule date
        LocalDate base = (bill.getNextDueDate() != null) ? bill.getNextDueDate() : sp.getScheduledDate();
        LocalDate nextDate = computeNextDate(base, freq);

       // persist updated next due date on the bill
        bill.setNextDueDate(nextDate);
        billService.addBill(bill);
        // create and persist the next schedule
        ScheduledPayment next = new ScheduledPayment(
                sp.getUserId(),
                sp.getBillId(),
                sp.getAmount(),
                nextDate,
                sp.getPaymentMethod()
        );
        scheduledPaymentRepository.save(next);
    }

    /**
     * Helper method to calculate the next due date
     * based on the bill frequency.
     * Frequency options:
     * - WEEKLY  -> add 1 week
     * - MONTHLY -> add 1 month
     * - YEARLY  -> add 1 year
     * - ONCE or unknown -> return base date unchanged
     * @param base base date from which next date is calculated
     * @param freq bill frequency
     * @return calculated next due date
     */

    private LocalDate computeNextDate(LocalDate base, Frequency freq) {
        switch (freq) {
            case WEEKLY:
                return base.plusWeeks(1);
            case MONTHLY:
                return base.plusMonths(1);
            case YEARLY:
                return base.plusYears(1);
            default:
                return base;
       }
    }

    /**
     * Updates an existing scheduled payment.
     * Steps:
     * 1. Find existing scheduled payment by ID
     * 2. Update bill ID, amount, payment method, and scheduled date
     * 3. Save the updated record
     * @param id scheduled payment ID
     * @param updated scheduled payment object containing new values
     * @return updated scheduled payment object
     * @throws RuntimeException if scheduled payment is not found
     */

    public ScheduledPayment updatePayment(Long id, ScheduledPayment updated) {
        return scheduledPaymentRepository.findById(id).map(existing -> {
            existing.setBillId(updated.getBillId());
            existing.setAmount(updated.getAmount());
            existing.setPaymentMethod(updated.getPaymentMethod());
            existing.setScheduledDate(updated.getScheduledDate());
            return scheduledPaymentRepository.save(existing);
        }).orElseThrow(() -> new RuntimeException("Scheduled payment not found with id " + id));
    }

    /**
     * Deletes only the scheduled payment record by ID.
     * @param id scheduled payment ID
     */

    public void deletePayment(Long id) {
        scheduledPaymentRepository.deleteById(id);
    }

    /**
     * Deletes the entire bill and all related records
     * using a scheduled payment ID.
     * This includes:
     * 1. All Payment records linked to the bill
     * 2. All ScheduledPayment records linked to the bill
     * 3. The Bill itself
     * Steps:
     * 1. Find the scheduled payment by ID
     * 2. Get the bill ID from it
     * 3. Delete the complete bill data using BillService
     * Transactional annotation ensures all delete operations
     * happen together.
     * @param id scheduled payment ID
     * @throws RuntimeException if scheduled payment is not found
     */

    @Transactional
    public void deletePaymentAndBill(Long id) {
        ScheduledPayment sp = getById(id);
        if (sp == null) {
            throw new RuntimeException("Scheduled payment not found with id " + id);
        }
        billService.deleteBillById(sp.getBillId());
    }
}
 