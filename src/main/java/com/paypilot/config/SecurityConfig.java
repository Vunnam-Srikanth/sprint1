package com.paypilot.config;
 
import org.springframework.context.annotation.Bean;

import org.springframework.context.annotation.Configuration;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;

import org.springframework.web.cors.CorsConfiguration;

import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import org.springframework.web.cors.CorsConfigurationSource;

import java.util.Arrays;

import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

import org.springframework.security.crypto.password.PasswordEncoder;
 
@Configuration
@EnableWebSecurity
public class SecurityConfig {
 
    @Bean

    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {

        http

                .csrf(csrf -> csrf.disable())

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers("/api/auth/**").permitAll()

                        .anyRequest().permitAll()

                )

                .formLogin(form -> form.disable())

                .httpBasic(basic -> basic.disable());
 
        return http.build();

    }
 
    @Bean

    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(Arrays.asList("http://localhost:4200")); // Angular origin

        config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));

        config.setAllowedHeaders(Arrays.asList("*"));

        config.setAllowCredentials(true); // only needed if cookies/auth headers
 
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);

        return source;

    }
 
    @Bean

    public PasswordEncoder passwordEncoder() {

        // Tuned for typical server workloads. Adjust as needed.

        int saltLength = 16;     // 16 bytes

        int hashLength = 32;     // 32 bytes

        int parallelism = 1;     // # of threads

        int memoryKb   = 65536;  // 64 MB

        int iterations = 3;      // time cost
 
        return new Argon2PasswordEncoder(saltLength, hashLength, parallelism, memoryKb, iterations);

    }

}

 