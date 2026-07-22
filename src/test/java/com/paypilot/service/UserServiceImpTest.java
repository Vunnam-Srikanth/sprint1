package com.paypilot.service;

import static org.junit.jupiter.api.Assertions.*;

import java.lang.reflect.Field;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mail.SimpleMailMessage;
import com.paypilot.entity.User;
import com.paypilot.entity.PasswordResetToken;
import com.paypilot.repository.UserRepository;

class UserServiceImpTest {

    private UserServiceImp userService;
    private UserRepository userRepository;
    private FakeCaptchaService captchaService;
    private FakeEmailService emailService;
    private FakeForgetPasswordService forgetPasswordService;

    private User sampleUser;

    @BeforeEach
    void setUp() throws Exception {
        userRepository = createUserRepositoryProxy();
        captchaService = new FakeCaptchaService();
        emailService = new FakeEmailService();
        forgetPasswordService = new FakeForgetPasswordService();

        userService = new UserServiceImp();

        setField(userService, "userRepository", userRepository);
        setField(userService, "captchaService", captchaService);
        setField(userService, "emailService", emailService);
        setField(userService, "forgetPasswordService", forgetPasswordService);

        sampleUser = new User();
        sampleUser.setId(1L);
        sampleUser.setName("John");
        sampleUser.setEmail("john@example.com");
        sampleUser.setPassword("secret");
    }

    @Test
    void signup_shouldSaveNewUser() {
        User saved = userService.signup(sampleUser);

        assertNotNull(saved);
        assertEquals(1L, saved.getId());
        assertEquals("john@example.com", saved.getEmail());
    }

    @Test
    void signup_shouldThrowWhenUserAlreadyExists() {
        userRepository.save(sampleUser);

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.signup(sampleUser));

