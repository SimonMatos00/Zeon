package com.zeon.auth;

import com.zeon.auth.AuthDtos.AuthResponse;
import com.zeon.auth.AuthDtos.ChangePasswordRequest;
import com.zeon.auth.AuthDtos.LoginRequest;
import com.zeon.auth.AuthDtos.RegisterRequest;
import com.zeon.auth.AuthDtos.UpdateProfileRequest;
import com.zeon.auth.AuthDtos.UserDto;
import com.zeon.common.ApiException;
import com.zeon.security.JwtService;
import com.zeon.user.AppUser;
import com.zeon.user.AppUserRepository;
import com.zeon.user.Role;
import java.util.Locale;
import java.util.Map;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(AppUserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    /** Cadastro pelo site: sempre nasce como USER. */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) {
            throw ApiException.validation(Map.of("email", "Já existe uma conta com este e-mail."));
        }
        AppUser user = users.save(new AppUser(
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                Role.USER));
        return new AuthResponse(jwtService.issue(user), toDto(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        AppUser user = users.findByEmail(normalizeEmail(request.email()))
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> ApiException.unauthorized("E-mail ou senha inválidos."));
        // só avisa do banimento depois de conferir a senha (não revela isso a quem não é dono da conta)
        if (user.isBanned()) {
            throw ApiException.forbidden(
                    "Esta conta foi suspensa. Se acha que foi um engano, escreva para zeonsuporte@gmail.com.");
        }
        return new AuthResponse(jwtService.issue(user), toDto(user));
    }

    /** Dados atualizados de quem está logado (o papel pode ter mudado depois do login). */
    @Transactional(readOnly = true)
    public UserDto me(Long userId) {
        return users.findById(userId).filter(u -> !u.isBanned()).map(AuthService::toDto)
                .orElseThrow(() -> ApiException.unauthorized("Entre para continuar."));
    }

    /**
     * Troca a senha de quem está logado. Erro de senha atual volta como 400 no campo
     * (e não 401), para o site não achar que a sessão venceu.
     */
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Entre para continuar."));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.validation(Map.of("currentPassword", "Senha atual incorreta."));
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw ApiException.validation(Map.of("newPassword", "Escolha uma senha diferente da atual."));
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    /** Muda o nome de exibição de quem está logado. Devolve os dados atualizados. */
    @Transactional
    public UserDto updateProfile(Long userId, UpdateProfileRequest request) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Entre para continuar."));
        // espaços repetidos viram um só ("Ana   Paula" → "Ana Paula")
        String name = request.name().trim().replaceAll("\\s+", " ");
        if (name.length() < 2) {
            throw ApiException.validation(Map.of("name", "Use entre 2 e 80 caracteres."));
        }
        user.setName(name);
        return toDto(user);
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public static UserDto toDto(AppUser user) {
        return new UserDto(user.getId(), user.getName(), user.getEmail(), user.getRole().name(),
                user.isOwner(), user.mayManageAdmins(), user.getCreatedAt());
    }
}
