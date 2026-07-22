package com.paypilot.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "reminder_logs")

public class ReminderLog {
    // Primary key
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)

    private Long id;
    // Stores reminder message
    private String message;
    // Stores user ID
    @Column(name = "user_id")
    private Long userId;
    // Stores bill ID
    @Column(name = "bill_id")
    private Long billId;
    // Stores reminder log date and time
    @Column(name = "log_date")
    private LocalDateTime logDate;
    // Default constructor
    public ReminderLog() {
    }

    // Getter for id
    public Long getId() {
        return id;
    }

    // Setter for id
    public void setId(Long id) {
        this.id = id;
    }

    // Getter for message
    public String getMessage() {
        return message;
    }

    // Setter for message
    public void setMessage(String message) {
        this.message = message;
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

    // Getter for logDate
    public LocalDateTime getLogDate() {
        return logDate;
    }

    // Setter for logDate
    public void setLogDate(LocalDateTime logDate) {
        this.logDate = logDate;
    }
}
 