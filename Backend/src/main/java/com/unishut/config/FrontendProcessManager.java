package com.unishut.config;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Starts the Vite development server with the Spring Boot application and
 * stops it when the application shuts down.
 */
@Component
public class FrontendProcessManager {

    private static final Logger log = LoggerFactory.getLogger(FrontendProcessManager.class);

    private final boolean enabled;
    private final String configuredDirectory;
    private Process frontendProcess;

    public FrontendProcessManager(
            @Value("${unishut.frontend.enabled:true}") boolean enabled,
            @Value("${unishut.frontend.directory:}") String configuredDirectory) {
        this.enabled = enabled;
        this.configuredDirectory = configuredDirectory;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void startFrontend() {
        if (!enabled) {
            log.info("Frontend auto-start is disabled");
            return;
        }

        Optional<Path> frontendDirectory = findFrontendDirectory();
        if (frontendDirectory.isEmpty()) {
            log.error("Could not locate the frontend package.json. "
                    + "Set unishut.frontend.directory to the Frontend directory.");
            return;
        }

        String npmCommand = System.getProperty("os.name", "")
                .toLowerCase(Locale.ROOT)
                .contains("win") ? "npm.cmd" : "npm";

        try {
            frontendProcess = new ProcessBuilder(npmCommand.equals("npm.cmd")
                    ? List.of("cmd.exe", "/c", "npm.cmd", "run", "dev:frontend")
                    : List.of("npm", "run", "dev:frontend"))
                    .directory(frontendDirectory.get().toFile())
                    .inheritIO()
                    .start();

            log.info("UniShut frontend is starting at http://localhost:5173");
        } catch (IOException exception) {
            log.error("Could not start the frontend. Make sure Node.js/npm is installed and run "
                    + "'npm install' once inside {}", frontendDirectory.get(), exception);
        }
    }

    private Optional<Path> findFrontendDirectory() {
        Path workingDirectory = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();

        if (!configuredDirectory.isBlank()) {
            Path configuredPath = Path.of(configuredDirectory);
            if (!configuredPath.isAbsolute()) {
                configuredPath = workingDirectory.resolve(configuredPath);
            }
            configuredPath = configuredPath.normalize();
            return hasPackageJson(configuredPath) ? Optional.of(configuredPath) : Optional.empty();
        }

        List<Path> candidates = List.of(
                workingDirectory.resolve("Frontend"),
                
                workingDirectory.resolve("../Frontend")
        );

        return candidates.stream()
                .map(path -> path.toAbsolutePath().normalize())
                .filter(this::hasPackageJson)
                .findFirst();
    }

    private boolean hasPackageJson(Path directory) {
        return Files.isRegularFile(directory.resolve("package.json"));
    }

    @PreDestroy
    public void stopFrontend() {
        if (frontendProcess == null || !frontendProcess.isAlive()) {
            return;
        }

        frontendProcess.descendants().forEach(ProcessHandle::destroy);
        frontendProcess.destroy();
        log.info("UniShut frontend stopped");
    }
}
