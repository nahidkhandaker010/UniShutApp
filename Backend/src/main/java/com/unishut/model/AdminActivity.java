package com.unishut.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class AdminActivity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Instant occurredAt;
    private Long actorId;
    private String action;
    private Long subjectId;
    private Long tripId;
    @Column(length = 300)
    private String reason;

    protected AdminActivity() {}
    public AdminActivity(Long actorId, String action, Long subjectId, Long tripId, String reason) {
        this.occurredAt = Instant.now();
        this.actorId = actorId;
        this.action = action;
        this.subjectId = subjectId;
        this.tripId = tripId;
        this.reason = reason;
    }
    public Long getId() { return id; }
    public Instant getOccurredAt() { return occurredAt; }
    public Long getActorId() { return actorId; }
    public String getAction() { return action; }
    public Long getSubjectId() { return subjectId; }
    public Long getTripId() { return tripId; }
    public String getReason() { return reason; }
}
