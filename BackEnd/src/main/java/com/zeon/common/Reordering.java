package com.zeon.common;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.ObjIntConsumer;

public final class Reordering {

    private Reordering() {}

    /**
     * Regrava a ordem (1..n) conforme a lista de ids. Exige que os ids cubram
     * exatamente os itens atuais, sem repetição.
     */
    public static <T> void apply(List<T> items, List<Long> ids,
                                 Function<T, Long> idOf, ObjIntConsumer<T> setOrder) {
        Map<Long, T> byId = new HashMap<>();
        for (T item : items) {
            byId.put(idOf.apply(item), item);
        }
        HashSet<Long> requested = new HashSet<>(ids);
        boolean invalid = ids.size() != items.size()
                || requested.size() != ids.size()
                || !byId.keySet().equals(requested);
        if (invalid) {
            throw ApiException.validation(Map.of("ids", "Envie todos os ids, sem repetir."));
        }
        for (int i = 0; i < ids.size(); i++) {
            setOrder.accept(byId.get(ids.get(i)), i + 1);
        }
    }
}
