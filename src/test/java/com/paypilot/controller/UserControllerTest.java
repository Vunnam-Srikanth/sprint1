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
import com.paypilot.entity.User;
import com.paypilot.service.CaptchaService;
import com.paypilot.service.UserServiceImp;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {

    @Mock
    private UserServiceImp userService;

    @Mock
    private CaptchaService captchaService;

    @InjectMocks
    private UserController userController;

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
    void signup_shouldReturnUserOnSuccess() {
        Map<String, String> data = Map.of(
            "name", "John",
            "email", "john@example.com",
            "password", "secret"
        );
        when(userService.signup(any(User.class))).thenReturn(sampleUser);

        ResponseEntity<?> response = userController.signup(data);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(sampleUser, response.getBody());
        verify(userService).signup(any(User.class));
    }

    @Test
    void signup_shouldReturnBadRequestOnFailure() {
        Map<String, String> data = Map.of(
            "name", "John",
            "email", "john@example.com",
            "password", "secret"
        );
        when(userService.signup(any(User.class))).thenThrow(new RuntimeException("User already exists"));

        ResponseEntity<?> response = userController.signup(data);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody().toString().contains("Signup failed"));
        verify(userService).signup(any(User.class));
    }

    @Test
    void login_shouldReturnUserOnSuccess() {
        Map<String, String> data = Map.of("email", "john@example.com", "password", "secret", "captcha", "token");
        when(userService.login("john@example.com", "secret")).thenReturn(sampleUser);

        ResponseEntity<?> response = userController.login(data);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(sampleUser, response.getBody());
        verify(userService).login("john@example.com", "secret");
    }

    @Test
    void login_shouldReturnBadRequestWhenUserNotFound() {
        Map<String, String> data = Map.of("email", "missing@example.com", "password", "secret", "captcha", "token");
        when(userService.login("missing@example.com", "secret")).thenThrow(new RuntimeException("User not found"));

        ResponseEntity<?> response = userController.login(data);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody().toString().contains("Login Failed"));
    }

    @Test
    void login_shouldReturnBadRequestWhenPasswordInvalid() {
        Map<String, String> data = Map.of("email", "john@example.com", "password", "wrong", "captcha", "token");
        when(userService.login("john@example.com", "wrong")).thenThrow(new RuntimeException("Invalid password"));

        ResponseEntity<?> response = userController.login(data);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody().toString().contains("Login Failed"));
    }

    @Test
    void login_shouldReturnBadRequestOnGenericException() {
        Map<String, String> data = Map.of("email", "john@example.com", "password", "secret", "captcha", "token");
        when(userService.login("john@example.com", "secret")).thenThrow(new RuntimeException("Database error"));

        ResponseEntity<?> response = userController.login(data);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody().toString().contains("Login Failed"));
    }

    @Test
    void login_shouldHandleNullEmailInRequestBody() {
        Map<String, String> data = new java.util.HashMap<>();
        data.put("email", null);
        data.put("password", "secret");
        data.put("captcha", "token");
        when(userService.login(org.mockito.ArgumentMatchers.any(), anyString())).thenThrow(new RuntimeException("User not found"));

        ResponseEntity<?> response = userController.login(data);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void login_shouldHandleEmptyRequestBodyFields() {
        Map<String, String> data = Map.of("email", "", "password", "", "captcha", "");
        when(userService.login(anyString(), anyString())).thenThrow(new RuntimeException("User not found"));

        ResponseEntity<?> response = userController.login(data);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }
}
