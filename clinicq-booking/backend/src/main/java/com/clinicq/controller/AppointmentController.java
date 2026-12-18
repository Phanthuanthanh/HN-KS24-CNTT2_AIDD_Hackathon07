package com.clinicq.controller;

import com.clinicq.dto.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.clinicq.model.Appointment;
import com.clinicq.service.AppointmentService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {
  private final AppointmentService appointmentService;

  public AppointmentController(AppointmentService appointmentService) {
    this.appointmentService = appointmentService;
  }

  @GetMapping
  public Map<String, List<Appointment>> listAppointments(
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String patient,
      @RequestParam(required = false) String specialty) {
    return Map.of("appointments", appointmentService.listAppointments(status, patient, specialty));
  }

  @PostMapping
  public ResponseEntity<Map<String, Appointment>> createAppointment(@RequestBody CreateAppointmentRequest request) {
    Appointment created = appointmentService.createAppointment(request);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("appointment", created));
  }

  @GetMapping("/{id}")
  public Map<String, Object> detail(@PathVariable Long id) { return appointmentService.detail(id); }
  @PostMapping("/{id}/check-in")
  public Map<String, Appointment> checkIn(@PathVariable Long id, @RequestBody(required=false) CheckInRequest request) {
    return Map.of("appointment", appointmentService.checkIn(id, request));
  }
  @PostMapping("/{id}/reschedule")
  public Map<String, Object> reschedule(@PathVariable Long id, @RequestBody(required=false) RescheduleRequest request) {
    return appointmentService.reschedule(id, request);
  }
  @PostMapping("/{id}/complete")
  public Map<String, Appointment> complete(@PathVariable Long id, @RequestBody(required=false) JsonNode request) {
    return Map.of("appointment", appointmentService.complete(id, request));
  }
}
