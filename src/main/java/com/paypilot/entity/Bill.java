package com.paypilot.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

/**
* Entity class that stores bill information.
*/

@Entity
@Table(name = "bills")
public class Bill {
    /**
     * Unique ID of the bill.
     */

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Name or title of the bill.
     */
    private String title;

   /**
     * Category of the bill.
     */
    @Enumerated(EnumType.STRING)
    private Category category;

   /**
     * Amount to be paid.
     */

    private double amount;
    /**
     * Due date of the bill.
     */
    private LocalDate dueDate;
    /**
     * ID of the user who owns the bill.
     */
    private Long userId;

    /**
     * Indicates whether the bill is recurring.
     */

    private Boolean isRecurring;

   /**
     * Recurring frequency of the bill.
     */

    @Enumerated(EnumType.STRING)
    private Frequency frequency;

   /**
     * Indicates whether the bill is paid.
     */

    private Boolean isPaid;

    /**
     * Indicates whether reminders are snoozed.
     */

   private Boolean snoozeReminders;

   /**
     * Indicates whether auto payment is enabled.
     */

    private Boolean autoPayEnabled;

   /**
     * Next due date for recurring bills.
     */

    private LocalDate nextDueDate;

    /**
     * Payment method used for the bill.
     */

    private String paymentMethod;

    /**
     * Default constructor.
     */

    public Bill() {
    }

    /**
     * Parameterized constructor.
     */

    public Bill(String title, Category category, double amount, LocalDate dueDate, Long userId) {
        this.title = title;
        this.category = category;
        this.amount = amount;
        this.dueDate = dueDate;
        this.userId = userId;
    }

    /**
     * Returns bill ID.
     */

   public Long getId() {
        return id;
    }

    /**
     * Sets bill ID.
     */

    public void setId(Long id) {
        this.id = id;
    }

    /**
     * Returns bill title.
     */

    public String getTitle() {
        return title;
    }

    /**
     * Sets bill title.
     */

    public void setTitle(String title) {
       this.title = title;
    }
    /**
     * Returns bill category.
     */
    public Category getCategory() {
        return category;
    }
    /**
     * Sets bill category.
     */
    public void setCategory(Category category) {
        this.category = category;
    }

   /**
     * Returns bill amount.
     */

    public double getAmount() {
        return amount;
    }

    /**
     * Sets bill amount.
     */

    public void setAmount(double amount) {
        this.amount = amount;
    }

    /**
     * Returns due date.
     */

    public LocalDate getDueDate() {
        return dueDate;
    }

    /**
     * Sets due date.
     */

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    /**
     * Returns user ID.
     */

    public Long getUserId() {
        return userId;
    }

    /**
     * Sets user ID.
     */
    public void setUserId(Long userId) {
        this.userId = userId;
    }

   /**
     * Returns whether bill is recurring.
     */
    public Boolean getIsRecurring() {
        return isRecurring;
    }

   /**
     * Sets recurring status.
     */
    public void setIsRecurring(Boolean isRecurring) {
        this.isRecurring = isRecurring;
    }
 
    /**
     * Returns bill frequency.
     */

    public Frequency getFrequency() {
        return frequency;
    }

   /**
     * Sets bill frequency.
     */

    public void setFrequency(Frequency frequency) {
        this.frequency = frequency;
    }

    /**
     * Returns whether bill is paid.
     */
    public Boolean getIsPaid() {
        return isPaid;
    }

    /**
     * Sets paid status.
     */

    public void setIsPaid(Boolean isPaid) {
        this.isPaid = isPaid;
    }

    /**
     * Returns whether reminders are snoozed.
     */
    public Boolean getSnoozeReminders() {
        return snoozeReminders;
    }

   /**
     * Sets snooze reminder status.
     */

   public void setSnoozeReminders(Boolean snoozeReminders) {
        this.snoozeReminders = snoozeReminders;
    }

    /**
     * Returns whether auto pay is enabled.
     * The field is Boolean, so this method safely handles null.
     * Boolean wrapper fields often use getXxx() in JavaBeans/Project Lombok,
     * while primitive boolean typically uses isXxx(). Since your service calls
     * isAutoPayEnabled(), adding this explicit getter keeps your existing service code working. 【1-eeba27】【2-3c8e47】【3-cfac19】
     */

    public boolean isAutoPayEnabled() {
        return Boolean.TRUE.equals(autoPayEnabled);
    }

   /**
     * Returns auto pay enabled value.
     */

    public Boolean getAutoPayEnabled() {
        return autoPayEnabled;
    }

    /**
     * Sets auto pay enabled value.
     */

    public void setAutoPayEnabled(Boolean autoPayEnabled) {
        this.autoPayEnabled = autoPayEnabled;
    }

    /**
     * Returns next due date.
     */

    public LocalDate getNextDueDate() {
        return nextDueDate;
    }

    /**
     * Sets next due date.
     */
    public void setNextDueDate(LocalDate nextDueDate) {
        this.nextDueDate = nextDueDate;
    }

    /**
     * Returns payment method.
     */

    public String getPaymentMethod() {
        return paymentMethod;
    }

    /**
     * Sets payment method.
     */

   public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }
}
 