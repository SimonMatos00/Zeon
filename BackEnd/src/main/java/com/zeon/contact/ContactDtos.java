package com.zeon.contact;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class ContactDtos {

    private ContactDtos() {}

    /** Corpo de POST /api/contact: serviços escolhidos e a mensagem. */
    public record IdeaRequest(
            @Size(max = 5, message = "Escolha até 5 serviços.")
            List<@NotBlank(message = "Serviço inválido.") @Size(max = 60, message = "Serviço inválido.") String> services,
            @NotBlank(message = "Conte um pouco mais sobre a sua ideia.")
            @Size(max = 2000, message = "Use até 2000 caracteres.") String message) {}

    public record IdeaCreated(Long id) {}
}