        assertEquals("User already exists", ex.getMessage());
    }

    @Test
    void login_shouldReturnUserOnSuccess() {
        userRepository.save(sampleUser);

        User loggedIn = userService.login("john@example.com", "secret");

        assertNotNull(loggedIn);
        assertEquals("john@example.com", loggedIn.getEmail());
    }

    @Test
    void login_shouldThrowWhenUserNotFound() {
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.login("missing@example.com", "secret"));

        assertEquals("User not found", ex.getMessage());
    }

    @Test
    void login_shouldThrowWhenPasswordInvalid() {
        userRepository.save(sampleUser);

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.login("john@example.com", "wrong"));

        assertEquals("Invalid password", ex.getMessage());
    }

    @Test
    void generateAndSendOTP_shouldDelegateToForgetPasswordService() {
        userRepository.save(sampleUser);
        forgetPasswordService.setShouldThrow(false);

        userService.generateAndSendOTP("john@example.com");

        assertEquals(1, forgetPasswordService.getGenerateAndSendOTPCalls().size());
        assertEquals("john@example.com", forgetPasswordService.getGenerateAndSendOTPCalls().get(0));
    }

    @Test
    void generateAndSendOTP_shouldThrowWhenUserNotFound() {
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.generateAndSendOTP("missing@example.com"));

        assertEquals("User not found", ex.getMessage());
    }

    @Test
    void verifyOtpAndReset_shouldDelegateToForgetPasswordService() {
        userRepository.save(sampleUser);
        forgetPasswordService.setShouldThrow(false);
        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(1L);
        token.setOtp("123456");
        token.setExpiryDate(java.time.LocalDateTime.now().plusMinutes(10));
        forgetPasswordService.setLatestToken(token);

        userService.verifyOtpAndReset("john@example.com", "123456", "newPass");

        assertEquals(1, forgetPasswordService.getVerifyOtpAndResetCalls().size());
        assertEquals("john@example.com", forgetPasswordService.getVerifyOtpAndResetCalls().get(0).getEmail());
    }

    @Test
    void verifyOtpAndReset_shouldThrowWhenUserNotFound() {
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.verifyOtpAndReset("missing@example.com", "123456", "newPass"));

        assertEquals("User not found", ex.getMessage());
    }

    @Test
    void send_shouldDelegateToEmailService() {
        userService.send("john@example.com", "Subject", "Body");

        assertEquals(1, emailService.getSentEmails().size());
        assertEquals("john@example.com", emailService.getSentEmails().get(0).getTo()[0]);
        assertEquals("Subject", emailService.getSentEmails().get(0).getSubject());
        assertEquals("Body", emailService.getSentEmails().get(0).getText());
    }

    @Test
    void verifyCaptcha_shouldDelegateToCaptchaServiceAndReturnTrue() {
        captchaService.setVerificationResult(true);

        assertTrue(userService.verifyCaptcha("token"));
    }

    @Test
    void verifyCaptcha_shouldDelegateToCaptchaServiceAndReturnFalse() {
        captchaService.setVerificationResult(false);

        assertFalse(userService.verifyCaptcha("token"));
    }

    private void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = UserServiceImp.class.getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }

    private UserRepository createUserRepositoryProxy() {
        Map<Long, User> users = new HashMap<>();
        Map<String, User> emailIndex = new HashMap<>();
        long[] idSequence = {1};

        InvocationHandler handler = (proxy, method, args) -> {
            String methodName = method.getName();

            if (methodName.equals("save") && args != null && args.length == 1) {
                User entity = (User) args[0];
                if (entity.getId() == null) {
                    entity.setId(idSequence[0]++);
                }
                users.put(entity.getId(), entity);
                emailIndex.put(entity.getEmail(), entity);
                return entity;
            }

            if (methodName.equals("findByEmail") && args != null && args.length == 1) {
                return Optional.ofNullable(emailIndex.get((String) args[0]));
            }

            if (methodName.equals("insert") && args != null && args.length == 1) {
                return method.invoke(proxy, args);
            }

            if (methodName.equals("insert") && args != null && args.length > 1) {
                return args[0];
            }

            if (methodName.equals("findById") && args != null && args.length == 1) {
                return Optional.ofNullable(users.get((Long) args[0]));
            }

            if (methodName.equals("existsById") && args != null && args.length == 1) {
                return users.containsKey((Long) args[0]);
            }

            if (methodName.equals("findAll") && args != null && args.length == 0) {
                return new ArrayList<>(users.values());
            }

            if (methodName.equals("findAllById") && args != null && args.length == 1) {
                List<User> result = new ArrayList<>();
                for (Long id : (Iterable<Long>) args[0]) {
                    User user = users.get(id);
                    if (user != null) result.add(user);
                }
                return result;
            }

            if (methodName.equals("count") && args != null && args.length == 0) {
                return (long) users.size();
            }

            if (methodName.equals("deleteById") && args != null && args.length == 1) {
                User user = users.remove((Long) args[0]);
                if (user != null) emailIndex.remove(user.getEmail());
                return null;
            }

            if (methodName.equals("delete") && args != null && args.length == 1) {
                User entity = (User) args[0];
                if (entity.getId() != null) {
                    Map<Long, User> usersMap = users;
                    Map<String, User> emailMap = emailIndex;
                    Long id = entity.getId();
                    User user = usersMap.remove(id);
                    if (user != null) emailMap.remove(user.getEmail());
                }
                return null;
            }

            if (methodName.equals("deleteAllById") && args != null && args.length == 1) {
                for (Long id : (Iterable<Long>) args[0]) {
                    User user = users.remove(id);
                    if (user != null) emailIndex.remove(user.getEmail());
                }
                return null;
            }

            if (methodName.equals("deleteAll") && args != null && args.length == 1) {
                for (User entity : (Iterable<User>) args[0]) {
                    if (entity.getId() != null) {
                        User user = users.remove(entity.getId());
                        if (user != null) emailIndex.remove(user.getEmail());
                    }
                }
                return null;
            }

            if (methodName.equals("deleteAll") && args != null && args.length == 0) {
                users.clear();
                emailIndex.clear();
                return null;
            }

            return null;
        };

        return (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(),
                new Class<?>[]{UserRepository.class},
                handler
        );
    }

    private static class FakeCaptchaService extends CaptchaService {
        private boolean verificationResult;

        void setVerificationResult(boolean result) {
            this.verificationResult = result;
        }

        @Override
        public boolean verifyCaptcha(String token) {
            return verificationResult;
        }
    }

    private static class FakeEmailService extends EmailService {
        private final List<SimpleMailMessage> sentEmails = new ArrayList<>();

        List<SimpleMailMessage> getSentEmails() {
            return sentEmails;
        }

        @Override
        public void send(String to, String subject, String text) {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject(subject);
            message.setText(text);
            sentEmails.add(message);
        }
    }

    private static class FakeForgetPasswordService extends ForgetPasswordService {
        private boolean shouldThrow = true;
        private PasswordResetToken latestToken;
        private final List<String> generateAndSendOTPCalls = new ArrayList<>();
        private final List<OtpResetRequest> verifyOtpAndResetCalls = new ArrayList<>();

        void setShouldThrow(boolean shouldThrow) {
            this.shouldThrow = shouldThrow;
        }

        void setLatestToken(PasswordResetToken token) {
            this.latestToken = token;
        }

        List<String> getGenerateAndSendOTPCalls() {
            return generateAndSendOTPCalls;
        }

        List<OtpResetRequest> getVerifyOtpAndResetCalls() {
            return verifyOtpAndResetCalls;
        }

        @Override
        public void generateAndSendOTP(String email) {
            if (shouldThrow) {
                throw new RuntimeException("User not found");
            }
            generateAndSendOTPCalls.add(email);
        }

        @Override
        public void verifyOtpAndReset(String email, String otp, String newPassword) {
            if (shouldThrow) {
                throw new RuntimeException("User not found");
            }
            verifyOtpAndResetCalls.add(new OtpResetRequest(email, otp, newPassword));
        }

        static class OtpResetRequest {
            private final String email;
            private final String otp;
            private final String newPassword;

            OtpResetRequest(String email, String otp, String newPassword) {
                this.email = email;
                this.otp = otp;
                this.newPassword = newPassword;
            }

            String getEmail() { return email; }
            String getOtp() { return otp; }
            String getNewPassword() { return newPassword; }
        }
    }
}
