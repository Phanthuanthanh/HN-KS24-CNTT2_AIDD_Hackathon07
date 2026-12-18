package com.clinicq.service;

import com.clinicq.dto.CreateAppointmentRequest;
import com.clinicq.dto.CheckInRequest;
import com.clinicq.dto.RescheduleRequest;
import com.clinicq.model.RescheduleLog;
import com.clinicq.model.Specialty;
import com.clinicq.repository.RescheduleLogRepository;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.temporal.ChronoUnit;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import com.clinicq.exception.ApiException;
import com.clinicq.model.Appointment;
import com.clinicq.model.AppointmentStatus;
import com.clinicq.model.Doctor;
import com.clinicq.repository.AppointmentRepository;
import com.clinicq.repository.DoctorRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AppointmentService {
  public static final LocalTime MORNING_FIRST_SLOT = LocalTime.of(8, 0);
  public static final LocalTime MORNING_LAST_SLOT = LocalTime.of(11, 30);
  public static final LocalTime AFTERNOON_FIRST_SLOT = LocalTime.of(13, 30);
  public static final LocalTime AFTERNOON_LAST_SLOT = LocalTime.of(16, 30);
  /** Every status except CANCELLED keeps the doctor's slot. */
  private static final List<AppointmentStatus> SLOT_HOLDING_STATUSES =
      List.of(AppointmentStatus.BOOKED, AppointmentStatus.CHECKED_IN, AppointmentStatus.COMPLETED);

  private final AppointmentRepository appointmentRepository;
  private final DoctorRepository doctorRepository;
  private final RescheduleLogRepository historyRepository;
  private final String configuredToday;

  public AppointmentService(
      AppointmentRepository appointmentRepository,
      DoctorRepository doctorRepository,
      RescheduleLogRepository historyRepository,
      @Value("${clinicq.today:2026-12-23}") String configuredToday) {
    this.appointmentRepository = appointmentRepository;
    this.doctorRepository = doctorRepository;
    this.historyRepository = historyRepository;
    this.configuredToday = configuredToday;
  }

  public LocalDate getToday() {
    return LocalDate.parse(configuredToday);
  }

  public LocalDate parseStrictDate(String rawDate, String fieldName) {
    if (rawDate == null || !rawDate.matches("^\\d{4}-\\d{2}-\\d{2}$")) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " must be a valid YYYY-MM-DD date");
    }
    try {
      return LocalDate.parse(rawDate);
    } catch (DateTimeParseException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " is not a valid calendar date");
    }
  }

  /** Any real clock time written as HH:mm (00:00 - 23:59). */
  public LocalTime parseClockTime(String rawTime, String fieldName) {
    if (rawTime == null || !rawTime.matches("^\\d{2}:\\d{2}$")) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " must be a valid HH:mm time");
    }
    try {
      return LocalTime.parse(rawTime);
    } catch (DateTimeParseException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " is not a valid time");
    }
  }

  /** A slot starts at :00 or :30, from 08:00 to 11:30 or from 13:30 to 16:30, and lasts 30 minutes. */
  public LocalTime parseSlotTime(String rawTime, String fieldName) {
    LocalTime time = parseClockTime(rawTime, fieldName);
    boolean onGrid = time.getMinute() == 0 || time.getMinute() == 30;
    boolean morning = !time.isBefore(MORNING_FIRST_SLOT) && !time.isAfter(MORNING_LAST_SLOT);
    boolean afternoon = !time.isBefore(AFTERNOON_FIRST_SLOT) && !time.isAfter(AFTERNOON_LAST_SLOT);
    if (!onGrid || !(morning || afternoon)) {
      throw new ApiException(HttpStatus.BAD_REQUEST,
          fieldName + " must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30");
    }
    return time;
  }

  public List<Doctor> listDoctors() {
    return doctorRepository.findAllByOrderByIdAsc();
  }

  public List<Appointment> listAppointments(String statusFilter, String patientFilter, String specialtyFilter) {
    AppointmentStatus status = null;
    if (statusFilter != null && !statusFilter.isEmpty()) {
      try {
        status = AppointmentStatus.valueOf(statusFilter);
      } catch (IllegalArgumentException ex) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid status filter");
      }
    }

    List<Appointment> appointments = appointmentRepository.findAllByOrderByIdAsc();
    if (status != null) {
      final AppointmentStatus targetStatus = status;
      appointments = appointments.stream().filter(a -> a.getStatus() == targetStatus).toList();
    }
    if (patientFilter != null && !patientFilter.isBlank()) {
      String keyword = patientFilter.trim().toLowerCase(Locale.ROOT);
      appointments = appointments.stream()
          .filter(a -> a.getPatientName().toLowerCase(Locale.ROOT).contains(keyword))
          .toList();
    }
    if (specialtyFilter != null && !specialtyFilter.isEmpty()) {
      Specialty specialty;
      try { specialty = Specialty.valueOf(specialtyFilter); }
      catch (IllegalArgumentException e) { throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid specialty filter"); }
      appointments = appointments.stream().filter(a -> a.getDoctor().getSpecialty() == specialty).toList();
    }
    return appointments;
  }

  private boolean hasConflict(Long doctorId, LocalDate date, LocalTime startTime) {
    return !appointmentRepository
        .findByDoctorIdAndAppointmentDateAndStartTimeAndStatusIn(doctorId, date, startTime, SLOT_HOLDING_STATUSES)
        .isEmpty();
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public Appointment createAppointment(CreateAppointmentRequest request) {
    if (request == null || request.getPatientName() == null || request.getPatientName().isBlank()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "patientName is required");
    }
    if (request.getPatientName().trim().length() > 100) throw new ApiException(HttpStatus.BAD_REQUEST, "patientName must be at most 100 characters");
    if (request.getDoctorId() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "doctorId is required");
    }
    Doctor doctor = doctorRepository.findByIdForUpdate(request.getDoctorId())
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Doctor not found"));
    LocalDate appointmentDate = parseStrictDate(request.getAppointmentDate(), "appointmentDate");
    LocalTime startTime = parseSlotTime(request.getStartTime(), "startTime");
    if (appointmentDate.isBefore(getToday())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "appointmentDate cannot be in the past");
    }
    if (hasConflict(doctor.getId(), appointmentDate, startTime)) {
      throw new ApiException(HttpStatus.CONFLICT, "Doctor already has an appointment in this slot");
    }

    Appointment appointment = new Appointment();
    appointment.setDoctor(doctor);
    appointment.setPatientName(request.getPatientName().trim());
    appointment.setAppointmentDate(appointmentDate);
    appointment.setStartTime(startTime);
    appointment.setConsultationFee(doctor.getConsultationFee());
    appointment.setStatus(AppointmentStatus.BOOKED);
    return appointmentRepository.save(appointment);
  }

  private Appointment find(Long id, boolean lock) {
    return (lock ? appointmentRepository.findByIdForUpdate(id) : appointmentRepository.findById(id))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Appointment not found"));
  }

  @Transactional(readOnly = true)
  public Map<String, Object> detail(Long id) {
    return Map.of("appointment", find(id, false), "history", historyRepository.findByAppointmentIdOrderByIdAsc(id));
  }

  private void requireStatus(Appointment a, AppointmentStatus status) {
    if (a.getStatus() != status) throw new ApiException(HttpStatus.CONFLICT, "Only " + status + " appointments are allowed");
  }

  @Transactional
  public Appointment checkIn(Long id, CheckInRequest request) {
    Appointment a = find(id, true);
    requireStatus(a, AppointmentStatus.BOOKED);
    if (!a.getAppointmentDate().equals(getToday())) throw new ApiException(HttpStatus.CONFLICT, "Check-in is only allowed on the appointment date");
    LocalTime arrival = parseClockTime(request == null ? null : request.arrivalTime(), "arrivalTime");
    if (ChronoUnit.MINUTES.between(a.getStartTime(), arrival) > 15)
      throw new ApiException(HttpStatus.CONFLICT, "Arrival is over 15 minutes late. Please reschedule; no check-in fee charged.");
    a.setArrivalTime(arrival);
    a.setStatus(AppointmentStatus.CHECKED_IN);
    return appointmentRepository.save(a);
  }

  static int roundedPercent(long amount, int percent) {
    return BigDecimal.valueOf(amount).multiply(BigDecimal.valueOf(percent))
        .divide(BigDecimal.valueOf(100000), 0, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(1000)).intValueExact();
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public Map<String, Object> reschedule(Long id, RescheduleRequest request) {
    Appointment a = find(id, true);
    requireStatus(a, AppointmentStatus.BOOKED);
    LocalDate today = getToday(), oldDate = a.getAppointmentDate();
    LocalTime oldTime = a.getStartTime();
    if (oldDate.isBefore(today)) throw new ApiException(HttpStatus.CONFLICT, "The appointment date has already passed");
    if (a.getRescheduleCount() >= 2) throw new ApiException(HttpStatus.CONFLICT, "Maximum reschedule limit (2) reached");
    LocalDate date = parseStrictDate(request == null ? null : request.newDate(), "newDate");
    LocalTime time = parseSlotTime(request == null ? null : request.newStartTime(), "newStartTime");
    if (!date.isAfter(today) || date.isAfter(today.plusDays(14))) throw new ApiException(HttpStatus.BAD_REQUEST, "newDate must be within tomorrow and 14 days after today");
    if (date.equals(oldDate) && time.equals(oldTime)) throw new ApiException(HttpStatus.BAD_REQUEST, "New date and time are unchanged");
    doctorRepository.findByIdForUpdate(a.getDoctor().getId()).orElseThrow();
    if (hasConflict(a.getDoctor().getId(), date, time)) throw new ApiException(HttpStatus.CONFLICT, "Doctor already has an appointment in this slot");
    long notice = ChronoUnit.DAYS.between(today, oldDate);
    int fee = roundedPercent(a.getConsultationFee(), notice >= 3 ? 0 : notice >= 1 ? 15 : 30);
    long accumulated = (long) a.getRescheduleFee() + fee;
    if (accumulated > Integer.MAX_VALUE) throw new ApiException(HttpStatus.BAD_REQUEST, "Accumulated fee is too large");
    a.setAppointmentDate(date); a.setStartTime(time);
    a.setRescheduleCount(a.getRescheduleCount() + 1); a.setRescheduleFee((int) accumulated);
    appointmentRepository.save(a);
    historyRepository.saveAndFlush(new RescheduleLog(a, oldDate, oldTime, date, time, fee, today));
    return Map.of("appointment", a, "fee", fee, "history", historyRepository.findByAppointmentIdOrderByIdAsc(id));
  }

  @Transactional
  public Appointment complete(Long id, JsonNode request) {
    Appointment a = find(id, true);
    requireStatus(a, AppointmentStatus.CHECKED_IN);
    if (request != null && !request.isObject()) throw new ApiException(HttpStatus.BAD_REQUEST, "Payload must be an object");
    JsonNode service = request == null ? null : request.get("serviceFee");
    int serviceFee = 0;
    if (service != null) {
      if (!service.isIntegralNumber() || !service.canConvertToInt() || service.intValue() < 0)
        throw new ApiException(HttpStatus.BAD_REQUEST, "serviceFee must be a non-negative integer VND amount");
      serviceFee = service.intValue();
    }
    JsonNode codeNode = request == null ? null : request.get("discountCode");
    String code = "";
    if (codeNode != null) {
      if (!codeNode.isTextual()) throw new ApiException(HttpStatus.BAD_REQUEST, "discountCode must be a string");
      code = codeNode.textValue();
    }
    if (!code.isEmpty() && !code.equals("HEALTH10")) throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid discountCode; expected HEALTH10");
    long base = (long) a.getConsultationFee() + serviceFee;
    int discount = code.isEmpty() ? 0 : Math.min(50000, roundedPercent(base, 10));
    long total = base + a.getRescheduleFee() - discount;
    if (total > Integer.MAX_VALUE) throw new ApiException(HttpStatus.BAD_REQUEST, "totalAmount is too large");
    a.setServiceFee(serviceFee); a.setDiscountCode(code.isEmpty() ? null : code);
    a.setDiscountAmount(discount); a.setTotalAmount((int) total);
    a.setCompletedDate(getToday()); a.setStatus(AppointmentStatus.COMPLETED);
    return appointmentRepository.save(a);
  }

  @Transactional(readOnly = true)
  public Map<String, Object> report(String rawFrom, String rawTo) {
    LocalDate from = parseStrictDate(rawFrom, "from"), to = parseStrictDate(rawTo, "to");
    if (from.isAfter(to)) throw new ApiException(HttpStatus.BAD_REQUEST, "from must not be after to");
    List<Appointment> appointments = appointmentRepository.findByAppointmentDateBetween(from, to);
    List<Map<String, Object>> rows = new ArrayList<>();
    for (Doctor doctor : listDoctors()) {
      long completed = 0, cancelled = 0, revenue = 0;
      for (Appointment a : appointments) {
        if (!a.getDoctor().getId().equals(doctor.getId())) continue;
        if (a.getStatus() == AppointmentStatus.COMPLETED) { completed++; revenue += a.getTotalAmount(); }
        else if (a.getStatus() == AppointmentStatus.CANCELLED) cancelled++;
      }
      rows.add(Map.of("doctorId", doctor.getId(), "doctorName", doctor.getName(), "specialty", doctor.getSpecialty(),
          "completedCount", completed, "cancelledCount", cancelled, "revenue", revenue));
    }
    return Map.of("from", from, "to", to, "doctors", rows);
  }
}
