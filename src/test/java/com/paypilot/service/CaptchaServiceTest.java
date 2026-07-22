package com.paypilot.service;

import static org.junit.jupiter.api.Assertions.*;

import java.lang.reflect.Field;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Unit tests for {@link CaptchaService}.
 * The verification URL is pointed at a non-listening local port so the
 * outbound HTTP call fails deterministically and the method returns false
 * (the exception-handling path).
 */
class CaptchaServiceTest {

    private CaptchaService captchaService;

    @BeforeEach
    void setUp() throws Exception {
        captchaService = new CaptchaService();
        setField("url", "http://127.0.0.1:1");
        setField("secret", "dummy-secret");
    }

    @Test
    void verifyCaptcha_shouldReturnFalseWhenVerificationFails() {
        assertFalse(captchaService.verifyCaptcha("some-token"));
    }

    private void setField(String name, String value) throws Exception {
        Field field = CaptchaService.class.getDeclaredField(name);
        field.setAccessible(true);
        field.set(captchaService, value);
    }
}
