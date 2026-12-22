package com.prowider.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prowider.entity.*;
import com.prowider.repository.*;
import com.prowider.service.LeadDistributionService;
import com.prowider.service.WebhookService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

@RestController
@RequestMapping("/api/test-tools")
public class TestToolsController {

    private final LeadDistributionService leadDistributionService;
    private final WebhookService webhookService;
    private final ProviderRepository providerRepository;
    private final LeadRepository leadRepository;
    private final LeadAssignmentRepository assignmentRepository;
    private final PaymentEventRepository paymentEventRepository;
    private final ObjectMapper objectMapper;

    public TestToolsController(LeadDistributionService leadDistributionService,
                               WebhookService webhookService,
                               ProviderRepository providerRepository,
                               LeadRepository leadRepository,
                               LeadAssignmentRepository assignmentRepository,
                               PaymentEventRepository paymentEventRepository,
                               ObjectMapper objectMapper) {
        this.leadDistributionService = leadDistributionService;
        this.webhookService = webhookService;
        this.providerRepository = providerRepository;
        this.leadRepository = leadRepository;
        this.assignmentRepository = assignmentRepository;
        this.paymentEventRepository = paymentEventRepository;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/generate-leads")
    public ResponseEntity<?> generateLeads(
            @RequestParam(defaultValue = "1") int count,
            @RequestParam(defaultValue = "SERVICE_1") String serviceCode,
            @RequestParam(defaultValue = "false") boolean simulateNotificationFailure) {
        int safeCount = Math.min(Math.max(count, 1), 50);
        ExecutorService executor = Executors.newFixedThreadPool(Math.min(safeCount, 20));
        AtomicInteger allocated = new AtomicInteger();
        AtomicInteger pending = new AtomicInteger();
        AtomicInteger errors = new AtomicInteger();

        long baseTs = System.currentTimeMillis() % 1000000;
        List<CompletableFuture<Void>> futures = new ArrayList<>();
        for (int i = 0; i < safeCount; i++) {
            final int idx = i;
            futures.add(CompletableFuture.runAsync(() -> {
                try {
                    String mobile = String.format("9%06d%03d", baseTs, idx);
                    Lead lead = leadDistributionService.submitLead(
                            "Test Customer " + idx,
                            mobile,
                            "Mumbai",
                            serviceCode,
                            "Concurrent load test lead #" + idx,
                            simulateNotificationFailure
                    );
                    if ("ALLOCATED".equals(lead.getStatus())) {
                        allocated.incrementAndGet();
                    } else {
                        pending.incrementAndGet();
                    }
                } catch (Exception e) {
                    errors.incrementAndGet();
                }
            }, executor));
        }

        CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();
        executor.shutdown();

        return ResponseEntity.ok(Map.of(
                "requested", safeCount,
                "allocated", allocated.get(),
                "pendingAllocation", pending.get(),
                "errors", errors.get()
        ));
    }

    public record SimPaymentRequest(Long providerId, String mode, String eventId) {}

    @PostMapping("/simulate-payment")
    public ResponseEntity<?> simulatePayment(@RequestBody SimPaymentRequest req) throws Exception {
        Long providerId = req.providerId() != null ? req.providerId() : 1L;
        String mode = req.mode() != null ? req.mode() : "SUCCESS";

        PaymentRecord record = webhookService.createSubscription(providerId);
        String eventId = (req.eventId() != null && !req.eventId().isBlank())
                ? req.eventId()
                : "evt_" + UUID.randomUUID().toString().substring(0, 8);

        String status = "FAILED".equalsIgnoreCase(mode) ? "FAILED" : "SUCCESS";
        String rawPayload = objectMapper.writeValueAsString(Map.of(
                "eventId", eventId,
                "paymentId", record.getId(),
                "providerId", providerId,
                "status", status
        ));

        String signature = "INVALID_SIGNATURE".equalsIgnoreCase(mode)
                ? "invalid_signature_000000"
                : webhookService.computeHmacSha256(rawPayload);

        try {
            Map<String, Object> firstResult = webhookService.processWebhook(
                    eventId, record.getId(), providerId, status, rawPayload, signature
            );
            if ("DUPLICATE".equalsIgnoreCase(mode)) {
                Map<String, Object> secondResult = webhookService.processWebhook(
                        eventId, record.getId(), providerId, status, rawPayload, signature
                );
                return ResponseEntity.ok(Map.of(
                        "mode", mode,
                        "firstCall", firstResult,
                        "duplicateCall", secondResult
                ));
            }
            return ResponseEntity.ok(Map.of("mode", mode, "result", firstResult));
        } catch (WebhookService.InvalidSignatureException ex) {
            return ResponseEntity.status(401).body(Map.of(
                    "mode", mode,
                    "error", ex.getMessage(),
                    "signatureValid", false
            ));
        }
    }

    @GetMapping("/pending-leads")
    public ResponseEntity<?> getPendingLeads() {
        return ResponseEntity.ok(leadRepository.findByStatusOrderByCreatedAtDesc("PENDING_ALLOCATION"));
    }

    @GetMapping("/failed-notifications")
    public ResponseEntity<?> getFailedNotifications() {
        return ResponseEntity.ok(assignmentRepository.findByNotificationStatusOrderByAssignedAtDesc("FAILED"));
    }

    @GetMapping("/payment-events")
    public ResponseEntity<?> getPaymentEvents() {
        return ResponseEntity.ok(paymentEventRepository.findAllByOrderByProcessedAtDesc());
    }

    @PostMapping("/retry-lead/{leadId}")
    public ResponseEntity<?> retryLead(@PathVariable Long leadId) {
        Lead lead = leadDistributionService.retryPendingLead(leadId);
        return ResponseEntity.ok(Map.of(
                "id", lead.getId(),
                "status", lead.getStatus(),
                "pendingReason", lead.getPendingReason() != null ? lead.getPendingReason() : ""
        ));
    }

    @PostMapping("/retry-notification/{assignmentId}")
    public ResponseEntity<?> retryNotification(@PathVariable Long assignmentId) {
        LeadAssignment a = leadDistributionService.retryNotification(assignmentId);
        return ResponseEntity.ok(Map.of(
                "assignmentId", a.getId(),
                "notificationStatus", a.getNotificationStatus()
        ));
    }

    @PostMapping("/providers/{id}/toggle-active")
    public ResponseEntity<?> toggleProviderActive(@PathVariable Long id) {
        Provider p = providerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));
        p.setActive(!p.isActive());
        providerRepository.save(p);
        leadDistributionService.broadcastDashboardUpdate("PROVIDER_TOGGLED", p.getId());
        return ResponseEntity.ok(Map.of(
                "id", p.getId(),
                "name", p.getName(),
                "active", p.isActive()
        ));
    }
}
