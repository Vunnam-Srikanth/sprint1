package com.paypilot.service;

import static org.mockito.Mockito.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

/**
 * Unit tests for {@link EmailService}.
 */
@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

    @Mock
    private JavaMailSender javaMailSender;

    @InjectMocks
    private EmailService emailService;

    @Test
    void send_shouldCallJavaMailSenderWithCorrectMessage() {
        emailService.send("john@example.com", "Subject", "Body");

        verify(javaMailSender).send(argThat((SimpleMailMessage msg) ->
                "john@example.com".equals(msg.getTo()[0])
                        && "Subject".equals(msg.getSubject())
                        && "Body".equals(msg.getText())
        ));
    }
}
