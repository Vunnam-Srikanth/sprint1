package com.paypilot.controller;

import com.paypilot.entity.Payment;
import com.paypilot.service.PaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;


/**
* PaymentController class.
* This controller handles payment related API requests.
* It provides methods to:
* 1. Add payment
* 2. Get all payments
* 3. Get payments by user ID
* 4. Update payment
* 5. Delete payment
*/

@RestController
@RequestMapping("/api/payments")
@CrossOrigin(origins = "http://localhost:4200")
public class PaymentController {

   /**
     * PaymentService object is injected here.
     * It is used to perform payment business logic.
     */

    @Autowired
    private PaymentService service;

    /**
     * Add payment API.
     * This method receives payment details from request body
     * and sends them to service layer for saving.
     * @param payment payment object
     * @return saved payment object
     */

    @PostMapping
    public Payment add(@RequestBody Payment payment) {
        return service.addPayment(payment);
    }

    /**
     * Get all payments API.
     * This method returns all payments from the database.
     * @return list of all payments
     */

    @GetMapping
    public List<Payment> getAll() {
        return service.getAllPayments();
    }

    /**
     * Get payments by user ID API.
     * This method returns all payments of a specific user.
     * @param userId user ID
     * @return list of payments for the given user
     */

    @GetMapping("/user/{userId}")
    public List<Payment> getByUser(@PathVariable Long userId) {
        return service.getPaymentsByUserId(userId);
    }


    /**
     * Update payment API.
     * This method updates payment details by ID.
     * @param id payment ID
     * @param payment updated payment object
     * @return updated payment object
     */

    @PutMapping("/{id}")
    public Payment update(@PathVariable Long id, @RequestBody Payment payment) {
        return service.updatePayment(id, payment);
    }

    /**
     * Delete payment API.
     * This method deletes payment by ID.
     * @param id payment ID
     * @return success message
     */

    @DeleteMapping("/{id}")
    public String deletePayment(@PathVariable Long id) {
        service.deletePayment(id);
        return "Payment deleted successfully";

    }

}


 