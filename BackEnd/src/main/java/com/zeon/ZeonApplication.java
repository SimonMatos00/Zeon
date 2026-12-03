package com.zeon;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class ZeonApplication {

    public static void main(String[] args) {
        SpringApplication.run(ZeonApplication.class, args);
    }
}
