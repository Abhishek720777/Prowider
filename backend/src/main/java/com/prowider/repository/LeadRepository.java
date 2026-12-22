package com.prowider.repository;

import com.prowider.entity.Lead;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LeadRepository extends JpaRepository<Lead, Long> {
    boolean existsByMobileNumberAndServiceId(String mobileNumber, Long serviceId);
    List<Lead> findByStatusOrderByCreatedAtDesc(String status);
}
