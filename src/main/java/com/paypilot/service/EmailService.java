package com.paypilot.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
* EmailService class.
* This service is used to send emails from the backend.
* In our project, it is mainly used to send OTP emails
* during forgot-password functionality.
*/

@Service

public class EmailService {
    /**
     * JavaMailSender object is injected here automatically by Spring Boot.
     * It is used to send email messages.
     */

    @Autowired
    private JavaMailSender javaMailSender;
    /**
     * This method is used to send an email.
     * @param to      recipient email address
     * @param subject subject of the email
     * @param text    body/content of the email
     */
    public void send(String to, String subject, String text) {
        /**
         * SimpleMailMessage is used to create a simple text email.
         */
        SimpleMailMessage message = new SimpleMailMessage();
        /**
         * Set recipient email address.
         */
        message.setTo(to);
        /**
         * Set email subject.
         */
        message.setSubject(subject);
        /**
         * Set email body text.
         */
        message.setText(text);
        /**
         * Send the email using JavaMailSender.
         */
        javaMailSender.send(message);
    }

}

 
 