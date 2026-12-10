package com.puruz.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class PuruzApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(PuruzApiApplication.class, args);
    }
}
