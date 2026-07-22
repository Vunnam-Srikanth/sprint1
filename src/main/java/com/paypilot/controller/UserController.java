package com.paypilot.controller;


import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.paypilot.entity.User;
import com.paypilot.service.CaptchaService;
import com.paypilot.service.UserServiceImp;

/**
* Controller class for handling user-related API requests.
* <p>This controller provides endpoints for:
* <ul>
*   <li>User signup</li>
*   <li>User login</li>
* </ul>
* <p>Base URL: /api/user
*/

@RestController
@RequestMapping("/api/user")
@CrossOrigin(origins = "http://localhost:4200")

public class UserController {
    /**
     * Service used to handle user signup and login business logic.
     */

    @Autowired
    private UserServiceImp userService;
    /**
     * Service used to verify captcha during login.
     */

    @Autowired
    private CaptchaService captchaService;

    /**
     * Returns the public reCAPTCHA site key for the frontend to render the widget.
     * @return a map containing the site key
     */
    @GetMapping("/recaptcha-site-key")
    public Map<String, String> getRecaptchaSiteKey() {
        return Map.of("siteKey", captchaService.getSiteKey());
    }
    /**
     * Handles user signup.
     * <p>This method receives user details from the request body,
     * sends them to the service layer, and stores the user in the database.
     * @param user the user details received from the client
     * @return a success response containing the saved user details,
     *         or a bad request response if signup fails
     */

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody Map<String, String> signupData) {
        try {
            // Extract values from request body
            String name = signupData.get("name");
            String email = signupData.get("email");
            String password = signupData.get("password");
            String initialBalance = signupData.get("initialBalance");

            // Build user from request data
            User user = new User();
            user.setName(name);
            user.setEmail(email);
            user.setPassword(password);
            user.setPanCardNumber(signupData.get("panCardNumber"));
            user.setBankAccountNumber(signupData.get("bankAccountNumber"));
            user.setIfscCode(signupData.get("ifscCode"));
            user.setBankingPartner(signupData.get("bankingPartner"));

            // Minimum opening balance is ₹25000; default to 25000 when not provided.
            java.math.BigDecimal balance = java.math.BigDecimal.valueOf(25000);
            if (initialBalance != null && !initialBalance.isBlank()) {
                try {
                    balance = new java.math.BigDecimal(initialBalance);
                } catch (NumberFormatException ignored) {
                    balance = java.math.BigDecimal.valueOf(25000);
                }
            }
            if (balance.compareTo(java.math.BigDecimal.valueOf(25000)) < 0) {
                return ResponseEntity.badRequest()
                        .body("Initial balance must be at least ₹25000.");
            }
            user.setAccountBalance(balance);

            // Call service layer to save user details
            User savedUser = userService.signup(user);
            // Return success response with saved user
            return ResponseEntity.ok(savedUser);
        } catch (RuntimeException e) {
            // Return bad request response if signup fails
            return ResponseEntity.badRequest().body("Signup failed: " + e.getMessage());
        }
    }

   /**
     * Handles user login.
     * <p>This method receives login data from the request body,
     * verifies the captcha token, and validates the user's email and password.
     * @param loginData a map containing email, password, and captcha token
     * @return a success response containing logged-in user details,
     *         or an unauthorized response if login fails
     */

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> loginData) {
        try {
            // Extract values from request body
            String email = loginData.get("email");
            String password = loginData.get("password");
            String captchaToken = loginData.get("captcha");

            // Verify captcha before login
            boolean isCaptchaValid = captchaService.verifyCaptcha(captchaToken);
            if (!isCaptchaValid) {
                throw new RuntimeException("Captcha verification failed!");
            }

            // Validate login credentials using service layer
            User user = userService.login(email, password);

            // Return success response with logged-in user details
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            // Return unauthorized response if login fails
            return ResponseEntity.status(401).body("Login failed: " + e.getMessage());
        }
    }
}
 