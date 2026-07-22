package com.paypilot.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "reminder_settings")

public class ReminderSetting {

    // Primary key
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    // Stores user ID
    @Column(name = "user_id")
    private Long userId;
    // Stores bill ID
    @Column(name = "bill_id")
    private Long billId;
    // Stores how many days before reminder should be sent
    @Column(name = "reminder_days_before")
    private int reminderDaysBefore = 2;
    // Stores whether reminder is enabled or not
    @Convert(converter = BooleanToYNConverter.class)
    @Column(length = 1)
    private Boolean enabled;
    // Default constructor
    public ReminderSetting() {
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

    // Getter for reminderDaysBefore
    public int getReminderDaysBefore() {
        return reminderDaysBefore;
    }

    // Setter for reminderDaysBefore
    public void setReminderDaysBefore(int reminderDaysBefore) {
        this.reminderDaysBefore = reminderDaysBefore;
    }

    // Getter for enabled
    public Boolean getEnabled() {
        return enabled;
    }

    // Setter for enabled
    public void setEnabled(Boolean enabled) {
        this.enabled = enabled;
    }
}
 