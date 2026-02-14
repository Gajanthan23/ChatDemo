package com.example.chat_backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.beans.Customizer;

@Configuration
public class SecurityConfig<InMemoryUserDetailsManager, SecurityFilterChain> {

    @Bean
    public InMemoryUserDetailsManager inMemoryUsers() {
        // Start empty; users are added via /register
        return new InMemoryUserDetailsManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        // For dev/demo:
        http.csrf(csrf -> csrf.disable());
        http.cors(Customizer.withDefaults());

        http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/ws/**").permitAll()
                .anyRequest().permitAll()
        );

        return http.build();
    }
}