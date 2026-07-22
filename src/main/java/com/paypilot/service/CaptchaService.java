package com.paypilot.service;


import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import com.paypilot.entity.RecaptchaResponse;

/**
* CaptchaService class.
* This service is used to verify Google reCAPTCHA response.
* It sends the captcha token to Google's verification API
* and checks whether the captcha is valid or not.
*/
@Service

public class CaptchaService {
    /**
     * This field stores the secret key of Google reCAPTCHA.
     * The value is read from application.properties file.
     */
    @Value("${google.recaptcha.secret}")
    private String secret;

    /**
     * Master switch for captcha verification. Set to false in local/dev to
     * avoid Google rate limits; true in production.
     */
    @Value("${google.recaptcha.enabled:true}")
    private boolean enabled;

    /**
     * This field stores the Google reCAPTCHA verification URL.
     * The value is also read from application.properties file.
     */

    @Value("${google.recaptcha.verify.url}")
    private String url;

    /**
     * This field stores the public reCAPTCHA site key.
     * The value is read from application.properties file.
     */
    @Value("${google.recaptcha.site-key}")
    private String siteKey;

    /**
     * Returns the public reCAPTCHA site key for the frontend.
     * @return the configured site key
     */
    public String getSiteKey() {
        return siteKey;
    }
    /**
     * This method verifies whether the captcha token sent by the frontend is valid or not.
     * Steps:
     * 1. Create RestTemplate object
     * 2. Build request URL using secret key and token
     * 3. Send request to Google reCAPTCHA API
     * 4. Receive response in RecaptchaResponse object
     * 5. Return true if captcha is valid, otherwise false
     * @param token captcha token received from frontend
     * @return true if captcha verification is successful, false otherwise
     */

    public boolean verifyCaptcha(String token) {
        // Skip verification when disabled (local/dev) or no secret configured.
        if (!enabled || secret == null || secret.isBlank()) {
            return true;
        }
        try {
            RestTemplate restTemplate = new RestTemplate();
            URI uri = new URI(url + "?secret=" + secret + "&response=" + token);

            RecaptchaResponse response =
                    restTemplate.postForObject(uri, null, RecaptchaResponse.class);

            return response != null && response.isSuccess();

        } catch (Exception e) {
            return false;
        }
    }
}


 