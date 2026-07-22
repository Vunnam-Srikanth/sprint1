package com.paypilot.service;


import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.stereotype.Service;

import com.paypilot.entity.User;

import com.paypilot.repository.UserRepository;


@Service

public class UserServiceImp implements UserService {


    @Autowired

    private UserRepository userRepository;


    @Autowired

    private CaptchaService captchaService;


    @Autowired

    private EmailService emailService;


    @Autowired

    private ForgetPasswordService forgetPasswordService;


    @Override

    public User signup(User user) {

        Optional<User> existingUser = userRepository.findByEmail(user.getEmail());


        if (existingUser.isPresent()) {

            throw new RuntimeException("User already exists");

        }


        return userRepository.save(user);

    }


    @Override

    public User login(String email, String password) {

        Optional<User> user = userRepository.findByEmail(email);


        if (user.isEmpty()) {

            throw new RuntimeException("User not found");

        }


        if (!user.get().getPassword().equals(password)) {

            throw new RuntimeException("Invalid password");

        }


        return user.get();

    }


    @Override

    public void generateAndSendOTP(String email) {

        forgetPasswordService.generateAndSendOTP(email);

    }


    @Override

    public void verifyOtpAndReset(String email, String otp, String newPassword) {

        forgetPasswordService.verifyOtpAndReset(email, otp, newPassword);

    }


    @Override

    public void send(String to, String subject, String text) {

        emailService.send(to, subject, text);

    }


    @Override

    public boolean verifyCaptcha(String token) {

        return captchaService.verifyCaptcha(token);

    }


    @Override

    public User getUserById(Long id) {

        return userRepository.findById(id)

                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));

    }

}
 