import { useEffect, useRef, useState } from "react";
import {
  createAppointment,
  fetchAppointments,
  fetchDoctors,
  fetchHealth,
  fetchDetail,
  fetchReport,
  updateAppointment,
} from "./api/appointmentsApi";
const SLOTS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
];
const STATUS = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đã đến",
  COMPLETED: "Khám xong",
  CANCELLED: "Đã huỷ",
};
const SPECIALTY = {
  GENERAL: "Đa khoa",
  PEDIATRICS: "Nhi khoa",
  DERMATOLOGY: "Da liễu",
};
const money = (n) => `${Number(n || 0).toLocaleString("vi-VN")} ₫`;
const initial = {
  doctorId: "",
  patientName: "",
  appointmentDate: "",
  startTime: "08:00",
};
const shiftDate = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
export default function App() {
  const [today, setToday] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState(initial);
  const [filters, setFilters] = useState({
    status: "",
    patient: "",
    specialty: "",
  });
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState(null);
  const [detail, setDetail] = useState(null);
  const [values, setValues] = useState({});
  const [range, setRange] = useState({ from: "", to: "" });
  const [report, setReport] = useState(null);
  const sequence = useRef(0);
  const activePanel = useRef(0);
  const dialogRef = useRef(null);
  function fail(e) {
    setBanner({ type: "err", text: e.message });
  }
  async function refresh(f = filters) {
    const token = ++sequence.current;
    setLoading(true);
    try {
      const data = await fetchAppointments(f);
      if (token === sequence.current) setAppointments(data.appointments);
    } catch (e) {
      if (token === sequence.current) fail(e);
    } finally {
      if (token === sequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    Promise.all([fetchHealth(), fetchDoctors()])
      .then(([h, d]) => {
        setToday(h.today);
        setDoctors(d.doctors);
        setForm({
          ...initial,
          doctorId: String(d.doctors[0]?.id || ""),
          appointmentDate: shiftDate(h.today, 1),
        });
        setRange({ from: h.today.slice(0, 8) + "01", to: h.today });
      })
      .catch(fail);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => refresh(filters), 180);
    return () => clearTimeout(timer);
  }, [filters]);
  useEffect(() => {
    if (panel) dialogRef.current?.focus();
  }, [panel]);
  async function run(task, message) {
    setBusy(true);
    setBanner(null);
    try {
      const result = await task();
      setBanner({ type: "ok", text: result || message });
      await refresh();
      setReport(null);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  async function open(a, mode) {
    const token = ++activePanel.current;
    setPanel({ id: a.id, mode });
    setDetail(null);
    setValues({
      arrivalTime: a.startTime,
      newDate: today ? shiftDate(today, 1) : "",
      newStartTime: a.startTime,
      serviceFee: "",
      discountCode: "",
    });
    try {
      const d = await fetchDetail(a.id);
      if (token === activePanel.current) setDetail(d);
    } catch (e) {
      fail(e);
    }
  }
  function close() {
    activePanel.current++;
    setPanel(null);
    setDetail(null);
  }
  async function submitAction(e) {
    e.preventDefault();
    await run(
      async () => {
        const payload =
          panel.mode === "check-in"
            ? { arrivalTime: values.arrivalTime }
            : panel.mode === "reschedule"
              ? { newDate: values.newDate, newStartTime: values.newStartTime }
              : {
                  serviceFee:
                    values.serviceFee === "" ? 0 : Number(values.serviceFee),
                  discountCode: values.discountCode,
                };
        const d = await updateAppointment(panel.id, panel.mode, payload);
        const fee = d.fee;
        close();
        if (fee !== undefined)
          return `Đổi lịch thành công. Phí lần này: ${money(fee)}`;
      },
      panel.mode === "reschedule"
        ? "Đổi lịch thành công. Xem phí và lịch sử trong chi tiết."
        : "Đã cập nhật lịch khám.",
    );
  }
  const field = (name, value) => setValues((v) => ({ ...v, [name]: value }));
  return (
    <main>
      <header>
        <div>
          <div className="eyebrow">PHÒNG KHÁM · QUẢN LÝ NỘI BỘ</div>
          <h1>
            ClinicQ<span> / Lịch khám</span>
          </h1>
          <p>Theo dõi lịch hẹn, tiếp nhận và hoàn tất khám.</p>
        </div>
        <div className="date-chip">
          Ngày hệ thống<strong>{today || "Đang kết nối…"}</strong>
        </div>
      </header>
      {banner && (
        <div role="alert" className={`banner ${banner.type}`}>
          {banner.text}
          <button
            className="dismiss"
            aria-label="Đóng thông báo"
            onClick={() => setBanner(null)}
          >
            ×
          </button>
        </div>
      )}
      <section className="card">
        <h2>Đặt lịch khám</h2>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await createAppointment({
                ...form,
                doctorId: Number(form.doctorId),
              });
              setForm((f) => ({ ...f, patientName: "" }));
            }, "Đã đặt lịch khám.");
          }}
        >
          <label>
            Bác sĩ
            <select
              aria-label="Bác sĩ"
              required
              value={form.doctorId}
              onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
            >
              <option value="">Chọn bác sĩ</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {SPECIALTY[d.specialty]} ·{" "}
                  {money(d.consultationFee)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Bệnh nhân
            <input
              required
              maxLength={100}
              placeholder="Họ và tên bệnh nhân"
              value={form.patientName}
              onChange={(e) =>
                setForm({ ...form, patientName: e.target.value })
              }
            />
          </label>
          <label>
            Ngày hẹn
            <input
              type="date"
              required
              min={today}
              value={form.appointmentDate}
              onChange={(e) =>
                setForm({ ...form, appointmentDate: e.target.value })
              }
            />
          </label>
          <label>
            Giờ bắt đầu
            <select
              aria-label="Giờ bắt đầu"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            >
              {SLOTS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <button disabled={busy || !today}>Đặt lịch</button>
        </form>
      </section>
      <section className="card">
        <div className="section-heading">
          <h2>Danh sách lịch khám</h2>
          <span>{appointments.length} lịch</span>
        </div>
        <div className="filter-row">
          <label>
            Tên bệnh nhân
            <input
              placeholder="Tìm tên bệnh nhân…"
              value={filters.patient}
              onChange={(e) =>
                setFilters({ ...filters, patient: e.target.value })
              }
            />
          </label>
          <label>
            Trạng thái
            <select
              aria-label="Trạng thái"
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="">Tất cả trạng thái</option>
              {Object.entries(STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Chuyên khoa
            <select
              aria-label="Chuyên khoa"
              value={filters.specialty}
              onChange={(e) =>
                setFilters({ ...filters, specialty: e.target.value })
              }
            >
              <option value="">Tất cả chuyên khoa</option>
              {Object.entries(SPECIALTY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="table-scroll" aria-busy={loading}>
          <table>
            <thead>
              <tr>
                <th>Mã / bệnh nhân</th>
                <th>Bác sĩ</th>
                <th>Lịch hẹn</th>
                <th>Phí khám / đổi lịch</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td>
                    <small>#{a.id}</small>
                    <strong>{a.patientName}</strong>
                  </td>
                  <td>
                    {a.doctor.name}
                    <small>{SPECIALTY[a.doctor.specialty]}</small>
                  </td>
                  <td>
                    {a.appointmentDate}
                    <small>{a.startTime}</small>
                  </td>
                  <td>
                    {money(a.consultationFee)}
                    <small>
                      Đổi: {money(a.rescheduleFee)} · {a.rescheduleCount}/2 lần
                    </small>
                  </td>
                  <td>
                    <span className={`status ${a.status}`}>
                      {STATUS[a.status]}
                    </span>
                  </td>
                  <td>
                    <div className="actions">
                      <button
                        className="secondary"
                        onClick={() => open(a, "detail")}
                      >
                        Chi tiết / lịch sử
                      </button>
                      {a.status === "BOOKED" && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => open(a, "check-in")}
                          >
                            Check-in
                          </button>
                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={() => open(a, "reschedule")}
                          >
                            Đổi lịch
                          </button>
                        </>
                      )}
                      {a.status === "CHECKED_IN" && (
                        <button
                          disabled={busy}
                          onClick={() => open(a, "complete")}
                        >
                          Hoàn tất khám
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!appointments.length && (
                <tr>
                  <td colSpan={6} className="empty">
                    {loading
                      ? "Đang tải lịch khám…"
                      : "Không tìm thấy lịch khám phù hợp."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <h2>Báo cáo theo bác sĩ</h2>
        <p className="hint">
          Tính theo ngày hẹn, gồm cả ngày bắt đầu và kết thúc.
        </p>
        <form
          className="filter-row"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setReport(null);
            try {
              setReport(await fetchReport(range.from, range.to));
            } catch (err) {
              fail(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Từ ngày
            <input
              type="date"
              required
              value={range.from}
              onChange={(e) => {
                setRange({ ...range, from: e.target.value });
                setReport(null);
              }}
            />
          </label>
          <label>
            Đến ngày
            <input
              type="date"
              required
              min={range.from}
              value={range.to}
              onChange={(e) => {
                setRange({ ...range, to: e.target.value });
                setReport(null);
              }}
            />
          </label>
          <button disabled={busy}>Xem báo cáo</button>
        </form>
        {report && (
          <>
            <p>
              Kỳ báo cáo: {report.from} · {report.to}
            </p>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Bác sĩ</th>
                    <th>Chuyên khoa</th>
                    <th>Khám xong</th>
                    <th>Đã huỷ</th>
                    <th>Doanh thu</th>
                  </tr>
                </thead>
                <tbody>
                  {report.doctors.map((d) => (
                    <tr key={d.doctorId}>
                      <td>{d.doctorName}</td>
                      <td>{SPECIALTY[d.specialty]}</td>
                      <td>{d.completedCount}</td>
                      <td>{d.cancelledCount}</td>
                      <td>{money(d.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan={4}>Tổng doanh thu</th>
                    <th>
                      {money(report.doctors.reduce((s, d) => s + d.revenue, 0))}
                    </th>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </section>
      <footer>
        ClinicQ · Mỗi lượt khám 30 phút · Sáng 08:00–11:30 / Chiều 13:30–16:30
      </footer>
      {panel && (
        <div
          className="overlay"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !busy) close();
          }}
        >
          <section
            className="dialog card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            tabIndex={-1}
            ref={dialogRef}
          >
            <div className="section-heading">
              <h2 id="dialog-title">
                {
                  {
                    detail: "Chi tiết và lịch sử",
                    "check-in": "Check-in",
                    reschedule: "Đổi lịch",
                    complete: "Hoàn tất khám",
                  }[panel.mode]
                }{" "}
                · #{panel.id}
              </h2>
              <button className="secondary" disabled={busy} onClick={close}>
                Đóng
              </button>
            </div>
            {banner?.type === "err" && (
              <div role="alert" className="banner err">
                {banner.text}
              </div>
            )}
            {!detail ? (
              <p>Đang tải chi tiết…</p>
            ) : (
              <>
                <p>
                  <strong>{detail.appointment.patientName}</strong> ·{" "}
                  {detail.appointment.doctor.name}
                </p>
                <p className="hint">
                  {detail.appointment.appointmentDate} ·{" "}
                  {detail.appointment.startTime} ·{" "}
                  {STATUS[detail.appointment.status]}
                </p>
                {panel.mode !== "detail" && (
                  <form className="dialog-form" onSubmit={submitAction}>
                    {panel.mode === "check-in" && (
                      <>
                        <label>
                          Giờ đến
                          <input
                            type="time"
                            required
                            value={values.arrivalTime}
                            onChange={(e) =>
                              field("arrivalTime", e.target.value)
                            }
                          />
                        </label>
                        <p className="hint">
                          Trễ tối đa 15 phút được tiếp nhận. Trễ hơn: giữ lịch
                          đã đặt, không thu phí; lễ tân thực hiện đổi lịch.
                        </p>
                      </>
                    )}
                    {panel.mode === "reschedule" && (
                      <>
                        <label>
                          Ngày mới
                          <input
                            type="date"
                            required
                            min={shiftDate(today, 1)}
                            max={shiftDate(today, 14)}
                            value={values.newDate}
                            onChange={(e) => field("newDate", e.target.value)}
                          />
                        </label>
                        <label>
                          Giờ mới
                          <select
                            aria-label="Giờ mới"
                            value={values.newStartTime}
                            onChange={(e) =>
                              field("newStartTime", e.target.value)
                            }
                          >
                            {SLOTS.map((t) => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                        </label>
                        <p className="hint">
                          Tối đa 2 lần. Báo trước ≥3 ngày: miễn phí; 1–2 ngày:
                          15%; đúng ngày hẹn: 30%. Phí làm tròn đến nghìn đồng.
                        </p>
                      </>
                    )}
                    {panel.mode === "complete" && (
                      <>
                        <label>
                          Phí dịch vụ (VND)
                          <input
                            type="number"
                            min="0"
                            step="1"
                            placeholder="0"
                            value={values.serviceFee}
                            onChange={(e) =>
                              field("serviceFee", e.target.value)
                            }
                          />
                        </label>
                        <label>
                          Mã giảm giá
                          <input
                            placeholder="HEALTH10 (không bắt buộc)"
                            value={values.discountCode}
                            onChange={(e) =>
                              field("discountCode", e.target.value)
                            }
                          />
                        </label>
                        <p className="hint">
                          HEALTH10 giảm 10% phí khám và dịch vụ, tối đa 50.000
                          ₫. Phí đổi lịch không được giảm.
                        </p>
                      </>
                    )}
                    <button disabled={busy}>
                      {busy ? "Đang lưu…" : "Xác nhận"}
                    </button>
                  </form>
                )}
                <div className="amounts">
                  <span>
                    Phí khám
                    <strong>{money(detail.appointment.consultationFee)}</strong>
                  </span>
                  <span>
                    Phí đổi lịch ({detail.appointment.rescheduleCount}/2)
                    <strong>{money(detail.appointment.rescheduleFee)}</strong>
                  </span>
                  <span>
                    Phí dịch vụ
                    <strong>{money(detail.appointment.serviceFee)}</strong>
                  </span>
                  <span>
                    Giảm giá
                    <strong>{money(detail.appointment.discountAmount)}</strong>
                  </span>
                  <span>
                    Tổng thu
                    <strong>{money(detail.appointment.totalAmount)}</strong>
                  </span>
                </div>
                <p className="hint">
                  Giờ đến: {detail.appointment.arrivalTime || "Chưa đến"} · Ngày
                  hoàn tất:{" "}
                  {detail.appointment.completedDate || "Chưa hoàn tất"}
                </p>
                <h3>Lịch sử đổi lịch</h3>
                {!detail.history.length ? (
                  <p className="hint">
                    Chưa có lịch sử được ghi nhận. Dữ liệu mẫu có thể có số lần
                    đổi trước đó nhưng không có chi tiết.
                  </p>
                ) : (
                  <ol className="history">
                    {detail.history.map((h) => (
                      <li key={h.id}>
                        <strong>
                          {h.oldDate} {h.oldStartTime} · {h.newDate}{" "}
                          {h.newStartTime}
                        </strong>
                        <small>
                          Phí {money(h.fee)} · Thực hiện ngày {h.createdAt}
                        </small>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
