package com.prowider.repository;

import com.prowider.entity.PaymentEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PaymentEventRepository extends JpaRepository<PaymentEvent, Long> {
    boolean existsByEventId(String eventId);
    List<PaymentEvent> findAllByOrderByProcessedAtDesc();
}
