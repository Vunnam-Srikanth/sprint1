package com.paypilot.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.paypilot.entity.PasswordResetToken;
import com.paypilot.entity.User;
import com.paypilot.repository.TokenRepository;
import com.paypilot.repository.UserRepository;

/**
* ForgetPasswordService is responsible for handling the complete
* forgot password process.
* This service performs the following operations:
* 1. Checks whether the user email exists in the database.
* 2. Generates a 6-digit OTP.
* 3. Stores the OTP with expiry time in the database.
* 4. Sends the OTP to the user's email.
* 5. Verifies the OTP entered by the user.
* 6. Resets the user's password after successful OTP verification.
*/

@Service

public class ForgetPasswordService {
    /**
     * UserRepository is used to perform database operations
     * related to the User entity.
     * Example:
     * - Finding user by email
     * - Saving updated user password
     */

    @Autowired
    private UserRepository userRepo;
    /**
     * TokenRepository is used to perform database operations
     * related to password reset OTP tokens.
     * Example:
     * - Saving generated OTP
     * - Fetching OTP records using userId
     */

    @Autowired
    private TokenRepository tokenRepo;
    /**
     * EmailService is used to send the generated OTP
     * to the user's registered email address.
     */
    @Autowired
    private EmailService emailService;
    /**
     * This variable stores the current user's email temporarily.
     * @SuppressWarnings("unused") is used because the variable
     * is assigned a value but not used anywhere else in this class.
     */

    @SuppressWarnings("unused")
	private String currEmail;
    /**
     * This method generates a 6-digit OTP and sends it to the user's email.
     * Steps performed:
     * 1. Finds the user by email.
     * 2. If user is not found, throws an exception.
     * 3. Generates a random 6-digit OTP.
     * 4. Creates a PasswordResetToken object.
     * 5. Stores userId, OTP and expiry time.
     * 6. Saves the OTP record in the database.
     * 7. Sends the OTP to the user's email using EmailService.
     * @param email The registered email address of the user.
     */

    public void generateAndSendOTP(String email) {
        // Find the user from database using email
        Optional<User> user = userRepo.findByEmail(email);
        // If user does not exist, stop the process and throw error
        if (user.isEmpty()) {
            throw new RuntimeException("User not found");
        }
        // Get the actual User object from Optional
        User u = user.get();
        // Store the current user's email temporarily
        currEmail = u.getEmail();
        // Generate a random 6-digit OTP number
        int otpInt = (int)(Math.random() * 900000) + 100000;
        // Convert OTP number into String format
        String otp = String.valueOf(otpInt);
        // Create a new password reset token record
        PasswordResetToken record = new PasswordResetToken();
        // Store the user id for which OTP is generated
        record.setUserId(u.getId());
        // Store generated OTP
        record.setOtp(otp);
        // Set OTP expiry time as 10 minutes from current time
        record.setExpiryDate(LocalDateTime.now().plusMinutes(10));
        // Save OTP record into database
        tokenRepo.save(record);
        // Prepare email message content
        String text = "OTP: " + otp;
        // Send OTP to user's email
        emailService.send(email, "Reset Password", text);
    }

    /**
     * This method verifies the OTP and resets the user's password.
     * Steps performed:
     * 1. Finds the user by email.
     * 2. If user is not found, throws an exception.
     * 3. Fetches OTP records for the user.
     * 4. If no OTP is found, throws an exception.
     * 5. Takes the latest OTP record from the list.
     * 6. Checks whether the OTP is correct and not expired.
     * 7. If OTP is invalid or expired, throws an exception.
     * 8. Updates the user's password.
     * 9. Saves the updated user into the database.
     * @param email The registered email address of the user.
     * @param otp The OTP entered by the user.
     * @param newPassword The new password entered by the user.
     */
    public void verifyOtpAndReset(String email, String otp, String newPassword) {
        // Find the user from database using email
    	
    	        Optional<User> user = userRepo.findByEmail(email);
    	        
        // If user does not exist, stop the process and throw error
    	        
        if (user.isEmpty()) {
            throw new RuntimeException("User not found");
        }
        // Get the actual User object from Optional
        
        User u = user.get();
        
        // Get all OTP records related to this user id
        
        List<PasswordResetToken> list = tokenRepo.findByUserId(u.getId());
        
        // If no OTP record is found, stop the process and throw error
        
        if (list.isEmpty()) {
            throw new RuntimeException("No OTP found");
        }
        
        // Get the latest OTP record from the list
        
        PasswordResetToken latest = list.get(0);
        
        // Check whether OTP is wrong or expired
        
        if (!latest.getOtp().equals(otp) || latest.isExpired()) {
            throw new RuntimeException("Invalid OTP");
        }
        // Set the new password for the user
        
        u.setPassword(newPassword);
        
        // Save the updated user details into database
        
        userRepo.save(u);

    }

}
 