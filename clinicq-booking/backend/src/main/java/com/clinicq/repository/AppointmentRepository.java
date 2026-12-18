package com.clinicq.repository;

import com.clinicq.model.Appointment;
import com.clinicq.model.AppointmentStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
  List<Appointment> findAllByOrderByIdAsc();

  List<Appointment> findByAppointmentDateBetween(LocalDate from, LocalDate to);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select a from Appointment a where a.id = :id")
  Optional<Appointment> findByIdForUpdate(@Param("id") Long id);

  List<Appointment> findByDoctorIdAndAppointmentDateAndStartTimeAndStatusIn(
      Long doctorId, LocalDate appointmentDate, LocalTime startTime, List<AppointmentStatus> statuses);
}
