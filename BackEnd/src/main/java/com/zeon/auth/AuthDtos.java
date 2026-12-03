package com.zeon.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Informe o nome.") @Size(max = 80, message = "Use até 80 caracteres.") String name,
            @NotBlank(message = "Informe o e-mail.") @Email(message = "Informe um e-mail válido.")
            @Size(max = 120, message = "Use até 120 caracteres.") String email,
            @NotBlank(message = "Informe a senha.") @Size(min = 8, max = 72, message = "Use entre 8 e 72 caracteres.")
            String password) {}

    public record LoginRequest(
            @NotBlank(message = "Informe o e-mail.") String email,
            @NotBlank(message = "Informe a senha.") String password) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Informe a senha atual.") String currentPassword,
            @NotBlank(message = "Informe a nova senha.")
            @Size(min = 8, max = 72, message = "Use entre 8 e 72 caracteres.") String newPassword) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Informe o nome.")
            @Size(min = 2, max = 80, message = "Use entre 2 e 80 caracteres.") String name) {}

    /** owner e canManageAdmins dizem ao front o que mostrar; quem decide de verdade é o servidor. */
    public record UserDto(Long id, String name, String email, String role, boolean owner, boolean canManageAdmins,
                          Instant createdAt) {}

    public record AuthResponse(String token, UserDto user) {}
}
