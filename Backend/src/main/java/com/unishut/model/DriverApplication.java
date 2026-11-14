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
    @Lob @Column(nullable = false)
    private byte[] idCard;
    private Instant submittedAt;
    private String status;

    protected DriverApplication() {}

    public DriverApplication(String name, String staffId, String email, String mobile, String pinHash, byte[] idCard) {
        this.name = name;
        this.staffId = staffId;
        this.email = email;
        this.mobile = mobile;
        this.pinHash = pinHash;
        this.idCard = idCard;
        this.submittedAt = Instant.now();
        this.status = "PENDING";
    }
}
