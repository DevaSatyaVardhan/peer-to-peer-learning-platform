package com.anu.peerlearning.config;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.upload.dir:}")
    private String configuredUploadDir;

    /**
     * Resolves the upload directory consistently whether the backend is launched from
     * the repo subdirectory (`peer-to-peer/backend`) or the parent folder (`peer-to-peer`).
     */
    @Bean
    public Path uploadDirectory() {
        if (configuredUploadDir != null && !configuredUploadDir.isBlank()) {
            return Paths.get(configuredUploadDir).toAbsolutePath().normalize();
        }
        Path currentUploads = Paths.get("uploads").toAbsolutePath().normalize();
        Path parentUploads = Paths.get("..", "uploads").toAbsolutePath().normalize();
        if (!Files.isDirectory(currentUploads) && Files.isDirectory(parentUploads)) {
            return parentUploads;
        }
        return currentUploads;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
            // Allow localhost dev servers and file:// pages (Origin: null) during local development.
            .allowedOriginPatterns("http://localhost:*", "http://127.0.0.1:*", "null")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String primaryLocation = uploadDirectory().toUri().toString();
        if (!primaryLocation.endsWith("/")) {
            primaryLocation += "/";
        }
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(primaryLocation, "file:./uploads/", "file:../uploads/");
    }
}
