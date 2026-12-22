package com.prowider.repository;

import com.prowider.entity.LeadAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LeadAssignmentRepository extends JpaRepository<LeadAssignment, Long> {
    List<LeadAssignment> findByProviderIdOrderByAssignedAtDesc(Long providerId);
    List<LeadAssignment> findByNotificationStatusOrderByAssignedAtDesc(String notificationStatus);
    List<LeadAssignment> findByLeadId(Long leadId);
}
