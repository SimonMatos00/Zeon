package com.zeon.common;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public final class Text {

    private Text() {}

    /** Devolve o valor sem espaços nas pontas, ou null se estiver vazio. */
    public static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    /** Remove itens vazios e espaços das pontas. Nunca devolve null. */
    public static List<String> trimmed(List<String> values) {
        if (values == null) {
            return new ArrayList<>();
        }
        return values.stream()
                .filter(v -> v != null && !v.isBlank())
                .map(String::trim)
                .collect(Collectors.toCollection(ArrayList::new));
    }
}
