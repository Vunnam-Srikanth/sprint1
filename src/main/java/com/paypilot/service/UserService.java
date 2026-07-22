package com.paypilot.service;


import com.paypilot.entity.User;


public interface UserService {


    public User signup(User user);


    public User login(String email, String password);


    public void generateAndSendOTP(String email);


    public void verifyOtpAndReset(String email, String otp, String newPassword);


    public void send(String to, String subject, String text);


    public User getUserById(Long id);


    public boolean verifyCaptcha(String token);

}
 