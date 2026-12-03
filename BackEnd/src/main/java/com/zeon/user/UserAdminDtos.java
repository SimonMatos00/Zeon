package com.zeon.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class UserAdminDtos {

    private UserAdminDtos() {}

    /** Linha da lista de usuários no painel. */
    public record UserRow(Long id, String name, String email, String role,
                          boolean owner, boolean canManageAdmins, Instant createdAt,
                          boolean banned, Instant bannedAt, String banReason) {

        static UserRow of(AppUser u) {
            return new UserRow(u.getId(), u.getName(), u.getEmail(), u.getRole().name(),
                    u.isOwner(), u.isCanManageAdmins(), u.getCreatedAt(),
                    u.isBanned(), u.getBannedAt(), u.getBanReason());
        }
    }

    public record RoleRequest(@NotNull(message = "Informe o papel.") Role role) {}

    public record PermissionRequest(@NotNull(message = "Informe sim ou não.") Boolean canManageAdmins) {}

    /** Conta criada pelo painel. role vazio = USER. */
    public record CreateUserRequest(
            @NotBlank(message = "Informe o nome.")
            @Size(min = 2, max = 80, message = "Use entre 2 e 80 caracteres.") String name,
            @NotBlank(message = "Informe o e-mail.") @Email(message = "Informe um e-mail válido.")
            @Size(max = 120, message = "Use até 120 caracteres.") String email,
            @NotBlank(message = "Informe a senha.")
            @Size(min = 8, max = 72, message = "Use entre 8 e 72 caracteres.") String password,
            Role role) {}

    /** Motivo opcional, só aparece no painel. */
    public record BanRequest(@Size(max = 200, message = "Use até 200 caracteres.") String reason) {}
}
