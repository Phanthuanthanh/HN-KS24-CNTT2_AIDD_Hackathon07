import { useEffect, useRef, useState } from "react";
import { createAppointment, fetchAppointments, fetchDoctors, fetchHealth, fetchDetail, fetchReport, updateAppointment } from "./api/appointmentsApi";
const SLOTS = ["08:00","08:30","09:00","09:30","10:00","10:30","11:00","11:30","13:30","14:00","14:30","15:00","15:30","16:00","16:30"];
const STATUS = {BOOKED:"?? ??t", CHECKED_IN:"?? ??n", COMPLETED:"Kh?m xong", CANCELLED:"?? hu?"};
const SPECIALTY = {GENERAL:"?a khoa", PEDIATRICS:"Nhi khoa", DERMATOLOGY:"Da li?u"};
const money = n => `${Number(n || 0).toLocaleString("vi-VN")} ?`;
const initial = {doctorId:"",patientName:"",appointmentDate:"",startTime:"08:00"};
const shiftDate = (date, days) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate()+days); return d.toISOString().slice(0,10); };
export default function App() {
  const [today,setToday]=useState(""); const [doctors,setDoctors]=useState([]); const [appointments,setAppointments]=useState([]);
  const [form,setForm]=useState(initial); const [filters,setFilters]=useState({status:"",patient:"",specialty:""});
  const [banner,setBanner]=useState(null); const [busy,setBusy]=useState(false); const [loading,setLoading]=useState(true);
  const [panel,setPanel]=useState(null); const [detail,setDetail]=useState(null); const [values,setValues]=useState({});
  const [range,setRange]=useState({from:"",to:""}); const [report,setReport]=useState(null);
  const sequence=useRef(0); const activePanel=useRef(0); const dialogRef=useRef(null);
  function fail(e) { setBanner({type:"err",text:e.message}); }
  async function refresh(f=filters) {
    const token=++sequence.current; setLoading(true);
    try { const data=await fetchAppointments(f); if(token===sequence.current) setAppointments(data.appointments); }
    catch(e) { if(token===sequence.current) fail(e); } finally { if(token===sequence.current) setLoading(false); }
  }
  useEffect(()=>{ Promise.all([fetchHealth(),fetchDoctors()]).then(([h,d])=>{
    setToday(h.today);setDoctors(d.doctors);setForm({...initial,doctorId:String(d.doctors[0]?.id || ""),appointmentDate:shiftDate(h.today,1)});
    setRange({from:h.today.slice(0,8)+"01",to:h.today});
  }).catch(fail); },[]);
  useEffect(()=>{ const timer=setTimeout(()=>refresh(filters),180);return ()=>clearTimeout(timer); },[filters]);
  useEffect(()=>{ if(panel) dialogRef.current?.focus(); },[panel]);
  async function run(task,message) { setBusy(true);setBanner(null); try { await task(); setBanner({type:"ok",text:message}); await refresh(); setReport(null); }catch(e){fail(e);}finally{setBusy(false);} }
  async function open(a,mode) {
    const token=++activePanel.current;setPanel({id:a.id,mode});setDetail(null);
    setValues({arrivalTime:a.startTime,newDate:today?shiftDate(today,1):"",newStartTime:a.startTime,serviceFee:"",discountCode:""});
    try {const d=await fetchDetail(a.id);if(token===activePanel.current)setDetail(d);}catch(e){fail(e);}
  }
  function close(){activePanel.current++;setPanel(null);setDetail(null);}
  async function submitAction(e) {e.preventDefault();await run(async()=>{
    const payload=panel.mode==="check-in"?{arrivalTime:values.arrivalTime}:panel.mode==="reschedule"?{newDate:values.newDate,newStartTime:values.newStartTime}:{serviceFee:values.serviceFee===""?0:Number(values.serviceFee),discountCode:values.discountCode};
    const d=await updateAppointment(panel.id,panel.mode,payload);const fee=d.fee;close();
    if(fee!==undefined) setBanner({type:"ok",text:`??i l?ch th?nh c?ng. Ph? l?n n?y: ${money(fee)}`});
  },panel.mode==="reschedule"?"??i l?ch th?nh c?ng. Xem ph? v? l?ch s? trong chi ti?t.":"?? c?p nh?t l?ch kh?m.");}
  const field=(name,value)=>setValues(v=>({...v,[name]:value}));
  return <main>
    <header><div><div className="eyebrow">PH?NG KH?M ? QU?N L? N?I B?</div><h1>ClinicQ<span> / L?ch kh?m</span></h1><p>Theo d?i l?ch h?n, ti?p nh?n v? ho?n t?t kh?m.</p></div><div className="date-chip">Ng?y h? th?ng<strong>{today || "?ang k?t n?i?"}</strong></div></header>
    {banner&&<div role="alert" className={`banner ${banner.type}`}>{banner.text}<button className="dismiss" aria-label="??ng th?ng b?o" onClick={()=>setBanner(null)}>?</button></div>}
    <section className="card"><h2>??t l?ch kh?m</h2><form className="form-grid" onSubmit={e=>{e.preventDefault();run(async()=>{await createAppointment({...form,doctorId:Number(form.doctorId)});setForm(f=>({...f,patientName:""}));},"?? ??t l?ch kh?m.");}}>
      <label>B?c s?<select required value={form.doctorId} onChange={e=>setForm({...form,doctorId:e.target.value})}><option value="">Ch?n b?c s?</option>{doctors.map(d=><option key={d.id} value={d.id}>{d.name} ? {SPECIALTY[d.specialty]} ? {money(d.consultationFee)}</option>)}</select></label>
      <label>B?nh nh?n<input required maxLength={100} placeholder="H? v? t?n b?nh nh?n" value={form.patientName} onChange={e=>setForm({...form,patientName:e.target.value})}/></label>
      <label>Ng?y h?n<input type="date" required min={today} value={form.appointmentDate} onChange={e=>setForm({...form,appointmentDate:e.target.value})}/></label>
      <label>Gi? b?t ??u<select value={form.startTime} onChange={e=>setForm({...form,startTime:e.target.value})}>{SLOTS.map(t=><option key={t}>{t}</option>)}</select></label>
      <button disabled={busy||!today}>??t l?ch</button></form></section>
    <section className="card"><div className="section-heading"><h2>Danh s?ch l?ch kh?m</h2><span>{appointments.length} l?ch</span></div>
      <div className="filter-row"><label>T?n b?nh nh?n<input placeholder="T?m t?n b?nh nh?n?" value={filters.patient} onChange={e=>setFilters({...filters,patient:e.target.value})}/></label>
      <label>Tr?ng th?i<select value={filters.status} onChange={e=>setFilters({...filters,status:e.target.value})}><option value="">T?t c? tr?ng th?i</option>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Chuy?n khoa<select value={filters.specialty} onChange={e=>setFilters({...filters,specialty:e.target.value})}><option value="">T?t c? chuy?n khoa</option>{Object.entries(SPECIALTY).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
      <div className="table-scroll" aria-busy={loading}><table><thead><tr><th>M? / b?nh nh?n</th><th>B?c s?</th><th>L?ch h?n</th><th>Ph? kh?m / ??i l?ch</th><th>Tr?ng th?i</th><th>Thao t?c</th></tr></thead><tbody>
      {appointments.map(a=><tr key={a.id}><td><small>#{a.id}</small><strong>{a.patientName}</strong></td><td>{a.doctor.name}<small>{SPECIALTY[a.doctor.specialty]}</small></td><td>{a.appointmentDate}<small>{a.startTime}</small></td><td>{money(a.consultationFee)}<small>??i: {money(a.rescheduleFee)} ? {a.rescheduleCount}/2 l?n</small></td><td><span className={`status ${a.status}`}>{STATUS[a.status]}</span></td><td><div className="actions">
      <button className="secondary" onClick={()=>open(a,"detail")}>Chi ti?t / l?ch s?</button>
      {a.status==="BOOKED"&&<><button disabled={busy} onClick={()=>open(a,"check-in")}>Check-in</button><button className="secondary" disabled={busy} onClick={()=>open(a,"reschedule")}>??i l?ch</button></>}
      {a.status==="CHECKED_IN"&&<button disabled={busy} onClick={()=>open(a,"complete")}>Ho?n t?t kh?m</button>}</div></td></tr>)}
      {!appointments.length&&<tr><td colSpan={6} className="empty">{loading?"?ang t?i l?ch kh?m?":"Kh?ng t?m th?y l?ch kh?m ph? h?p."}</td></tr>}</tbody></table></div></section>
    <section className="card"><h2>B?o c?o theo b?c s?</h2><p className="hint">T?nh theo ng?y h?n, g?m c? ng?y b?t ??u v? k?t th?c.</p><form className="filter-row" onSubmit={async e=>{e.preventDefault();setBusy(true);setReport(null);try{setReport(await fetchReport(range.from,range.to));}catch(err){fail(err);}finally{setBusy(false);}}}>
      <label>T? ng?y<input type="date" required value={range.from} onChange={e=>{setRange({...range,from:e.target.value});setReport(null);}}/></label><label>??n ng?y<input type="date" required min={range.from} value={range.to} onChange={e=>{setRange({...range,to:e.target.value});setReport(null);}}/></label><button disabled={busy}>Xem b?o c?o</button></form>
      {report&&<><p>K? b?o c?o: {report.from} ? {report.to}</p><div className="table-scroll"><table><thead><tr><th>B?c s?</th><th>Chuy?n khoa</th><th>Kh?m xong</th><th>?? hu?</th><th>Doanh thu</th></tr></thead><tbody>{report.doctors.map(d=><tr key={d.doctorId}><td>{d.doctorName}</td><td>{SPECIALTY[d.specialty]}</td><td>{d.completedCount}</td><td>{d.cancelledCount}</td><td>{money(d.revenue)}</td></tr>)}</tbody><tfoot><tr><th colSpan={4}>T?ng doanh thu</th><th>{money(report.doctors.reduce((s,d)=>s+d.revenue,0))}</th></tr></tfoot></table></div></>}</section>
    <footer>ClinicQ ? M?i l??t kh?m 30 ph?t ? S?ng 08:00?11:30 / Chi?u 13:30?16:30</footer>
    {panel&&<div className="overlay" onKeyDown={e=>{if(e.key==="Escape"&&!busy)close();}}><section className="dialog card" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabIndex={-1} ref={dialogRef}><div className="section-heading"><h2 id="dialog-title">{{detail:"Chi ti?t v? l?ch s?", "check-in":"Check-in",reschedule:"??i l?ch",complete:"Ho?n t?t kh?m"}[panel.mode]} ? #{panel.id}</h2><button className="secondary" disabled={busy} onClick={close}>??ng</button></div>
      {!detail?<p>?ang t?i chi ti?t?</p>:<><p><strong>{detail.appointment.patientName}</strong> ? {detail.appointment.doctor.name}</p><p className="hint">{detail.appointment.appointmentDate} ? {detail.appointment.startTime} ? {STATUS[detail.appointment.status]}</p>
      {panel.mode!=="detail"&&<form className="dialog-form" onSubmit={submitAction}>
      {panel.mode==="check-in"&&<><label>Gi? ??n<input type="time" required value={values.arrivalTime} onChange={e=>field("arrivalTime",e.target.value)}/></label><p className="hint">Tr? t?i ?a 15 ph?t ???c ti?p nh?n. Tr? h?n: gi? l?ch ?? ??t, kh?ng thu ph?; l? t?n th?c hi?n ??i l?ch.</p></>}
      {panel.mode==="reschedule"&&<><label>Ng?y m?i<input type="date" required min={shiftDate(today,1)} max={shiftDate(today,14)} value={values.newDate} onChange={e=>field("newDate",e.target.value)}/></label><label>Gi? m?i<select value={values.newStartTime} onChange={e=>field("newStartTime",e.target.value)}>{SLOTS.map(t=><option key={t}>{t}</option>)}</select></label><p className="hint">T?i ?a 2 l?n. B?o tr??c ?3 ng?y: mi?n ph?; 1?2 ng?y: 15%; ??ng ng?y h?n: 30%. Ph? l?m tr?n ??n ngh?n ??ng.</p></>}
      {panel.mode==="complete"&&<><label>Ph? d?ch v? (VND)<input type="number" min="0" step="1" placeholder="0" value={values.serviceFee} onChange={e=>field("serviceFee",e.target.value)}/></label><label>M? gi?m gi?<input placeholder="HEALTH10 (kh?ng b?t bu?c)" value={values.discountCode} onChange={e=>field("discountCode",e.target.value)}/></label><p className="hint">HEALTH10 gi?m 10% ph? kh?m v? d?ch v?, t?i ?a 50.000 ?. Ph? ??i l?ch kh?ng ???c gi?m.</p></>}
      <button disabled={busy}>{busy?"?ang l?u?":"X?c nh?n"}</button></form>}
      <div className="amounts"><span>Ph? kh?m<strong>{money(detail.appointment.consultationFee)}</strong></span><span>Ph? ??i l?ch ({detail.appointment.rescheduleCount}/2)<strong>{money(detail.appointment.rescheduleFee)}</strong></span><span>Ph? d?ch v?<strong>{money(detail.appointment.serviceFee)}</strong></span><span>Gi?m gi?<strong>{money(detail.appointment.discountAmount)}</strong></span><span>T?ng thu<strong>{money(detail.appointment.totalAmount)}</strong></span></div>
      <p className="hint">Gi? ??n: {detail.appointment.arrivalTime||"Ch?a ??n"} ? Ng?y ho?n t?t: {detail.appointment.completedDate||"Ch?a ho?n t?t"}</p>
      <h3>L?ch s? ??i l?ch</h3>{!detail.history.length?<p className="hint">Ch?a c? l?ch s? ???c ghi nh?n. D? li?u m?u c? th? c? s? l?n ??i tr??c ?? nh?ng kh?ng c? chi ti?t.</p>:<ol className="history">{detail.history.map(h=><li key={h.id}><strong>{h.oldDate} {h.oldStartTime} ? {h.newDate} {h.newStartTime}</strong><small>Ph? {money(h.fee)} ? Th?c hi?n ng?y {h.createdAt}</small></li>)}</ol>}</>}
    </section></div>}
  </main>;
}
