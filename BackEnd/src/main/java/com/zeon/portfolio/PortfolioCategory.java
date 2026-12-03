package com.zeon.portfolio;

import java.util.Locale;

public enum PortfolioCategory {
    DESIGN,
    WEB,
    VIDEO;

    /** Segmento da URL: design, web ou video. */
    public String path() {
        return name().toLowerCase(Locale.ROOT);
    }
}
