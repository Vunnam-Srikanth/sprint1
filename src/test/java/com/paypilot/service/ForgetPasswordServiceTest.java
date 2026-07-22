package com.paypilot.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.paypilot.entity.PasswordResetToken;
import com.paypilot.entity.User;
import com.paypilot.repository.TokenRepository;
import com.paypilot.repository.UserRepository;

/**
 * Unit tests for {@link ForgetPasswordService}.
 */
@ExtendWith(MockitoExtension.class)
class ForgetPasswordServiceTest {

    @Mock
    private UserRepository userRepo;

    @Mock
    private TokenRepository tokenRepo;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private ForgetPasswordService forgetPasswordService;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        sampleUser = new User();
        sampleUser.setId(1L);
        sampleUser.setEmail("john@example.com");
        sampleUser.setPassword("oldPass");
    }

    @Test
    void generateAndSendOTP_shouldThrowWhenUserNotFound() {
        when(userRepo.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.generateAndSendOTP("missing@example.com"));

        assertEquals("User not found", ex.getMessage());
        verify(tokenRepo, never()).save(any());
        verify(emailService, never()).send(anyString(), anyString(), anyString());
    }

    @Test
    void generateAndSendOTP_shouldSaveTokenAndSendEmail() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));
        when(tokenRepo.save(any(PasswordResetToken.class))).thenAnswer(inv -> inv.getArgument(0));

        forgetPasswordService.generateAndSendOTP("john@example.com");

        verify(tokenRepo).save(argThat(t ->
                t.getUserId().equals(1L)
                        && t.getOtp() != null
                        && t.getOtp().length() == 6
                        && t.getExpiryDate().isAfter(LocalDateTime.now())
        ));
        verify(emailService).send(eq("john@example.com"), eq("Reset Password"), contains("OTP"));
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenUserNotFound() {
        when(userRepo.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("missing@example.com", "123456", "newPass"));

        assertEquals("User not found", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenNoOtpFound() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", "123456", "newPass"));

        assertEquals("No OTP found", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenOtpInvalid() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("999999");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", "123456", "newPass"));

        assertEquals("Invalid OTP", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenOtpExpired() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().minusMinutes(1));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", "123456", "newPass"));

        assertEquals("Invalid OTP", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldUpdatePasswordOnSuccess() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        forgetPasswordService.verifyOtpAndReset("john@example.com", "123456", "newPass");

        assertEquals("newPass", sampleUser.getPassword());
        verify(userRepo).save(sampleUser);
    }
}
