package com.zeon.common;

import jakarta.validation.constraints.NotNull;
import java.util.List;

/** Corpo de PUT .../order: todos os ids na nova ordem. */
public record ReorderRequest(
        @NotNull(message = "Informe a nova ordem.") List<@NotNull(message = "Id inválido.") Long> ids) {
}
