package com.paypilot.controller;


import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.paypilot.service.ForgetPasswordService;

/**
* ForgetPasswordController handles forgot-password related API requests.
* <p>This controller provides APIs for:
* <ul>
*   <li>Sending OTP to the user's email</li>
*   <li>Verifying OTP and resetting password</li>
* </ul>
* <p>Base URL: /api
*/

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:4200")
public class ForgetPasswordController {

    /**
     * Service used to generate OTP and reset the user's password.
     */

    @Autowired
    private ForgetPasswordService forgetPasswordService;
    /**
     * Sends an OTP to the user's registered email address.
     * <p>This method receives the user's email from the request body,
     * then calls the service layer to generate and send an OTP.
     * @param body request body containing the user's email
     * @return a success response if OTP is sent successfully,
     *         otherwise a bad request response with an error message
     */

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody Map<String, String> body) {
        try {
            // Extract email from request body
            String email = body.get("email");
            // Call service layer to generate and send OTP
            forgetPasswordService.generateAndSendOTP(email);
            // Return success response
            return ResponseEntity.ok("OTP sent successfully");
        } catch (RuntimeException e) {
            // Return error response if user is not found or OTP sending fails
            return ResponseEntity.badRequest().body("User not found");
        }
    }

    /**
     * Verifies the OTP and resets the user's password.
     * <p>This method receives:
     * <ul>
     *   <li>email</li>
     *   <li>otp</li>
     *   <li>newPassword</li>
     * </ul>
     * Then it sends these values to the service layer to verify the OTP
     * and update the password.
     * @param body request body containing email, otp, and new password
     * @return a success response if password reset is successful,
     *         otherwise a bad request response with an error message
     */

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> body) {
        try {
            // Extract required values from request body
            String email = body.get("email");
            String otp = body.get("otp");
            String newPassword = body.get("newPassword");
            // Call service layer to verify OTP and reset password
            forgetPasswordService.verifyOtpAndReset(email, otp, newPassword);
            // Return success response
            return ResponseEntity.ok("Password reset successful");
        } catch (RuntimeException e) {
            // Return error response if OTP is invalid or reset fails
            return ResponseEntity.badRequest().body("Invalid OTP");
        }
    }
}


 