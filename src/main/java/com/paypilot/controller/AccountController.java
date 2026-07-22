package com.paypilot.controller;

import com.paypilot.entity.AccountTransaction;
import com.paypilot.service.AccountService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:4200")
public class AccountController {

    @Autowired
    private AccountService accountService;

    /** Current balance for a user. */
    @GetMapping("/users/balance/{userId}")
    public ResponseEntity<?> getBalance(@PathVariable Long userId) {
        try {
            BigDecimal balance = accountService.getBalance(userId);
            return ResponseEntity.ok(Map.of("userId", userId, "balance", balance));
        } catch (RuntimeException e) {
            return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
        }
    }

    /** Transaction history for a user. */
    @GetMapping("/transactions/user/{userId}")
    public ResponseEntity<List<AccountTransaction>> getTransactions(@PathVariable Long userId) {
        return ResponseEntity.ok(accountService.getTransactions(userId));
    }

    /** Process a bill payment: deduct balance, record transaction. */
    @PostMapping("/payments/process")
    public ResponseEntity<?> processPayment(@RequestBody Map<String, Object> body) {
        try {
            Long userId = Long.valueOf(body.get("userId").toString());
            BigDecimal amount = new BigDecimal(body.get("amount").toString());
            String description = body.get("description") != null ? body.get("description").toString() : null;

            Map<String, Object> result = accountService.processPayment(userId, amount, description);
            return ResponseEntity.ok(result);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
