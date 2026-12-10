import { fetchEventById, registerForEvent } from "./api.js";
import {
  clearAlert,
  formatDate,
  formatTime,
  getSeatMetrics,
  setAlert,
  showToast
} from "./ui.js";

function renderDescription(container, description) {
  container.replaceChildren();
  const text = (description || "").trim();
  if (!text) {
    const p = document.createElement("p");
    p.textContent = "No additional details provided for this event.";
    container.appendChild(p);
    return;
  }

  const paragraphs = text.split(/\n+/).filter((line) => line.trim());
  for (const line of paragraphs) {
    const p = document.createElement("p");
    p.textContent = line.trim();
    container.appendChild(p);
  }
}

function renderEventDetails(event) {
  const categoryEl = document.getElementById("detail-event-category");
  const statusEl = document.getElementById("detail-event-status");
  const titleEl = document.getElementById("detail-event-title");
  const dateEl = document.getElementById("detail-event-date");
  const timeEl = document.getElementById("detail-event-time");
  const venueEl = document.getElementById("detail-event-venue");
  const organizerEl = document.getElementById("detail-event-organizer");
  const seatsEl = document.getElementById("detail-event-seats");
  const progressEl = document.getElementById("detail-event-progress");
  const progressTrackEl = progressEl?.closest(".progress-track");
  const descriptionEl = document.getElementById("detail-event-description");
  const hiddenEventIdInput = document.getElementById("reg-event-id");

  const metrics = getSeatMetrics(event);
  const isPast = new Date(event.starts_at) <= new Date();

  if (categoryEl) categoryEl.textContent = event.category;

  if (statusEl) {
    statusEl.textContent = isPast ? "Closed" : metrics.label;
    statusEl.className = `badge ${isPast ? "badge-cancelled" : metrics.badgeClass}`;
  }

  if (titleEl) titleEl.textContent = event.title;
  if (dateEl) dateEl.textContent = formatDate(event.starts_at);
  if (timeEl) timeEl.textContent = formatTime(event.starts_at);
  if (venueEl) venueEl.textContent = event.venue;
  if (organizerEl) organizerEl.textContent = "Campus Organizer";
  if (seatsEl) seatsEl.textContent = `${metrics.seatsLeft} / ${metrics.capacity} seats remaining`;

  if (progressEl) {
    progressEl.className = `progress-fill ${metrics.fillClass}`;
    progressEl.style.width = `${metrics.percentUsed}%`;
  }

  if (progressTrackEl) {
    progressTrackEl.setAttribute("aria-valuenow", String(metrics.percentUsed));
  }

  if (descriptionEl) {
    renderDescription(descriptionEl, event.description);
  }

  if (hiddenEventIdInput) {
    hiddenEventIdInput.value = String(event.id);
  }

  document.title = `CampusEvents — ${event.title}`;
}

export function initEventDetailsPage() {
  const form = document.getElementById("form-student-registration");
  const alertEl = document.getElementById("reg-form-alert");
  const submitBtn = document.getElementById("btn-submit-registration");
  const titleEl = document.getElementById("detail-event-title");
  const descriptionEl = document.getElementById("detail-event-description");

  if (!form) return;

  const eventId = new URLSearchParams(window.location.search).get("id");

  async function loadDetails() {
    if (!eventId) {
      if (titleEl) titleEl.textContent = "Event not found";
      if (descriptionEl) renderDescription(descriptionEl, "");
      if (submitBtn) submitBtn.disabled = true;
      setAlert(alertEl, "No event ID specified in the URL.", "error");
      return;
    }

    try {
      const data = await fetchEventById(eventId);
      renderEventDetails(data.event);
    } catch (error) {
      if (titleEl) titleEl.textContent = "Unable to load event";
      if (descriptionEl) renderDescription(descriptionEl, "");
      if (submitBtn) submitBtn.disabled = true;
      setAlert(alertEl, error.message, "error");
      showToast(error.message, "error");
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearAlert(alertEl);

    const hiddenId = document.getElementById("reg-event-id")?.value || eventId;
    const studentName = document.getElementById("reg-student-name")?.value || "";
    const studentId = document.getElementById("reg-student-id")?.value || "";
    const studentEmail = document.getElementById("reg-student-email")?.value || "";

    if (submitBtn) submitBtn.disabled = true;
    form.classList.add("is-loading");

    try {
      const data = await registerForEvent({
        event_id: Number(hiddenId),
        name: studentName.trim(),
        student_id: studentId.trim(),
        email: studentEmail.trim()
      });

      setAlert(alertEl, data.message, "success");
      showToast(data.message, "success");
      form.reset();
      await loadDetails();
    } catch (error) {
      setAlert(alertEl, error.message, "error");
      showToast(error.message, "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      form.classList.remove("is-loading");
    }
  });

  loadDetails();
}

