package com.paypilot.entity;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import org.junit.jupiter.api.Test;

class RecaptchaResponseTest {

    @Test
    void noArgConstructor_shouldCreateEmptyResponse() {
        RecaptchaResponse response = new RecaptchaResponse();

        assertNotNull(response);
        assertFalse(response.isSuccess());
        assertNull(response.getChallengeTs());
        assertNull(response.getHostname());
        assertNull(response.getErrorCodes());
    }

    @Test
    void settersAndGetters_shouldWorkCorrectly() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setSuccess(true);
        response.setChallengeTs("2024-01-01T00:00:00Z");
        response.setHostname("example.com");
        response.setErrorCodes(List.of("invalid-input-secret"));

        assertTrue(response.isSuccess());
        assertEquals("2024-01-01T00:00:00Z", response.getChallengeTs());
        assertEquals("example.com", response.getHostname());
        assertEquals(List.of("invalid-input-secret"), response.getErrorCodes());
    }

    @Test
    void success_shouldDefaultToFalse() {
        RecaptchaResponse response = new RecaptchaResponse();

        assertFalse(response.isSuccess());
    }

    @Test
    void success_shouldBeSettableToFalse() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setSuccess(false);

        assertFalse(response.isSuccess());
    }

    @Test
    void errorCodes_shouldAcceptEmptyList() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setErrorCodes(List.of());

        assertNotNull(response.getErrorCodes());
        assertTrue(response.getErrorCodes().isEmpty());
    }

    @Test
    void errorCodes_shouldAcceptMultipleErrors() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setErrorCodes(List.of("missing-input-secret", "missing-input-response"));

        assertEquals(2, response.getErrorCodes().size());
    }

    @Test
    void hostname_shouldHandleEmptyString() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setHostname("");

        assertEquals("", response.getHostname());
    }

    @Test
    void challengeTs_shouldHandleEmptyString() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setChallengeTs("");

        assertEquals("", response.getChallengeTs());
    }

    @Test
    void setters_shouldAllowOverwritingValues() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setSuccess(true);
        response.setSuccess(false);

        assertFalse(response.isSuccess());
    }

    @Test
    void hostname_shouldHandleNull() {
        RecaptchaResponse response = new RecaptchaResponse();
        response.setHostname(null);

        assertNull(response.getHostname());
    }
}
