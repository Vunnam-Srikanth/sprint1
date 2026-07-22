package com.paypilot.entity;

import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "scheduled_payments")

public class ScheduledPayment {

    // Primary key
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)

    private Long id;
    // Stores user ID
    private Long userId;
    // Stores bill ID
    private Long billId;
    // Stores payment amount
    private Double amount;
    // Stores scheduled payment date
    @Column(name = "payment_date")
    private LocalDate scheduledDate;
    // Stores payment method, default is UPI
    private String paymentMethod = String.valueOf(PaymentMethod.UPI);
    // Stores payment status
    @Column(nullable = false, columnDefinition = "CHAR(1) DEFAULT 'N'")
    @Convert(converter = BooleanToYNConverter.class)
    private Boolean isPaid = false;
    // Default constructor
    public ScheduledPayment() {
    }

    // Parameterized constructor
    public ScheduledPayment(Long userId, Long billId, Double amount, LocalDate scheduledDate, String paymentMethod) {
        this.userId = userId;
        this.billId = billId;
        this.amount = amount;
        this.scheduledDate = scheduledDate;
        this.paymentMethod = paymentMethod;
        this.isPaid = false;
    }

    // Getter for isPaid
    public Boolean getIsPaid() {
        return isPaid;
    }

    // Setter for isPaid
    public void setIsPaid(Boolean status) {
        this.isPaid = status;
    }

   // Getter for id
    public Long getId() {
        return id;
    }

    // Setter for id
    public void setId(Long id) {
        this.id = id;
    }

    // Getter for userId
    public Long getUserId() {
        return userId;
    }

    // Setter for userId
    public void setUserId(Long userId) {
        this.userId = userId;
    }

    // Getter for billId
    public Long getBillId() {
        return billId;
    }

    // Setter for billId
    public void setBillId(Long billId) {
        this.billId = billId;
    }

    // Getter for amount
    public Double getAmount() {
        return amount;
    }

    // Setter for amount
    public void setAmount(Double amount) {
        this.amount = amount;
    }

    // Getter for scheduledDate
    public LocalDate getScheduledDate() {
        return scheduledDate;
    }

    // Setter for scheduledDate
    public void setScheduledDate(LocalDate scheduledDate) {
        this.scheduledDate = scheduledDate;
    }

    // Getter for paymentMethod
    public String getPaymentMethod() {
        return paymentMethod;
    }

    // Setter for paymentMethod
    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;

    }

}

 