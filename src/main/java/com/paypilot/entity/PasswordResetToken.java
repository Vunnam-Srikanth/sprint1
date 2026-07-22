package com.paypilot.entity;


import jakarta.persistence.*;
import java.time.LocalDateTime;
/**
* PasswordResetToken entity class.
* This class is used to store OTP details for forgot-password functionality.
* It is mapped to the "password_reset_token" table in the database.
*/

@Entity
@Table(name = "password_reset_token")
public class PasswordResetToken {
    /**
     * Primary key of the password_reset_token table.
     * The database automatically generates this value.
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    /**
     * Stores the user id to which this OTP belongs.
     */
    private Long userId;
    /**
     * Stores the OTP (One-Time Password).
     */
    private String otp;
    /**
     * Stores the expire date and time of the OTP.
     */
    private LocalDateTime expiryDate;
    /**
     * Default constructor.
     * JPA requires a no-argument constructor to create the object.
     */
    public PasswordResetToken() {
    }
    /**
     * Returns the token id.
     *
     * @return id of the token
     */
    public Long getId() {
        return id;
    }
    /**
     * Sets the token id.
     * @param id token id
     */
    public void setId(Long id) {
        this.id = id;
    }
    /**
     * Returns the user id.
     * @return user id
     */
    public Long getUserId() {
        return userId;
    }
    /**
     * Sets the user id.
     * @param userId id of the user
     */
    public void setUserId(Long userId) {
        this.userId = userId;
    }
    /**
     * Returns the OTP value.
     * @return OTP string
     */
    public String getOtp() {
        return otp;
    }
    /**
     * Sets the OTP value.
     * @param otp OTP string
     */
    public void setOtp(String otp) {
        this.otp = otp;
    }

    /**
     * Returns the expire date and time.
     * @return expire date-time
     */
    public LocalDateTime getExpiryDate() {
        return expiryDate;
    }

    /**
     * Sets the expire date and time.
     * @param expiryDate expire date-time
     */

    public void setExpiryDate(LocalDateTime expiryDate) {
        this.expiryDate = expiryDate;
    }
   /**
     * Checks whether the OTP is expired or not.
     * @return true if current time is after expire date, otherwise false
     */
    public boolean isExpired() {
        return LocalDateTime.now().isAfter(expiryDate);
    }

}
 