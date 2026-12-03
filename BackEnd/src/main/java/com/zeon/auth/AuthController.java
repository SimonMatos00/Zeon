package com.zeon.auth;

import com.zeon.auth.AuthDtos.AuthResponse;
import com.zeon.auth.AuthDtos.LoginRequest;
import com.zeon.auth.AuthDtos.RegisterRequest;
import com.zeon.auth.AuthDtos.ChangePasswordRequest;
import com.zeon.auth.AuthDtos.UpdateProfileRequest;
import com.zeon.auth.AuthDtos.UserDto;
import com.zeon.common.ApiException;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** Troca a senha de quem está logado. Exige token. Responde 204. */
    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal Long userId,
                                               @Valid @RequestBody ChangePasswordRequest request) {
        if (userId == null) {
            throw ApiException.unauthorized("Entre para continuar.");
        }
        authService.changePassword(userId, request);
        return ResponseEntity.noContent().build();
    }

    /** Muda o nome de exibição de quem está logado. Exige token. Devolve o usuário atualizado. */
    @PutMapping("/profile")
    public UserDto updateProfile(@AuthenticationPrincipal Long userId,
                                 @Valid @RequestBody UpdateProfileRequest request) {
        if (userId == null) {
            throw ApiException.unauthorized("Entre para continuar.");
        }
        return authService.updateProfile(userId, request);
    }

    /** Quem está logado, com papel e permissões atuais. Exige token. */
    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal Long userId) {
        if (userId == null) {
            throw ApiException.unauthorized("Entre para continuar.");
        }
        return authService.me(userId);
    }
}
