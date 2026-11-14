package com.unishut.controller;

import com.unishut.exception.BadRequestException;
import com.unishut.model.DriverApplication;
import com.unishut.repository.DriverApplicationRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/auth/driver-applications")
public class DriverApplicationController {
    private final DriverApplicationRepository applications;
    private final PasswordEncoder passwords;

    public DriverApplicationController(DriverApplicationRepository applications, PasswordEncoder passwords) {
        this.applications = applications;
        this.passwords = passwords;
    }

    public record Application(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Pattern(regexp = "[A-Za-z0-9-]{4,50}") String staffId,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Pattern(regexp = "1[3-9][0-9]{8}") String mobile,
            @NotBlank @Pattern(regexp = "[0-9]{4}") String pin,
            @AssertTrue boolean agreed) {}

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> submit(@Valid @RequestPart Application application,
                                      @RequestPart MultipartFile idCard) throws IOException {
        String email = application.email().toLowerCase(Locale.ROOT);
        String staffId = application.staffId().toUpperCase(Locale.ROOT);
        if (!email.matches("[^@]+@(?:[a-z0-9-]+\\.)*uiu\\.ac\\.bd")) {
            throw new BadRequestException("Use an official UIU email address.");
        }
        if (applications.existsByEmailOrStaffId(email, staffId)) {
            throw new BadRequestException("An application already exists for this email or staff ID.");
        }
        byte[] photo = AuthController.readIdCard(idCard);
        try {
            applications.saveAndFlush(new DriverApplication(application.name().trim(), staffId, email,
                    "+880" + application.mobile(), passwords.encode(application.pin()), photo));
        } catch (DataIntegrityViolationException conflict) {
            throw new BadRequestException("An application already exists for this email or staff ID.");
        }
        return Map.of("status", "PENDING");
    }
}
