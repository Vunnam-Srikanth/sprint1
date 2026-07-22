package com.paypilot.entity;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class PasswordResetTokenTest {

    @Test
    void noArgConstructor_shouldCreateEmptyToken() {
        PasswordResetToken token = new PasswordResetToken();

        assertNotNull(token);
        assertNull(token.getId());
        assertNull(token.getUserId());
        assertNull(token.getOtp());
        assertNull(token.getExpiryDate());
    }

    @Test
    void settersAndGetters_shouldWorkCorrectly() {
        PasswordResetToken token = new PasswordResetToken();
        token.setId(1L);
        token.setUserId(100L);
        token.setOtp("123456");
        LocalDateTime expiry = LocalDateTime.now().plusMinutes(10);
        token.setExpiryDate(expiry);

        assertEquals(1L, token.getId());
        assertEquals(100L, token.getUserId());
        assertEquals("123456", token.getOtp());
        assertEquals(expiry, token.getExpiryDate());
    }

    @Test
    void isExpired_shouldReturnFalseWhenNotExpired() {
        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(100L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));

        assertFalse(token.isExpired());
    }

    @Test
    void isExpired_shouldReturnTrueWhenExpired() {
        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(100L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().minusMinutes(1));

        assertTrue(token.isExpired());
    }

    @Test
    void isExpired_shouldReturnFalseWhenExpiryIsExactlyNow() {
        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(100L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now());

        assertFalse(token.isExpired());
    }

    @Test
    void otp_shouldBeSetAndRetrieved() {
        PasswordResetToken token = new PasswordResetToken();
        token.setOtp("000000");

        assertEquals("000000", token.getOtp());
    }

    @Test
    void otp_shouldAcceptSixDigits() {
        PasswordResetToken token = new PasswordResetToken();
        token.setOtp("987654");

        assertEquals("987654", token.getOtp());
    }

    @Test
    void isExpired_shouldReturnFalseForFarFutureExpiry() {
        PasswordResetToken token = new PasswordResetToken();
        token.setExpiryDate(LocalDateTime.now().plusYears(1));

        assertFalse(token.isExpired());
    }

    @Test
    void setters_shouldAllowOverwritingValues() {
        PasswordResetToken token = new PasswordResetToken();
        token.setOtp("111111");
        token.setOtp("222222");

        assertEquals("222222", token.getOtp());
    }

    @Test
    void userId_shouldHandleZeroValue() {
        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(0L);

        assertEquals(0L, token.getUserId());
    }

    @Test
    void id_shouldHandleZeroValue() {
        PasswordResetToken token = new PasswordResetToken();
        token.setId(0L);

        assertEquals(0L, token.getId());
    }

    @Test
    void expiryDate_shouldHandleNull() {
        PasswordResetToken token = new PasswordResetToken();
        token.setExpiryDate(null);

        assertThrows(NullPointerException.class, () -> token.isExpired());
    }
}
