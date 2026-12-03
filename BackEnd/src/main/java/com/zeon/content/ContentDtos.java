package com.zeon.content;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class ContentDtos {

    private ContentDtos() {}

    /** Cena de entrada: frase embaixo da marca e duas linhas à direita. */
    public record EntryDto(
            @NotBlank(message = "Informe a frase de entrada.")
            @Size(max = 60, message = "Use até 60 caracteres.") String tagline,
            @NotNull(message = "Informe as duas linhas laterais.")
            @Size(min = 2, max = 2, message = "Informe exatamente 2 linhas.")
            List<@NotBlank(message = "Preencha esta linha.")
                 @Size(max = 40, message = "Use até 40 caracteres.") String> sideLines) {}

    public record HeroDto(
            @NotBlank(message = "Envie o vídeo do hero.")
            @Pattern(regexp = "^https?://\\S+$", message = "Use uma URL válida.") String videoUrl,
            @Pattern(regexp = "^$|^https?://\\S+$", message = "Use uma URL válida.") String posterUrl) {}

    public record AboutDto(
            @NotBlank(message = "Preencha o texto de introdução.")
            @Size(max = 900, message = "Use até 900 caracteres.") String intro,
            @NotBlank(message = "Preencha este texto.")
            @Size(max = 900, message = "Use até 900 caracteres.") String whatWeDo,
            @NotBlank(message = "Preencha este texto.")
            @Size(max = 900, message = "Use até 900 caracteres.") String team,
            @NotBlank(message = "Preencha o manifesto.")
            @Size(max = 400, message = "Use até 400 caracteres.") String manifesto) {}

    /** Resposta de GET /api/content. */
    public record ContentResponse(EntryDto entry, HeroDto hero, AboutDto about, Instant updatedAt) {}
}
