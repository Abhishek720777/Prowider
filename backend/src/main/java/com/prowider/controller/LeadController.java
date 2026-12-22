package com.prowider.controller;

import com.prowider.entity.Lead;
import com.prowider.entity.LeadAssignment;
import com.prowider.repository.LeadAssignmentRepository;
import com.prowider.repository.ServiceRepository;
import com.prowider.service.LeadDistributionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class LeadController {

    private final LeadDistributionService leadDistributionService;
    private final ServiceRepository serviceRepository;
    private final LeadAssignmentRepository assignmentRepository;

    public LeadController(LeadDistributionService leadDistributionService,
                          ServiceRepository serviceRepository,
                          LeadAssignmentRepository assignmentRepository) {
        this.leadDistributionService = leadDistributionService;
        this.serviceRepository = serviceRepository;
        this.assignmentRepository = assignmentRepository;
    }

    public record LeadRequest(
            @NotBlank(message = "Customer name is required") String customerName,
            @NotBlank(message = "Mobile number is required")
            @Pattern(regexp = "^[0-9]{10}$", message = "Mobile number must be exactly 10 digits")
            String mobileNumber,
            @NotBlank(message = "City is required") String city,
            @NotBlank(message = "Service type is required") String serviceCode,
            @NotBlank(message = "Description is required")
            @Size(min = 10, max = 500, message = "Description must be between 10 and 500 characters")
            String description,
            Boolean simulateNotificationFailure
    ) {}

    @GetMapping("/services")
    public ResponseEntity<?> getServices() {
        return ResponseEntity.ok(serviceRepository.findAll());
    }

    @PostMapping("/leads")
    public ResponseEntity<?> submitLead(@Valid @RequestBody LeadRequest req) {
        try {
            boolean simFail = Boolean.TRUE.equals(req.simulateNotificationFailure());
            Lead lead = leadDistributionService.submitLead(
                    req.customerName(), req.mobileNumber(), req.city(),
                    req.serviceCode(), req.description(), simFail
            );
            List<LeadAssignment> assignments = assignmentRepository.findByLeadId(lead.getId());
            List<String> assignedProviders = assignments.stream()
                    .map(a -> a.getProvider().getName())
                    .toList();

            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "id", lead.getId(),
                    "status", lead.getStatus(),
                    "pendingReason", lead.getPendingReason() != null ? lead.getPendingReason() : "",
                    "assignedProviders", assignedProviders,
                    "service", lead.getService().getName()
            ));
        } catch (LeadDistributionService.DuplicateLeadException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", ex.getMessage()));
        }
    }
}
