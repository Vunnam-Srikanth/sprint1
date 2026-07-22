package com.paypilot.entity;


import jakarta.persistence.*;
import java.time.LocalDate;

/**
* Payment entity class.
* <p>This class represents a payment record stored in the database.
* Each object of this class maps to one row in the {@code payments} table.
* <p>The class stores:
* <ul>
*   <li>payment id</li>
*   <li>bill id</li>
*   <li>user id</li>
*   <li>payment amount</li>
*   <li>payment method</li>
*   <li>scheduled payment date</li>
* </ul>
*/

@Entity
@Table(name = "payments")

public class Payment {
    /**
     * Unique identifier for the payment.
     */

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)

    private Long id;

    /**
     * Stores the ID of the related bill.
     */

    private Long billId;

    /**
     * Stores the ID of the user who made or scheduled the payment.
     */

    private Long userId;

    /**
     * Stores the payment amount.
     */

    @Column(columnDefinition = "NUMBER")
    private Double amount;
    /**
     * Stores the payment method used for the transaction.
     */
    private String method;
    /**
     * Stores the scheduled payment date.
     */
    private LocalDate scheduledDate;
    /**
     * Default constructor.
     * <p>This constructor is required by JPA.
     */
    public Payment() {

    }
    /**
     * Parameterized constructor used to create a payment object with all details.
     * @param billId the ID of the related bill
     * @param userId the ID of the user
     * @param amount the payment amount
     * @param method the payment method
     * @param scheduledDate the scheduled date of payment
     */

    public Payment(Long billId, Long userId, Double amount, String method, LocalDate scheduledDate) {
        this.billId = billId;
        this.userId = userId;
        this.amount = amount;
        this.method = method;
        this.scheduledDate = scheduledDate;

    }

    /**
     * Returns the payment ID.
     * @return the payment ID
     */

    public Long getId() {
        return id;
    }

    /**
     * Sets the payment ID.
     * @param id the payment ID to set
     */

    public void setId(Long id) {
        this.id = id;
    }

    /**
     * Returns the bill ID.
     * @return the related bill ID
     */

    public Long getBillId() {
        return billId;
    }

    /**
     * Sets the bill ID.
     * @param billId the related bill ID to set
     */

    public void setBillId(Long billId) {
        this.billId = billId;
    }

   /**
     * Returns the user ID.
     * @return the user ID
     */

    public Long getUserId() {
        return userId;
    }

    /**
     * Sets the user ID.
     * @param userId the user ID to set
     */

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    /**
     * Returns the payment amount.
     * @return the payment amount
     */

    public Double getAmount() {
        return amount;
    }

    /**
     * Sets the payment amount.
     * @param amount the payment amount to set
     */

    public void setAmount(Double amount) {
        this.amount = amount;
    }


    /**
     * Returns the payment method.
     * @return the payment method
     */

    public String getMethod() {
        return method;
    }

    /**
     * Sets the payment method.
     * @param method the payment method to set
     */

    public void setMethod(String method) {
        this.method = method;
    }

    /**
     * Returns the scheduled payment date.
     * @return the scheduled payment date
     */

    public LocalDate getScheduledDate() {
        return scheduledDate;
    }

    /**
     * Sets the scheduled payment date.
     * @param scheduledDate the scheduled payment date to set
     */

    public void setScheduledDate(LocalDate scheduledDate) {
        this.scheduledDate = scheduledDate;
    }
}
 