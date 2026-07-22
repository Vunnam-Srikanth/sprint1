package com.paypilot.controller;


import com.paypilot.entity.ScheduledPayment;
import com.paypilot.service.ScheduledPaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/**
* Controller class for handling scheduled payment operations.
* This controller provides APIs to:
* 1. Schedule a new payment
* 2. Get all scheduled payments
* 3. Get scheduled payments for a specific user
* 4. Get upcoming scheduled payments
* 5. Get past scheduled payments
* 6. Update a scheduled payment
* 7. Mark a scheduled payment as paid
* 8. Delete a scheduled payment and its related bill records
* Base URL: /api/scheduled-payments
*/

@RestController
@RequestMapping("/api/scheduled-payments")
@CrossOrigin(origins = "http://localhost:4200")
public class ScheduledPaymentController {
    /**
     * Service object used to handle scheduled payment business logic.
     */

    @Autowired
    private ScheduledPaymentService scheduledPaymentService;

    /**
     * Schedules a new payment.
     * Example:
     * POST /api/scheduled-payments
     * @param payment scheduled payment details received from request body
     * @return saved scheduled payment object
     */

    @PostMapping
    public ResponseEntity<ScheduledPayment> schedulePayment(@RequestBody ScheduledPayment payment) {
        ScheduledPayment savedPayment = scheduledPaymentService.schedulePayment(payment);
        return ResponseEntity.ok(savedPayment);
    }

    /**
     * Retrieves all scheduled payments.
     * Example:
     * GET /api/scheduled-payments
     * @return list of all scheduled payments
     */

    @GetMapping
    public ResponseEntity<List<ScheduledPayment>> getAll() {
        return ResponseEntity.ok(scheduledPaymentService.getAllScheduledPayments());
    }

    /**
     * Retrieves all scheduled payments for a specific user.
     * Example:
     * GET /api/scheduled-payments/user/1
     * @param userId ID of the user
     * @return list of scheduled payments for the given user
     */

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<ScheduledPayment>> getByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(scheduledPaymentService.getPaymentsByUserId(userId));
    }

    /**
     * Retrieves upcoming scheduled payments for a specific user.
     * Example:
     * GET /api/scheduled-payments/upcoming/1
     * @param userId ID of the user
     * @return list of upcoming scheduled payments
     */

    @GetMapping("/upcoming/{userId}")
    public ResponseEntity<List<ScheduledPayment>> getUpcomingPayments(@PathVariable Long userId) {
        return ResponseEntity.ok(scheduledPaymentService.getUpcomingPayments(userId));
    }

    /**
     * Retrieves payment history (past scheduled payments) for a specific user.
     * Example:
     * GET /api/scheduled-payments/history/1
     * @param userId ID of the user
     * @return list of past scheduled payments
     */

    @GetMapping("/history/{userId}")
    public ResponseEntity<List<ScheduledPayment>> getPastPayments(@PathVariable Long userId) {
        return ResponseEntity.ok(scheduledPaymentService.getPastPayments(userId));
    }

    /**
     * Updates an existing scheduled payment by ID.
     * Example:
     * PUT /api/scheduled-payments/5
     * @param id ID of the scheduled payment to update
     * @param updated updated scheduled payment details
     * @return updated scheduled payment object
     */

    @PutMapping("/{id}")
    public ResponseEntity<ScheduledPayment> updatePayment(@PathVariable Long id, @RequestBody ScheduledPayment updated) {
        ScheduledPayment payment = scheduledPaymentService.updatePayment(id, updated);
        return ResponseEntity.ok(payment);
    }

    /**
     * Marks a scheduled payment as paid.
     * Logic:
     * 1. Calls service method to mark payment as paid
     * 2. If successful, returns success message
     * 3. If any runtime error occurs, returns a bad request message
     * Example:
     * PUT /api/scheduled-payments/markPaid/5
     * @param id ID of the scheduled payment
     * @return success or error message
     */

    @PutMapping("/markPaid/{id}")
    public ResponseEntity<?> markScheduledPaymentAsPaid(@PathVariable Long id) {
        try {
            scheduledPaymentService.setScheduledPaymentStatusPaid(id);
            return ResponseEntity.ok("Scheduled Payment has been paid.");
        } catch (RuntimeException e) {
          // server logs should have stack; return concise reason here
            return ResponseEntity.badRequest().body("Failed to mark as paid: " + e.getMessage());
        }
    }

    /**
     * Deletes the entire bill and all related payment records
     * using a scheduled payment ID.
     * This operation deletes:
     * 1. All Payment records for the bill
     * 2. All ScheduledPayment records for the bill
     * 3. The Bill itself
     * Example:
     * DELETE /api/scheduled-payments/5
     * @param id ID of the scheduled payment
     * @return no content response if successful,
     *         404 if scheduled payment not found,
     *         500 if deletion fails
     */

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePayment(@PathVariable Long id) {
        ScheduledPayment sp = scheduledPaymentService.getById(id);
        if (sp == null) {
            return ResponseEntity.status(404).body("Scheduled payment not found: id=" + id);
        }
        try {
            // cascades: payments -> scheduled -> bill
            scheduledPaymentService.deletePaymentAndBill(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            return ResponseEntity.status(500).body("Failed to delete bill and related records: " + e.getMessage());
        }
    }
}
 