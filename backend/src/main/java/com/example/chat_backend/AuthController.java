package com.example.chat_backend;

import com.example.chat_backend.config.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api/auth")
public class AuthController<InMemoryUserDetailsManager> {

    private final InMemoryUserDetailsManager users;
    private final JwtService jwtService;

    public AuthController(InMemoryUserDetailsManager users, JwtService jwtService) {
        this.users = users;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthRequest req) {
        String username = req.username().trim().toLowerCase();

        if (users.userExists(username)) {
            return ResponseEntity.badRequest().body(new AuthResponse(null, "User already exists"));
        }

        // NOTE: for demo. In production, you should hash password properly.
        UserDetails u = User.withUsername(username)
                .password("{noop}" + req.password())
                .roles("USER")
                .build();

        users.createUser(u);

        String token = jwtService.generateToken(username);
        return ResponseEntity.ok(new AuthResponse(token, "registered"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest req) {
        String username = req.username().trim().toLowerCase();

        if (!users.userExists(username)) {
            return ResponseEntity.status(401).body(new AuthResponse(null, "Invalid credentials"));
        }

        UserDetails u = users.loadUserByUsername(username);
        String expected = u.getPassword().replace("{noop}", "");

        if (!expected.equals(req.password())) {
            return ResponseEntity.status(401).body(new AuthResponse(null, "Invalid credentials"));
        }

        String token = jwtService.generateToken(username);
        return ResponseEntity.ok(new AuthResponse(token, "logged_in"));
    }

    public record AuthRequest(String username, String password) {}
    public record AuthResponse(String token, String status) {}
}
