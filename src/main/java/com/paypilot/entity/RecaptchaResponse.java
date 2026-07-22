package com.paypilot.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

/**
* RecaptchaResponse class.
* This class is used to store the response returned by Google reCAPTCHA API.
* It is not a database entity.
* It is only used as a model class to map JSON response data.
*/

public class RecaptchaResponse {
    /**
     * This field tells whether captcha verification is successful or not.
     * true  -> captcha passed
     * false -> captcha failed
     */
    private boolean success;
    /**
     * Google sends the field name as "challenge_ts" in JSON.
     * We map it to Java variable challengeTs using @JsonProperty.
     */

    @JsonProperty("challenge_ts")
    private String challengeTs;
    /**
     * This field stores the hostname from which captcha was solved.
     */
    private String hostname;
    /**
     * Google sends the field name as "error-codes" in JSON.
     * We map it to Java variable errorCodes using @JsonProperty.
     * This list stores all error messages returned by reCAPTCHA.
     */

    @JsonProperty("error-codes")
    private List<String> errorCodes;
    /**
     * Returns whether captcha verification is successful or not.
     * @return true if captcha is successful, false otherwise
     */
    public boolean isSuccess() {
       return success;
    }
    /**
     * Sets the captcha success value.
     * @param success captcha verification status
     */
    public void setSuccess(boolean success) {
        this.success = success;
    }
    /**
     * Returns the challenge timestamp.
     * @return challenge time from Google response
     */
    public String getChallengeTs() {
        return challengeTs;
    }
    /**
     * Sets the challenge timestamp.
     * @param challengeTs challenge time from response
     */

   public void setChallengeTs(String challengeTs) {
        this.challengeTs = challengeTs;
    }
   /**
     * Returns the hostname.
     * @return hostname value
     */
    public String getHostname() {
       return hostname;
    }
    /**
     * Sets the hostname.
     * @param hostname hostname value
     */
    public void setHostname(String hostname) {
       this.hostname = hostname;
    }
    /**
     * Returns the list of error codes.
     * @return list of captcha error codes
     */
    public List<String> getErrorCodes() {
        return errorCodes;
    }
    /**
    * Sets the list of error codes.
     * @param errorCodes list of captcha error codes
     */
    public void setErrorCodes(List<String> errorCodes) {
        this.errorCodes = errorCodes;
    }

}

 