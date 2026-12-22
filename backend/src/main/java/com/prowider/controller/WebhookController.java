package com.prowider.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prowider.entity.PaymentRecord;
import com.prowider.service.WebhookService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class WebhookController {

    private final WebhookService webhookService;
    private final ObjectMapper objectMapper;

    public WebhookController(WebhookService webhookService, ObjectMapper objectMapper) {
        this.webhookService = webhookService;
        this.objectMapper = objectMapper;
    }

    public record SubscribeRequest(Long providerId) {}
    public record WebhookPayload(String eventId, Long paymentId, Long providerId, String status) {}

    @PostMapping("/subscribe")
    public ResponseEntity<?> subscribe(@RequestBody SubscribeRequest req) {
        if (req.providerId() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "providerId is required"));
        }
        PaymentRecord record = webhookService.createSubscription(req.providerId());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "paymentId", record.getId(),
                "providerId", record.getProvider().getId(),
                "providerName", record.getProvider().getName(),
                "amount", record.getAmount(),
                "status", record.getStatus()
        ));
    }

    @PostMapping("/webhook/payment-success")
    public ResponseEntity<?> handlePaymentWebhook(
            @RequestHeader(value = "X-Webhook-Signature", required = false) String signature,
            @RequestBody String rawBody) {
        try {
            WebhookPayload payload = objectMapper.readValue(rawBody, WebhookPayload.class);
            Map<String, Object> result = webhookService.processWebhook(
                    payload.eventId(),
                    payload.paymentId(),
                    payload.providerId(),
                    payload.status(),
                    rawBody,
                    signature
            );
            return ResponseEntity.ok(result);
        } catch (WebhookService.InvalidSignatureException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", ex.getMessage(), "signatureValid", false));
        } catch (Exception ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", ex.getMessage()));
        }
    }
}
