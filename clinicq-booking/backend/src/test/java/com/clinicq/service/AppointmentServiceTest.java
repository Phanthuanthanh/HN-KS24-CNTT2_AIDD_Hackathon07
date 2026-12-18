package com.clinicq.service;

import com.clinicq.exception.ApiException;
import com.clinicq.repository.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class AppointmentServiceTest {
  private final AppointmentService service = new AppointmentService(mock(AppointmentRepository.class),
      mock(DoctorRepository.class), mock(RescheduleLogRepository.class), "2026-12-23");

  @ParameterizedTest
  @CsvSource({"230000,15,35000", "215000,15,32000", "335000,10,34000", "322500,10,32000", "320000,30,96000", "999,0,0"})
  void roundsHalfUpToThousand(long amount, int percent, int expected) {
    assertEquals(expected, AppointmentService.roundedPercent(amount, percent));
  }
  @ParameterizedTest
  @ValueSource(strings={"2026-02-29","2026-02-30","2026-13-01","2026-1-01"," 2026-12-23","2026-12-23T00:00"})
  void rejectsInvalidDates(String raw) { assertThrows(ApiException.class, () -> service.parseStrictDate(raw, "date")); }
  @ParameterizedTest
  @ValueSource(strings={"24:00","08:60","8:00","08:00:00"," 08:00"})
  void rejectsInvalidClockTimes(String raw) { assertThrows(ApiException.class, () -> service.parseClockTime(raw, "time")); }
  @ParameterizedTest
  @ValueSource(strings={"12:00","13:00","09:15","17:00","07:30"})
  void rejectsInvalidSlots(String raw) { assertThrows(ApiException.class, () -> service.parseSlotTime(raw, "time")); }
  @ParameterizedTest
  @ValueSource(strings={"08:00","11:30","13:30","16:30"})
  void acceptsSlotBoundaries(String raw) { assertEquals(raw, service.parseSlotTime(raw, "time").toString()); }
}
