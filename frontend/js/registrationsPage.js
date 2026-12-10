import { fetchMyRegistrations } from "./api.js";
import { formatDateTime, showToast } from "./ui.js";

function renderRegistrations(gridEl, emptyEl, templateEl, registrations, studentId) {
  gridEl.replaceChildren();

  if (registrations.length === 0) {
    emptyEl.classList.remove("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  const normalizedId = studentId.trim().toUpperCase();

  for (const reg of registrations) {
    const fragment = templateEl.content.cloneNode(true);
    const card = fragment.querySelector(".registration-card");
    const categoryEl = fragment.querySelector('[data-field="category"]');
    const titleEl = fragment.querySelector('[data-field="title"]');
    const datetimeEl = fragment.querySelector('[data-field="datetime"]');
    const venueEl = fragment.querySelector('[data-field="venue"]');
    const studentIdEl = fragment.querySelector('[data-field="student_id"]');

    card.dataset.registrationId = String(reg.event_id);
    categoryEl.textContent = `Event #${reg.event_id}`;
    titleEl.textContent = reg.title;
    datetimeEl.textContent = formatDateTime(reg.starts_at);
    venueEl.textContent = reg.venue;
    studentIdEl.textContent = normalizedId;

    gridEl.appendChild(fragment);
  }
}

export function initRegistrationsPage() {
  const form = document.getElementById("form-lookup-registrations");
  const studentIdInput = document.getElementById("input-lookup-student-id");
  const emailInput = document.getElementById("input-lookup-email");
  const gridEl = document.getElementById("my-registrations-grid");
  const emptyEl = document.getElementById("registrations-empty-state");
  const templateEl = document.getElementById("tpl-registration-card");

  if (!form || !gridEl || !emptyEl || !templateEl) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const studentId = studentIdInput?.value.trim() || "";
    const email = emailInput?.value.trim() || "";

    form.classList.add("is-loading");
    try {
      const data = await fetchMyRegistrations({
        student_id: studentId,
        email
      });

      const list = data.registrations || [];
      renderRegistrations(gridEl, emptyEl, templateEl, list, studentId);
      showToast(data.message, "success");
    } catch (error) {
      gridEl.replaceChildren();
      emptyEl.classList.add("hidden");
      showToast(error.message, "error");
    } finally {
      form.classList.remove("is-loading");
    }
  });
}

