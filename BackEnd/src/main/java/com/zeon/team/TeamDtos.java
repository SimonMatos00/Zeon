package com.zeon.team;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class TeamDtos {

    private TeamDtos() {}

    /** Corpo de POST e PUT de /api/admin/team. */
    public record MemberRequest(
            @NotBlank(message = "Informe o nome.") @Size(max = 60, message = "Use até 60 caracteres.") String name,
            @NotBlank(message = "Informe o cargo.") @Size(max = 40, message = "Use até 40 caracteres.") String role,
            @NotBlank(message = "Envie a foto.")
            @Pattern(regexp = "^https?://\\S+$", message = "Use uma URL válida.") String photoUrl,
            @Size(max = 300, message = "Use até 300 caracteres.") String description,
            @Pattern(regexp = "^$|^https?://\\S+$", message = "Use uma URL válida.") String backgroundUrl,
            @Size(max = 200, message = "Use até 200 caracteres.") String leftText,
            @Size(max = 200, message = "Use até 200 caracteres.") String rightText,
            Boolean published) {}

    /**
     * Resposta de integrante. Campos só de admin (published, createdAt, updatedAt)
     * ficam null na visão pública e somem do JSON.
     */
    public record MemberResponse(
            Long id,
            String name,
            String role,
            String photoUrl,
            String description,
            String backgroundUrl,
            String leftText,
            String rightText,
            Boolean published,
            Integer order,
            Instant createdAt,
            Instant updatedAt) {

        public static MemberResponse of(TeamMember m, boolean admin) {
            return new MemberResponse(
                    m.getId(),
                    m.getName(),
                    m.getRole(),
                    m.getPhotoUrl(),
                    m.getDescription(),
                    m.getBackgroundUrl(),
                    m.getLeftText(),
                    m.getRightText(),
                    admin ? m.isPublished() : null,
                    m.getSortOrder(),
                    admin ? m.getCreatedAt() : null,
                    admin ? m.getUpdatedAt() : null);
        }
    }
}
