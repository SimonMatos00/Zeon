package com.zeon.common;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

public final class Times {

    private Times() {}

    /** Agora, em segundos inteiros (formato 2026-11-12T14:30:00Z nas respostas). */
    public static Instant now() {
        return Instant.now().truncatedTo(ChronoUnit.SECONDS);
    }
}
