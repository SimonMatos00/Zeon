package com.zeon.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "zeon")
public record ZeonProperties(Uploads uploads, Jwt jwt, BootstrapAdmin bootstrapAdmin) {

    public record Uploads(String dir, String publicBaseUrl) {}

    public record Jwt(String secret, long expirationHours) {}

    public record BootstrapAdmin(String email, String password) {}
}
