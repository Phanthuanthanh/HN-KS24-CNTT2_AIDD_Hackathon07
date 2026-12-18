package com.clinicq.controller;
import com.clinicq.service.AppointmentService;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/reports")
public class ReportController {
  private final AppointmentService service;
  public ReportController(AppointmentService service) { this.service = service; }
  @GetMapping("/doctors")
  public Map<String, Object> doctors(@RequestParam(required=false) String from, @RequestParam(required=false) String to) {
    return service.report(from, to);
  }
}
