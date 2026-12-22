package com.prowider.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "rotation_states")
public class RotationState {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "service_code", nullable = false, unique = true, length = 50)
    private String serviceCode;

    @Column(name = "next_index", nullable = false)
    private int nextIndex = 0;

    public RotationState() {}

    public RotationState(String serviceCode, int nextIndex) {
        this.serviceCode = serviceCode;
        this.nextIndex = nextIndex;
    }

    public Long getId() { return id; }
    public String getServiceCode() { return serviceCode; }
    public void setServiceCode(String serviceCode) { this.serviceCode = serviceCode; }
    public int getNextIndex() { return nextIndex; }
    public void setNextIndex(int nextIndex) { this.nextIndex = nextIndex; }
}
