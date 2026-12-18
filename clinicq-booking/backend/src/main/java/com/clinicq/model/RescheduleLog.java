package com.clinicq.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "reschedule_logs", indexes = @Index(name = "idx_history_appointment", columnList = "appointment_id"))
public class RescheduleLog {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @JsonIgnore
  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "appointment_id", nullable = false,
      foreignKey = @ForeignKey(name = "fk_reschedule_appointment"))
  private Appointment appointment;

  @Column(name = "old_date", nullable = false)
  private LocalDate oldDate;
  @JsonFormat(pattern = "HH:mm")
  @Column(name = "old_start_time", nullable = false)
  private LocalTime oldStartTime;
  @Column(name = "new_date", nullable = false)
  private LocalDate newDate;
  @JsonFormat(pattern = "HH:mm")
  @Column(name = "new_start_time", nullable = false)
  private LocalTime newStartTime;
  @Column(nullable = false)
  private int fee;
  @Column(name = "created_at", nullable = false)
  private LocalDate createdAt;

  protected RescheduleLog() {}

  public RescheduleLog(Appointment appointment, LocalDate oldDate, LocalTime oldStartTime,
      LocalDate newDate, LocalTime newStartTime, int fee, LocalDate createdAt) {
    this.appointment = appointment;
    this.oldDate = oldDate;
    this.oldStartTime = oldStartTime;
    this.newDate = newDate;
    this.newStartTime = newStartTime;
    this.fee = fee;
    this.createdAt = createdAt;
  }

  public Long getId() { return id; }
  public LocalDate getOldDate() { return oldDate; }
  public LocalTime getOldStartTime() { return oldStartTime; }
  public LocalDate getNewDate() { return newDate; }
  public LocalTime getNewStartTime() { return newStartTime; }
  public int getFee() { return fee; }
  public LocalDate getCreatedAt() { return createdAt; }
}
