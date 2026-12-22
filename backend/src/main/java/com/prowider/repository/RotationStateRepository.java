package com.prowider.repository;

import com.prowider.entity.RotationState;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import java.util.Optional;

public interface RotationStateRepository extends JpaRepository<RotationState, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM RotationState r WHERE r.serviceCode = :serviceCode")
    Optional<RotationState> findByServiceCodeForUpdate(String serviceCode);
}
