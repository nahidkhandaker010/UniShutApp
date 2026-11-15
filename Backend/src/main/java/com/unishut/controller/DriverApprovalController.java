package com.unishut.controller;

import com.unishut.exception.BadRequestException;
import com.unishut.exception.ResourceNotFoundException;
import com.unishut.model.DriverApplication;
import com.unishut.model.AdminActivity;
import com.unishut.repository.AdminActivityRepository;
import org.springframework.security.core.Authentication;
import com.unishut.repository.DriverApplicationRepository;
import com.unishut.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/admin/driver-applications")
@PreAuthorize("hasRole('ADMIN')")
public class DriverApprovalController {
    private final DriverApplicationRepository applications;
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final AdminActivityRepository activity;

    public DriverApprovalController(DriverApplicationRepository applications, UserRepository users, PasswordEncoder passwords, AdminActivityRepository activity) {
        this.applications = applications;
        this.users = users;
        this.passwords = passwords;
        this.activity = activity;
    }

    @GetMapping
    public List<DriverApplication.Summary> list() {
        return applications.summaries();
    }

    @GetMapping("/{id}/photo")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> photo(@PathVariable Long id) {
        byte[] bytes = applications.findById(id).orElseThrow(() -> new ResourceNotFoundException("Application not found.")).photo();
        MediaType type = bytes[0] == (byte) 137 ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(type).body(bytes);
    }

    public record Approval(String initialPassword) {}

    @PostMapping("/{id}/approve")
    @Transactional
    public DriverApplication.Summary approve(@PathVariable Long id, @RequestBody(required = false) Approval approval, Authentication authentication) {
        DriverApplication application = applications.lockById(id).orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        var summary = application.summary();
        if (!"PENDING".equals(summary.status())) throw new BadRequestException("This application has already been approved.");
        if (users.existsByEmail(summary.email()) || users.existsByUniversityId(summary.staffId())) {
            throw new BadRequestException("A user already exists with this email or staff ID.");
        }
        String initialHash = null;
        if (!summary.passwordReady()) {
            String password = approval == null ? null : approval.initialPassword();
            DriverApplicationController.validatePassword(password);
            initialHash = passwords.encode(password);
        }
        try {
            users.saveAndFlush(application.approve(initialHash));
        } catch (DataIntegrityViolationException conflict) {
            throw new BadRequestException("A user already exists with this email or staff ID.");
        }
        Long actorId = users.findByEmail(authentication.getName()).orElseThrow().getId();
        activity.save(new AdminActivity(actorId,"DRIVER_APPLICATION_APPROVED",id,null,null));
        return application.summary();
    }
}
