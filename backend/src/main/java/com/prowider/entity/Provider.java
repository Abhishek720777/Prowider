package com.prowider.entity;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "providers")
public class Provider {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "monthly_quota", nullable = false)
    private int monthlyQuota = 10;

    @Column(name = "leads_received_count", nullable = false)
    private int leadsReceivedCount = 0;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "subscription_status", nullable = false, length = 30)
    private String subscriptionStatus = "ACTIVE";

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "provider_services",
        joinColumns = @JoinColumn(name = "provider_id"),
        inverseJoinColumns = @JoinColumn(name = "service_id")
    )
    private Set<ServiceEntity> services = new HashSet<>();

    public Provider() {}

    public Provider(String code, String name, int monthlyQuota) {
        this.code = code;
        this.name = name;
        this.monthlyQuota = monthlyQuota;
    }

    public int getRemainingQuota() {
        return Math.max(0, monthlyQuota - leadsReceivedCount);
    }

    public boolean hasAvailableQuota() {
        return active && leadsReceivedCount < monthlyQuota;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getMonthlyQuota() { return monthlyQuota; }
    public void setMonthlyQuota(int monthlyQuota) { this.monthlyQuota = monthlyQuota; }
    public int getLeadsReceivedCount() { return leadsReceivedCount; }
    public void setLeadsReceivedCount(int leadsReceivedCount) { this.leadsReceivedCount = leadsReceivedCount; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getSubscriptionStatus() { return subscriptionStatus; }
    public void setSubscriptionStatus(String subscriptionStatus) { this.subscriptionStatus = subscriptionStatus; }
    public Set<ServiceEntity> getServices() { return services; }
    public void setServices(Set<ServiceEntity> services) { this.services = services; }
}
