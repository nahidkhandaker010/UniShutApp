package com.unishut.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "driver_applications")
public class DriverApplication {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 100)
    private String name;
    @Column(nullable = false, unique = true, length = 50)
    private String staffId;
    @Column(nullable = false, unique = true, length = 150)
    private String email;
    @Column(nullable = false, length = 14)
    private String mobile;
    @Column(nullable = false)
    private String pinHash;
    // Previously submitted applications may not have a password yet.
    private String passwordHash;
    @Lob @Column(nullable = false)
    private byte[] idCard;
    private Instant submittedAt;
    private String status;

    public record Summary(Long id, String name, String staffId, String email,
                          String mobile, Instant submittedAt, String status, boolean passwordReady) {}

    public Summary summary() {
        return new Summary(id, name, staffId, email, mobile, submittedAt, status, passwordHash != null);
    }

    public byte[] photo() { return idCard; }

    public User approve(String initialPasswordHash) {
        if (!"PENDING".equals(status)) {
            throw new com.unishut.exception.BadRequestException("This application has already been approved.");
        }
        String hash = passwordHash == null ? initialPasswordHash : passwordHash;
        if (hash == null) {
            throw new com.unishut.exception.BadRequestException("Set an initial password for this older application.");
        }
        User user = new User(name, email, hash, "DRIVER", staffId);
        user.setQueueRulesAccepted(true);
        status = "APPROVED";
        return user;
    }

    protected DriverApplication() {}

    public DriverApplication(String name, String staffId, String email, String mobile, String pinHash, String passwordHash, byte[] idCard) {
        this.name = name;
        this.staffId = staffId;
        this.email = email;
        this.mobile = mobile;
        this.pinHash = pinHash;
        this.passwordHash = passwordHash;
        this.idCard = idCard;
        this.submittedAt = Instant.now();
        this.status = "PENDING";
    }
}
