package com.paypilot.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.paypilot.entity.User;
import com.paypilot.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserServiceImpEdgeCaseTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private CaptchaService captchaService;

    @Mock
    private EmailService emailService;

    @Mock
    private ForgetPasswordService forgetPasswordService;

    @InjectMocks
    private UserServiceImp userService;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        sampleUser = new User();
        sampleUser.setId(1L);
        sampleUser.setName("John");
        sampleUser.setEmail("john@example.com");
        sampleUser.setPassword("secret");
    }

    @Test
    void signup_shouldHandleUserWithSpecialCharactersInEmail() {
        User specialUser = new User();
        specialUser.setId(2L);
        specialUser.setName("Jane");
        specialUser.setEmail("jane+tag@example.com");
        specialUser.setPassword("pass");

        when(userRepository.findByEmail("jane+tag@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenReturn(specialUser);

        User saved = userService.signup(specialUser);

        assertNotNull(saved);
        assertEquals("jane+tag@example.com", saved.getEmail());
        verify(userRepository).save(specialUser);
    }

    @Test
    void login_shouldBeCaseSensitiveForEmail() {
        when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        User loggedIn = userService.login("john@example.com", "secret");

        assertNotNull(loggedIn);
        assertEquals("john@example.com", loggedIn.getEmail());
    }

    @Test
    void login_shouldThrowWhenEmailHasDifferentCase() {
        when(userRepository.findByEmail("JOHN@EXAMPLE.COM")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.login("JOHN@EXAMPLE.COM", "secret"));

        assertEquals("User not found", ex.getMessage());
    }

    @Test
    void signup_shouldSaveUserWithNullName() {
        User user = new User();
        user.setEmail("newuser@example.com");
        user.setPassword("pass");

        when(userRepository.findByEmail("newuser@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenReturn(user);

        User saved = userService.signup(user);

        assertNotNull(saved);
        assertNull(saved.getName());
    }

    @Test
    void login_shouldThrowWhenPasswordIsEmpty() {
        when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.login("john@example.com", ""));

        assertEquals("Invalid password", ex.getMessage());
    }

    @Test
    void login_shouldThrowWhenPasswordIsNull() {
        when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(sampleUser));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.login("john@example.com", null));

        assertEquals("Invalid password", ex.getMessage());
    }

    @Test
    void verifyCaptcha_shouldReturnFalseWhenCaptchaServiceReturnsFalse() {
        when(captchaService.verifyCaptcha("invalid-token")).thenReturn(false);

        assertFalse(userService.verifyCaptcha("invalid-token"));
        verify(captchaService).verifyCaptcha("invalid-token");
    }

    @Test
    void verifyCaptcha_shouldReturnTrueWhenCaptchaServiceReturnsTrue() {
        when(captchaService.verifyCaptcha("valid-token")).thenReturn(true);

        assertTrue(userService.verifyCaptcha("valid-token"));
        verify(captchaService).verifyCaptcha("valid-token");
    }

    @Test
    void verifyCaptcha_shouldHandleEmptyToken() {
        when(captchaService.verifyCaptcha("")).thenReturn(false);

        assertFalse(userService.verifyCaptcha(""));
        verify(captchaService).verifyCaptcha("");
    }

    @Test
    void verifyCaptcha_shouldHandleNullToken() {
        when(captchaService.verifyCaptcha(org.mockito.ArgumentMatchers.isNull())).thenReturn(false);

        assertFalse(userService.verifyCaptcha(null));
        verify(captchaService).verifyCaptcha(org.mockito.ArgumentMatchers.isNull());
    }
}
