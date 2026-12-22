package com.prowider.service;

import com.prowider.entity.PaymentEvent;
import com.prowider.entity.PaymentRecord;
import com.prowider.entity.Provider;
import com.prowider.repository.PaymentEventRepository;
import com.prowider.repository.PaymentRecordRepository;
import com.prowider.repository.ProviderRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;

@Service
public class WebhookService {

    private final ProviderRepository providerRepository;
    private final PaymentRecordRepository paymentRecordRepository;
    private final PaymentEventRepository paymentEventRepository;
    private final LeadDistributionService leadDistributionService;
    private final String webhookSecret;

    public WebhookService(ProviderRepository providerRepository,
                          PaymentRecordRepository paymentRecordRepository,
                          PaymentEventRepository paymentEventRepository,
                          LeadDistributionService leadDistributionService,
                          @Value("${app.webhook.secret}") String webhookSecret) {
        this.providerRepository = providerRepository;
        this.paymentRecordRepository = paymentRecordRepository;
        this.paymentEventRepository = paymentEventRepository;
        this.leadDistributionService = leadDistributionService;
        this.webhookSecret = webhookSecret;
    }

    public static class InvalidSignatureException extends RuntimeException {
        public InvalidSignatureException(String message) { super(message); }
    }

    @Transactional
    public PaymentRecord createSubscription(Long providerId) {
        Provider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new IllegalArgumentException("Provider not found: " + providerId));
        PaymentRecord record = new PaymentRecord();
        record.setProvider(provider);
        record.setAmount(999.0);
        record.setStatus("PENDING");
        return paymentRecordRepository.save(record);
    }

    @Transactional
    public Map<String, Object> processWebhook(String eventId, Long paymentId, Long providerId,
                                              String status, String rawPayload, String signatureHeader) {
        boolean sigValid = verifySignature(rawPayload, signatureHeader);
        if (!sigValid) {
            throw new InvalidSignatureException("Invalid webhook signature");
        }

        if (paymentEventRepository.existsByEventId(eventId)) {
            return Map.of(
                    "processed", false,
                    "duplicate", true,
                    "eventId", eventId,
                    "message", "Duplicate webhook event ignored; quota not modified"
            );
        }

        Provider provider = providerRepository.findByIdForUpdate(providerId)
                .orElseThrow(() -> new IllegalArgumentException("Provider not found: " + providerId));

        PaymentRecord record = null;
        if (paymentId != null) {
            record = paymentRecordRepository.findById(paymentId).orElse(null);
        }

        PaymentEvent event = new PaymentEvent();
        event.setEventId(eventId);
        event.setPaymentRecord(record);
        event.setProvider(provider);
        event.setStatus(status);
        event.setSignatureValid(true);
        event.setPayload(rawPayload);
        paymentEventRepository.save(event);

        if ("SUCCESS".equalsIgnoreCase(status)) {
            provider.setActive(true);
            provider.setSubscriptionStatus("ACTIVE");
            provider.setLeadsReceivedCount(0);
            provider.setMonthlyQuota(10);
            providerRepository.save(provider);

            if (record != null) {
                record.setStatus("SUCCESS");
                record.setUpdatedAt(Instant.now());
                paymentRecordRepository.save(record);
            }
            leadDistributionService.broadcastDashboardUpdate("SUBSCRIPTION_ACTIVATED", provider.getId());
            return Map.of(
                    "processed", true,
                    "duplicate", false,
                    "eventId", eventId,
                    "message", "Subscription activated and monthly quota reset to 10 for " + provider.getName()
            );
        } else {
            if (record != null) {
                record.setStatus("FAILED");
                record.setUpdatedAt(Instant.now());
                paymentRecordRepository.save(record);
            }
            return Map.of(
                    "processed", true,
                    "duplicate", false,
                    "eventId", eventId,
                    "message", "Failed payment recorded; subscription unchanged for " + provider.getName()
            );
        }
    }

    public String computeHmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(secretKey);
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new RuntimeException("Failed to compute HMAC", e);
        }
    }

    private boolean verifySignature(String payload, String signatureHeader) {
        if (signatureHeader == null || signatureHeader.isBlank()) return false;
        String expected = computeHmacSha256(payload);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                signatureHeader.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }
}
