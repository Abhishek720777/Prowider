package com.prowider.controller;

import com.prowider.entity.LeadAssignment;
import com.prowider.entity.Provider;
import com.prowider.entity.ServiceEntity;
import com.prowider.repository.LeadAssignmentRepository;
import com.prowider.repository.ProviderRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final ProviderRepository providerRepository;
    private final LeadAssignmentRepository assignmentRepository;

    public DashboardController(ProviderRepository providerRepository,
                               LeadAssignmentRepository assignmentRepository) {
        this.providerRepository = providerRepository;
        this.assignmentRepository = assignmentRepository;
    }

    @GetMapping("/providers")
    public ResponseEntity<?> getProvidersDashboard(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String serviceCode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size
    ) {
        List<Provider> providers = providerRepository.findAllByOrderByIdAsc();
        String q = (search != null) ? search.trim().toLowerCase() : "";
        String svcFilter = (serviceCode != null) ? serviceCode.trim() : "";

        List<Map<String, Object>> result = new ArrayList<>();
        for (Provider p : providers) {
            List<LeadAssignment> allAssignments = assignmentRepository.findByProviderIdOrderByAssignedAtDesc(p.getId());

            List<Map<String, Object>> filteredLeads = allAssignments.stream()
                    .filter(a -> {
                        if (!svcFilter.isEmpty() && !a.getLead().getService().getCode().equals(svcFilter)) {
                            return false;
                        }
                        if (!q.isEmpty()) {
                            String hay = (a.getLead().getCustomerName() + " " +
                                    a.getLead().getMobileNumber() + " " +
                                    a.getLead().getCity() + " " +
                                    a.getLead().getDescription()).toLowerCase();
                            return hay.contains(q);
                        }
                        return true;
                    })
                    .map(a -> Map.<String, Object>of(
                            "assignmentId", a.getId(),
                            "leadId", a.getLead().getId(),
                            "customerName", a.getLead().getCustomerName(),
                            "mobileNumber", a.getLead().getMobileNumber(),
                            "city", a.getLead().getCity(),
                            "serviceType", a.getLead().getService().getName(),
                            "serviceCode", a.getLead().getService().getCode(),
                            "description", a.getLead().getDescription(),
                            "assignedAt", a.getAssignedAt().toString(),
                            "notificationStatus", a.getNotificationStatus()
                    ))
                    .toList();

            int totalFiltered = filteredLeads.size();
            int fromIndex = Math.min(page * size, totalFiltered);
            int toIndex = Math.min(fromIndex + size, totalFiltered);
            List<Map<String, Object>> pagedLeads = filteredLeads.subList(fromIndex, toIndex);

            List<String> servicesOffered = p.getServices().stream()
                    .map(ServiceEntity::getName)
                    .sorted()
                    .toList();

            Map<String, Object> providerData = new LinkedHashMap<>();
            providerData.put("id", p.getId());
            providerData.put("code", p.getCode());
            providerData.put("name", p.getName());
            providerData.put("servicesOffered", servicesOffered);
            providerData.put("monthlyQuota", p.getMonthlyQuota());
            providerData.put("leadsReceivedCount", p.getLeadsReceivedCount());
            providerData.put("remainingQuota", p.getRemainingQuota());
            providerData.put("active", p.isActive());
            providerData.put("subscriptionStatus", p.getSubscriptionStatus());
            providerData.put("totalMatchingLeads", totalFiltered);
            providerData.put("leads", pagedLeads);
            result.add(providerData);
        }
        return ResponseEntity.ok(result);
    }
}
