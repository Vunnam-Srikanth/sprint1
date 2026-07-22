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

@ExtendWith(MockitoExtension.class)
class ForgetPasswordServiceEdgeCaseTest {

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
    void generateAndSendOTP_shouldHandleEmailWithSpecialCharacters() {
        User specialUser = new User();
        specialUser.setId(2L);
        specialUser.setEmail("user+tag@example.com");
        specialUser.setPassword("pass");

        when(userRepo.findByEmail("user+tag@example.com")).thenReturn(Optional.of(specialUser));
        when(tokenRepo.save(any(PasswordResetToken.class))).thenAnswer(inv -> inv.getArgument(0));

        forgetPasswordService.generateAndSendOTP("user+tag@example.com");

        verify(tokenRepo).save(argThat(t ->
                t.getUserId().equals(2L)
                        && t.getOtp() != null
                        && t.getOtp().length() == 6
        ));
        verify(emailService).send(eq("user+tag@example.com"), eq("Reset Password"), contains("OTP"));
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenUserNotFound() {
        when(userRepo.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("missing@example.com", "123456", "newPass"));

        assertEquals("User not found", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenOtpIsEmptyString() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", "", "newPass"));

        assertEquals("Invalid OTP", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenOtpIsNull() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", null, "newPass"));

        assertEquals("Invalid OTP", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenOtpHasWrongLength() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", "12345", "newPass"));

        assertEquals("Invalid OTP", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldUpdatePasswordWithEmptyString() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        forgetPasswordService.verifyOtpAndReset("john@example.com", "123456", "");

        assertEquals("", sampleUser.getPassword());
        verify(userRepo).save(sampleUser);
    }

    @Test
    void verifyOtpAndReset_shouldUpdatePasswordWithSpecialCharacters() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(LocalDateTime.now().plusMinutes(5));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token));

        forgetPasswordService.verifyOtpAndReset("john@example.com", "123456", "P@ss!w0rd#123");

        assertEquals("P@ss!w0rd#123", sampleUser.getPassword());
        verify(userRepo).save(sampleUser);
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenTokenListIsEmpty() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));
        when(tokenRepo.findByUserId(1L)).thenReturn(List.of());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", "123456", "newPass"));

        assertEquals("No OTP found", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenMultipleTokensExistButNoneMatch() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token1 = new PasswordResetToken();
        token1.setUserId(1L);
        token1.setOtp("111111");
        token1.setExpiryDate(LocalDateTime.now().plusMinutes(5));

        PasswordResetToken token2 = new PasswordResetToken();
        token2.setUserId(1L);
        token2.setOtp("222222");
        token2.setExpiryDate(LocalDateTime.now().plusMinutes(5));

        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token1, token2));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> forgetPasswordService.verifyOtpAndReset("john@example.com", "333333", "newPass"));

        assertEquals("Invalid OTP", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldReturnFirstTokenWhenMultipleExistAndFirstMatches() {
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        PasswordResetToken token1 = new PasswordResetToken();
        token1.setUserId(1L);
        token1.setOtp("111111");
        token1.setExpiryDate(LocalDateTime.now().plusMinutes(5));

        PasswordResetToken token2 = new PasswordResetToken();
        token2.setUserId(1L);
        token2.setOtp("222222");
        token2.setExpiryDate(LocalDateTime.now().plusMinutes(5));

        when(tokenRepo.findByUserId(1L)).thenReturn(List.of(token1, token2));

        forgetPasswordService.verifyOtpAndReset("john@example.com", "111111", "newPass");

        assertEquals("newPass", sampleUser.getPassword());
        verify(userRepo).save(sampleUser);
    }
}
