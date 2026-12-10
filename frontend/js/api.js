const API_BASE_URL = "http://localhost:5001/api";

const TOKEN_KEY = "campus_events_organizer_token";
const EMAIL_KEY = "campus_events_organizer_email";

export function getOrganizerSession() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const email = sessionStorage.getItem(EMAIL_KEY);
  return token ? { token, email: email || "" } : null;
}

export function setOrganizerSession(token, email) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(EMAIL_KEY, email || "");
}

export function clearOrganizerSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(EMAIL_KEY);
}

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function fetchEvents({ search, category } = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) {
    params.set("search", search.trim());
  }
  if (category && category !== "all") {
    params.set("category", category);
  }
  const query = params.toString();
  return apiRequest(`/events${query ? `?${query}` : ""}`);
}

export function fetchEventById(id) {
  return apiRequest(`/events/${encodeURIComponent(id)}`);
}

export function registerForEvent({ event_id, name, student_id, email }) {
  return apiRequest("/registrations", {
    method: "POST",
    body: {
      p_event_id: event_id,
      p_name: name,
      p_student_id: student_id,
      p_email: email
    }
  });
}

export function fetchMyRegistrations({ student_id, email }) {
  return apiRequest("/registrations/mine", {
    method: "POST",
    body: {
      p_student_id: student_id,
      p_email: email
    }
  });
}

export function organizerLogin({ email, password }) {
  return apiRequest("/organizer/login", {
    method: "POST",
    body: { email, password }
  });
}

export function createEvent(payload, token) {
  return apiRequest("/events", {
    method: "POST",
    body: payload,
    token
  });
}

export function updateEvent(id, payload, token) {
  return apiRequest(`/events/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: payload,
    token
  });
}

export function deleteEvent(id, token) {
  return apiRequest(`/events/${encodeURIComponent(id)}`, {
    method: "DELETE",
    token
  });
}

export function fetchEventAttendees(id, token) {
  return apiRequest(`/organizer/events/${encodeURIComponent(id)}/attendees`, {
    token
  });
}
