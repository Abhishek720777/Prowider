package com.prowider.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "lead_assignments",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_assignment_lead_provider", columnNames = {"lead_id", "provider_id"})
    }
)
public class LeadAssignment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "lead_id", nullable = false)
    private Lead lead;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private Provider provider;

    @Column(name = "assigned_at", nullable = false, updatable = false)
    private Instant assignedAt = Instant.now();

    @Column(name = "notification_status", nullable = false, length = 30)
    private String notificationStatus = "SENT";

    @Column(name = "notification_error", length = 500)
    private String notificationError;

    public LeadAssignment() {}

    public Long getId() { return id; }
    public Lead getLead() { return lead; }
    public void setLead(Lead lead) { this.lead = lead; }
    public Provider getProvider() { return provider; }
    public void setProvider(Provider provider) { this.provider = provider; }
    public Instant getAssignedAt() { return assignedAt; }
    public void setAssignedAt(Instant assignedAt) { this.assignedAt = assignedAt; }
    public String getNotificationStatus() { return notificationStatus; }
    public void setNotificationStatus(String notificationStatus) { this.notificationStatus = notificationStatus; }
    public String getNotificationError() { return notificationError; }
    public void setNotificationError(String notificationError) { this.notificationError = notificationError; }
}
