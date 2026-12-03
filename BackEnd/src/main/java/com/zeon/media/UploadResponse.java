package com.zeon.media;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Resposta 201 de POST /api/admin/uploads. width e height só vêm para imagens. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record UploadResponse(
        String url,
        String kind,
        String contentType,
        long size,
        Integer width,
        Integer height) {
}
