package com.paypilot.service;

import com.paypilot.entity.AccountTransaction;
import com.paypilot.entity.User;
import com.paypilot.repository.AccountTransactionRepository;
import com.paypilot.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AccountService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AccountTransactionRepository transactionRepository;

    public BigDecimal getBalance(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return user.getAccountBalance() != null ? user.getAccountBalance() : BigDecimal.ZERO;
    }

    public List<AccountTransaction> getTransactions(Long userId) {
        return transactionRepository.findByUserIdOrderByCreatedDateDesc(userId);
    }

    /** Total DEBIT amount for the current calendar month. */
    public BigDecimal getPaidThisMonth(Long userId) {
        BigDecimal total = BigDecimal.ZERO;
        int nowMonth = java.time.LocalDate.now().getMonthValue();
        int nowYear = java.time.LocalDate.now().getYear();
        for (AccountTransaction t : transactionRepository.findByUserIdOrderByCreatedDateDesc(userId)) {
            if ("DEBIT".equals(t.getTransactionType()) && t.getCreatedDate() != null) {
                if (t.getCreatedDate().getMonthValue() == nowMonth
                        && t.getCreatedDate().getYear() == nowYear) {
                    total = total.add(t.getAmount());
                }
            }
        }
        return total;
    }

    /**
     * Processes a bill payment: validates sufficient balance, deducts the amount,
     * records an AccountTransaction, and never allows a negative balance.
     */
    @Transactional
    public Map<String, Object> processPayment(Long userId, BigDecimal amount, String description) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Invalid payment amount");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        BigDecimal currentBalance = user.getAccountBalance() != null
                ? user.getAccountBalance() : BigDecimal.ZERO;

        if (currentBalance.compareTo(amount) < 0) {
            throw new RuntimeException("Insufficient Account Balance");
        }

        BigDecimal newBalance = currentBalance.subtract(amount);

        AccountTransaction txn = new AccountTransaction();
        txn.setUserId(userId);
        txn.setAmount(amount);
        txn.setTransactionType("DEBIT");
        txn.setBalanceBefore(currentBalance);
        txn.setBalanceAfter(newBalance);
        txn.setDescription(description != null ? description : "Bill payment");
        txn.setCreatedDate(LocalDateTime.now());
        transactionRepository.save(txn);

        user.setAccountBalance(newBalance);
        userRepository.save(user);

        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("balanceBefore", currentBalance);
        result.put("balanceAfter", newBalance);
        result.put("amount", amount);
        result.put("transactionId", txn.getTransactionId());
        return result;
    }
}
