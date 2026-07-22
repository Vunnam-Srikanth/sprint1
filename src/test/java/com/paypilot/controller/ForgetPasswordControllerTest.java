package com.paypilot.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import com.paypilot.service.ForgetPasswordService;

@ExtendWith(MockitoExtension.class)
class ForgetPasswordControllerTest {

    @Mock
    private ForgetPasswordService forgetPasswordService;

    @InjectMocks
    private ForgetPasswordController forgetPasswordController;

    @BeforeEach
    void setUp() {
    }

    @Test
    void sendOtp_shouldReturnSuccessOnValidEmail() {
        Map<String, String> body = Map.of("email", "john@example.com");
        doNothing().when(forgetPasswordService).generateAndSendOTP("john@example.com");

        ResponseEntity<?> response = forgetPasswordController.sendOtp(body);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("OTP Sent", response.getBody());
        verify(forgetPasswordService).generateAndSendOTP("john@example.com");
    }

    @Test
    void sendOtp_shouldReturnBadRequestWhenUserNotFound() {
        Map<String, String> body = Map.of("email", "missing@example.com");
        doThrow(new RuntimeException("User not found")).when(forgetPasswordService).generateAndSendOTP("missing@example.com");

        ResponseEntity<?> response = forgetPasswordController.sendOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("User Not Found", response.getBody());
        verify(forgetPasswordService).generateAndSendOTP("missing@example.com");
    }

    @Test
    void sendOtp_shouldReturnBadRequestOnGenericException() {
        Map<String, String> body = Map.of("email", "john@example.com");
        doThrow(new RuntimeException("SMTP error")).when(forgetPasswordService).generateAndSendOTP("john@example.com");

        ResponseEntity<?> response = forgetPasswordController.sendOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("User Not Found", response.getBody());
    }

    @Test
    void sendOtp_shouldHandleMissingEmailField() {
        java.util.Map<String, String> body = new java.util.HashMap<>();
        body.put("other", "value");
        doThrow(new RuntimeException("User not found")).when(forgetPasswordService).generateAndSendOTP(org.mockito.ArgumentMatchers.any());

        ResponseEntity<?> response = forgetPasswordController.sendOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(forgetPasswordService).generateAndSendOTP(org.mockito.ArgumentMatchers.isNull());
    }

    @Test
    void sendOtp_shouldHandleNullEmail() {
        java.util.Map<String, String> body = new java.util.HashMap<>();
        body.put("email", null);
        doThrow(new RuntimeException("User not found")).when(forgetPasswordService).generateAndSendOTP(org.mockito.ArgumentMatchers.any());

        ResponseEntity<?> response = forgetPasswordController.sendOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void verifyOtp_shouldReturnSuccessOnValidOtp() {
        Map<String, String> body = Map.of("email", "john@example.com", "otp", "123456", "newPassword", "newPass");
        doNothing().when(forgetPasswordService).verifyOtpAndReset("john@example.com", "123456", "newPass");

        ResponseEntity<?> response = forgetPasswordController.verifyOtp(body);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("Password Reset Success", response.getBody());
        verify(forgetPasswordService).verifyOtpAndReset("john@example.com", "123456", "newPass");
    }

    @Test
    void verifyOtp_shouldReturnBadRequestOnInvalidOtp() {
        Map<String, String> body = Map.of("email", "john@example.com", "otp", "000000", "newPassword", "newPass");
        doThrow(new RuntimeException("Invalid OTP")).when(forgetPasswordService).verifyOtpAndReset("john@example.com", "000000", "newPass");

        ResponseEntity<?> response = forgetPasswordController.verifyOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Invalid OTP", response.getBody());
    }

    @Test
    void verifyOtp_shouldReturnBadRequestOnUserNotFound() {
        Map<String, String> body = Map.of("email", "missing@example.com", "otp", "123456", "newPassword", "newPass");
        doThrow(new RuntimeException("User not found")).when(forgetPasswordService).verifyOtpAndReset("missing@example.com", "123456", "newPass");

        ResponseEntity<?> response = forgetPasswordController.verifyOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Invalid OTP", response.getBody());
    }

    @Test
    void verifyOtp_shouldReturnBadRequestOnGenericException() {
        Map<String, String> body = Map.of("email", "john@example.com", "otp", "123456", "newPassword", "newPass");
        doThrow(new RuntimeException("Database error")).when(forgetPasswordService).verifyOtpAndReset("john@example.com", "123456", "newPass");

        ResponseEntity<?> response = forgetPasswordController.verifyOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Invalid OTP", response.getBody());
    }

    @Test
    void verifyOtp_shouldHandleMissingFields() {
        java.util.Map<String, String> body = new java.util.HashMap<>();
        body.put("email", "john@example.com");
        doThrow(new RuntimeException("Invalid OTP")).when(forgetPasswordService).verifyOtpAndReset(org.mockito.ArgumentMatchers.eq("john@example.com"), org.mockito.ArgumentMatchers.isNull(), org.mockito.ArgumentMatchers.isNull());

        ResponseEntity<?> response = forgetPasswordController.verifyOtp(body);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(forgetPasswordService).verifyOtpAndReset(org.mockito.ArgumentMatchers.eq("john@example.com"), org.mockito.ArgumentMatchers.isNull(), org.mockito.ArgumentMatchers.isNull());
    }
}
