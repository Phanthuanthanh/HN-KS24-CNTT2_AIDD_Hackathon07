package com.clinicq.repository;

import com.clinicq.model.RescheduleLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RescheduleLogRepository extends JpaRepository<RescheduleLog, Long> {
  List<RescheduleLog> findByAppointmentIdOrderByIdAsc(Long appointmentId);
}
