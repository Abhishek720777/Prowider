package com.prowider.service;

import com.prowider.entity.*;
import com.prowider.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class LeadDistributionService {

    private final LeadRepository leadRepository;
    private final ServiceRepository serviceRepository;
    private final ProviderRepository providerRepository;
    private final LeadAssignmentRepository assignmentRepository;
    private final RotationStateRepository rotationStateRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public LeadDistributionService(LeadRepository leadRepository,
                                   ServiceRepository serviceRepository,
                                   ProviderRepository providerRepository,
                                   LeadAssignmentRepository assignmentRepository,
                                   RotationStateRepository rotationStateRepository,
                                   SimpMessagingTemplate messagingTemplate) {
        this.leadRepository = leadRepository;
        this.serviceRepository = serviceRepository;
        this.providerRepository = providerRepository;
        this.assignmentRepository = assignmentRepository;
        this.rotationStateRepository = rotationStateRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public static class DuplicateLeadException extends RuntimeException {
        public DuplicateLeadException(String message) { super(message); }
    }

    @Transactional
    public Lead submitLead(String customerName, String mobileNumber, String city,
                           String serviceCode, String description, boolean simulateNotificationFailure) {
        ServiceEntity service = serviceRepository.findByCode(serviceCode)
                .orElseThrow(() -> new IllegalArgumentException("Invalid service code: " + serviceCode));

        if (leadRepository.existsByMobileNumberAndServiceId(mobileNumber, service.getId())) {
            throw new DuplicateLeadException("Mobile number " + mobileNumber + " has already submitted an enquiry for " + service.getName());
        }

        Lead lead = new Lead();
        lead.setCustomerName(customerName.trim());
        lead.setMobileNumber(mobileNumber.trim());
        lead.setCity(city.trim());
        lead.setService(service);
        lead.setDescription(description.trim());

        try {
            lead = leadRepository.saveAndFlush(lead);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateLeadException("Mobile number " + mobileNumber + " has already submitted an enquiry for " + service.getName());
        }

        allocateLeadInternal(lead, simulateNotificationFailure);
        broadcastDashboardUpdate("LEAD_CREATED", lead.getId());
        return lead;
    }

    @Transactional
    public Lead retryPendingLead(Long leadId) {
        Lead lead = leadRepository.findById(leadId)
                .orElseThrow(() -> new IllegalArgumentException("Lead not found: " + leadId));
        if (!"PENDING_ALLOCATION".equals(lead.getStatus())) {
            return lead;
        }
        allocateLeadInternal(lead, false);
        broadcastDashboardUpdate("LEAD_RETRIED", lead.getId());
        return lead;
    }

    @Transactional
    public LeadAssignment retryNotification(Long assignmentId) {
        LeadAssignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new IllegalArgumentException("Assignment not found: " + assignmentId));
        if ("SENT".equals(assignment.getNotificationStatus())) {
            return assignment;
        }
        assignment.setNotificationStatus("SENT");
        assignment.setNotificationError(null);
        LeadAssignment saved = assignmentRepository.save(assignment);
        broadcastDashboardUpdate("NOTIFICATION_RETRIED", saved.getLead().getId());
        return saved;
    }

    private void allocateLeadInternal(Lead lead, boolean simulateNotificationFailure) {
        List<Provider> allProviders = providerRepository.findAllForUpdateOrderByIdAsc();
        Map<String, Provider> byCode = allProviders.stream()
                .collect(Collectors.toMap(Provider::getCode, p -> p));

        String serviceCode = lead.getService().getCode();
        List<String> mandatoryCodes;
        List<String> poolCodes;
        int neededFromPool;

        switch (serviceCode) {
            case "SERVICE_1" -> {
                mandatoryCodes = List.of("PROVIDER_1");
                poolCodes = List.of("PROVIDER_2", "PROVIDER_3", "PROVIDER_4");
                neededFromPool = 2;
            }
            case "SERVICE_2" -> {
                mandatoryCodes = List.of("PROVIDER_5");
                poolCodes = List.of("PROVIDER_6", "PROVIDER_7", "PROVIDER_8");
                neededFromPool = 2;
            }
            case "SERVICE_3" -> {
                mandatoryCodes = List.of("PROVIDER_1", "PROVIDER_4");
                poolCodes = List.of("PROVIDER_2", "PROVIDER_3", "PROVIDER_5", "PROVIDER_6", "PROVIDER_7", "PROVIDER_8");
                neededFromPool = 1;
            }
            default -> throw new IllegalStateException("Unsupported service code: " + serviceCode);
        }

        List<Provider> selected = new ArrayList<>();
        for (String mCode : mandatoryCodes) {
            Provider mp = byCode.get(mCode);
            if (mp == null || !mp.hasAvailableQuota()) {
                String reason = (mp == null)
                        ? "Mandatory provider " + mCode + " not found"
                        : "Mandatory provider " + mp.getName() + " is " + (!mp.isActive() ? "inactive" : "out of monthly quota");
                lead.setStatus("PENDING_ALLOCATION");
                lead.setPendingReason(reason);
                leadRepository.save(lead);
                return;
            }
            selected.add(mp);
        }

        RotationState rotation = rotationStateRepository.findByServiceCodeForUpdate(serviceCode)
                .orElseGet(() -> rotationStateRepository.save(new RotationState(serviceCode, 0)));

        int poolSize = poolCodes.size();
        int startIdx = rotation.getNextIndex() % poolSize;
        int lastUsedOffset = -1;

        for (int i = 0; i < poolSize && selected.size() < 3; i++) {
            int idx = (startIdx + i) % poolSize;
            Provider candidate = byCode.get(poolCodes.get(idx));
            if (candidate != null && candidate.hasAvailableQuota() && !selected.contains(candidate)) {
                selected.add(candidate);
                lastUsedOffset = idx;
            }
        }

        if (selected.size() < 3) {
            lead.setStatus("PENDING_ALLOCATION");
            lead.setPendingReason("Insufficient eligible pool providers with available quota for " + lead.getService().getName());
            leadRepository.save(lead);
            return;
        }

        rotation.setNextIndex((lastUsedOffset + 1) % poolSize);
        rotationStateRepository.save(rotation);

        lead.setStatus("ALLOCATED");
        lead.setPendingReason(null);
        leadRepository.save(lead);

        for (int i = 0; i < selected.size(); i++) {
            Provider p = selected.get(i);
            p.setLeadsReceivedCount(p.getLeadsReceivedCount() + 1);
            providerRepository.save(p);

            LeadAssignment assignment = new LeadAssignment();
            assignment.setLead(lead);
            assignment.setProvider(p);
            if (simulateNotificationFailure && i == 0) {
                assignment.setNotificationStatus("FAILED");
                assignment.setNotificationError("Simulated SMTP/Email gateway timeout");
            } else {
                assignment.setNotificationStatus("SENT");
            }
            assignmentRepository.save(assignment);
        }
    }

    public void broadcastDashboardUpdate(String type, Long entityId) {
        try {
            messagingTemplate.convertAndSend("/topic/dashboard", Map.of(
                    "type", type,
                    "entityId", entityId != null ? entityId : 0,
                    "timestamp", System.currentTimeMillis()
            ));
        } catch (Exception ignored) {
            // Do not fail transaction if WebSocket broadcast has no subscribers
        }
    }
}
