async function parseResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchHealth() {
  return parseResponse(await fetch("/api/health"));
}

export async function fetchDoctors() {
  return parseResponse(await fetch("/api/doctors"));
}

export async function fetchAppointments({
  status = "",
  patient = "",
  specialty = "",
} = {}) {
  const params = new URLSearchParams();
  if (specialty) params.set("specialty", specialty);
  if (status) params.set("status", status);
  if (patient) params.set("patient", patient);
  const query = params.toString();
  return parseResponse(
    await fetch(`/api/appointments${query ? `?${query}` : ""}`),
  );
}

export async function createAppointment(payload) {
  return parseResponse(
    await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  );
}

export const fetchDetail = (id) =>
  fetch(`/api/appointments/${id}`).then(parseResponse);
export const fetchReport = (from, to) =>
  fetch(`/api/reports/doctors?${new URLSearchParams({ from, to })}`).then(
    parseResponse,
  );
export const updateAppointment = (id, action, payload) =>
  fetch(`/api/appointments/${id}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then(parseResponse);
