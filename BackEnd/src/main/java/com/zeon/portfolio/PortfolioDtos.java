package com.zeon.portfolio;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class PortfolioDtos {

    private PortfolioDtos() {}

    /**
     * Corpo de POST e PUT do portfólio. Campos comuns são validados aqui;
     * os de cada categoria são validados no PortfolioService.
     */
    public record ItemRequest(
            @NotBlank(message = "Informe o título.") @Size(max = 60, message = "Use até 60 caracteres.") String title,
            @NotBlank(message = "Informe o tipo.") @Size(max = 30, message = "Use até 30 caracteres.") String type,
            @NotNull(message = "Informe o ano.") Integer year,
            @NotBlank(message = "Informe a descrição.")
            @Size(max = 300, message = "Use até 300 caracteres.") String description,
            @Size(max = 6, message = "Use até 6 tags.")
            List<@NotBlank(message = "Tag vazia.")
                 @Size(max = 24, message = "Use até 24 caracteres por tag.") String> tags,
            Boolean published,

            @Pattern(regexp = "^$|^https?://\\S+$", message = "Use uma URL válida.") String imageUrl,
            List<String> palette,

            @Pattern(regexp = "^$|^https?://\\S+$", message = "Use uma URL válida.") String coverUrl,
            @Size(max = 10, message = "Use até 10 capturas de tela.")
            List<@NotBlank(message = "Use uma URL válida.")
                 @Pattern(regexp = "^https?://\\S+$", message = "Use uma URL válida.") String> imageUrls,
            @Pattern(regexp = "^$|^https?://\\S+$", message = "Use uma URL válida.") String videoUrl,
            @Pattern(regexp = "^$|^https://\\S+$", message = "O site precisa começar com https://.") String siteUrl,
            String duration) {}

    /** Item de portfólio. Campos só de admin ficam null na visão pública e somem do JSON. */
    public record ItemResponse(
            Long id,
            String title,
            String type,
            Integer year,
            String description,
            List<String> tags,
            Boolean published,
            Integer order,
            Instant createdAt,
            Instant updatedAt,
            String imageUrl,
            List<String> palette,
            String coverUrl,
            List<String> imageUrls,
            String videoUrl,
            String siteUrl,
            String duration) {

        /** Chamar só dentro de transação: copia as coleções preguiçosas. */
        public static ItemResponse of(PortfolioItem i, boolean admin) {
            PortfolioCategory c = i.getCategory();
            boolean design = c == PortfolioCategory.DESIGN;
            boolean web = c == PortfolioCategory.WEB;
            boolean video = c == PortfolioCategory.VIDEO;
            return new ItemResponse(
                    i.getId(),
                    i.getTitle(),
                    i.getType(),
                    i.getYear(),
                    i.getDescription(),
                    List.copyOf(i.getTags()),
                    admin ? i.isPublished() : null,
                    i.getSortOrder(),
                    admin ? i.getCreatedAt() : null,
                    admin ? i.getUpdatedAt() : null,
                    design ? i.getImageUrl() : null,
                    design ? List.copyOf(i.getPalette()) : null,
                    design ? null : i.getCoverUrl(),
                    web ? List.copyOf(i.getImageUrls()) : null,
                    i.getVideoUrl(),
                    web ? i.getSiteUrl() : null,
                    video ? i.getDuration() : null);
        }
    }
}
