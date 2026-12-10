import {
  clearOrganizerSession,
  createEvent,
  deleteEvent,
  fetchEventAttendees,
  fetchEventById,
  fetchEvents,
  getOrganizerSession,
  organizerLogin,
  setOrganizerSession,
  updateEvent
} from "./api.js";
import {
  clearAlert,
  formatDateTime,
  getSeatMetrics,

  setAlert,
  showToast,
  toLocalDateInputValue,
  toLocalTimeInputValue
} from "./ui.js";

function ensureCategoryOption(selectEl, category) {
  if (!selectEl || !category) return;
  const match = Array.from(selectEl.options).find(
    (opt) => opt.value.toLowerCase() === category.toLowerCase()
  );
  if (match) {
    selectEl.value = match.value;
    return;
  }
  const option = document.createElement("option");
  option.value = category;
  option.textContent = category;
  selectEl.appendChild(option);
  selectEl.value = category;
}

export function initOrganizerPage() {
  const loginSection = document.getElementById("organizer-login-section");
  const dashboardSection = document.getElementById("organizer-dashboard-section");
  const sessionBar = document.getElementById("organizer-session-bar");
  const emailDisplay = document.getElementById("organizer-email-display");
  const logoutBtn = document.getElementById("btn-organizer-logout");

  const loginForm = document.getElementById("form-organizer-login");
  const loginErrorAlert = document.getElementById("login-error-alert");

  const statTotalEvents = document.getElementById("stat-total-events");
  const statTotalRegistrations = document.getElementById("stat-total-registrations");
  const statRemainingCapacity = document.getElementById("stat-remaining-capacity");

  const editorForm = document.getElementById("form-event-editor");
  const editorHeading = document.getElementById("editor-heading");
  const editorEventId = document.getElementById("editor-event-id");
  const editorTitle = document.getElementById("editor-title");
  const editorVenue = document.getElementById("editor-venue");
  const editorCategory = document.getElementById("editor-category");
  const editorDate = document.getElementById("editor-date");
  const editorTime = document.getElementById("editor-time");
  const editorTotalSeats = document.getElementById("editor-total-seats");
  const editorStatus = document.getElementById("editor-status");
  const editorDescription = document.getElementById("editor-description");

  const eventsTableBody = document.querySelector("#table-organizer-events tbody");
  const eventRowTemplate = document.getElementById("tpl-organizer-row");

  const attendeesHeading = document.getElementById("heading-attendees");
  const attendeeSummaryPill = document.getElementById("attendee-summary-pill");
  const attendeesTableBody = document.querySelector("#table-attendees tbody");
  const attendeeRowTemplate = document.getElementById("tpl-attendee-row");

  if (!loginSection || !dashboardSection || !eventsTableBody || !eventRowTemplate) {
    return;
  }

  // Schema has no status column on public.events, so hide the mockup status input.
  if (editorStatus) {
    editorStatus.closest(".form-group")?.classList.add("hidden");
  }

  let loadedEvents = [];

  function resetAttendeesPanel() {
    if (attendeesHeading) {
      attendeesHeading.textContent = "Registered Attendees";
    }
    if (attendeeSummaryPill) {
      attendeeSummaryPill.textContent = "Select an event";
    }
    if (attendeesTableBody) {
      attendeesTableBody.replaceChildren();
    }
  }

  function updateMetrics(events) {
    const totalEvents = events.length;
    const totalRegistered = events.reduce((sum, ev) => sum + (Number(ev.registered) || 0), 0);
    const totalSeatsLeft = events.reduce((sum, ev) => sum + (Number(ev.seats_left) || 0), 0);

    if (statTotalEvents) statTotalEvents.textContent = String(totalEvents);
    if (statTotalRegistrations) statTotalRegistrations.textContent = String(totalRegistered);
    if (statRemainingCapacity) statRemainingCapacity.textContent = String(totalSeatsLeft);
  }

  function renderOrganizerEvents(events) {
    eventsTableBody.replaceChildren();

    if (events.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "table-secondary";
      td.textContent = "No upcoming events found. Create one above.";
      tr.appendChild(td);
      eventsTableBody.appendChild(tr);
      return;
    }

    for (const event of events) {
      const fragment = eventRowTemplate.content.cloneNode(true);
      const row = fragment.querySelector("tr");
      const titleEl = fragment.querySelector('[data-field="title"]');
      const categoryEl = fragment.querySelector('[data-field="category"]');
      const datetimeEl = fragment.querySelector('[data-field="datetime"]');
      const venueEl = fragment.querySelector('[data-field="venue"]');
      const ratioEl = fragment.querySelector('[data-field="capacity_ratio"]');
      const remainingEl = fragment.querySelector('[data-field="remaining_seats"]');
      const progressEl = fragment.querySelector('[data-field="capacity_progress"]');
      const statusEl = fragment.querySelector('[data-field="status"]');

      const viewBtn = fragment.querySelector('[data-action="view-attendees"]');
      const editBtn = fragment.querySelector('[data-action="edit-event"]');
      const cancelBtn = fragment.querySelector('[data-action="cancel-event"]');
      const deleteBtn = fragment.querySelector('[data-action="delete-event"]');

      const metrics = getSeatMetrics(event);

      row.dataset.eventId = String(event.id);
      titleEl.textContent = event.title;
      categoryEl.textContent = event.category;
      datetimeEl.textContent = formatDateTime(event.starts_at);
      venueEl.textContent = event.venue;

      ratioEl.textContent = `${metrics.registered} / ${metrics.capacity}`;
      remainingEl.textContent = `${metrics.seatsLeft} seats left`;
      remainingEl.className = `badge badge-sm ${metrics.badgeClass}`;
      progressEl.className = `progress-fill ${metrics.fillClass}`;
      progressEl.style.width = `${metrics.percentUsed}%`;

      statusEl.textContent = metrics.seatsLeft === 0 ? "Full" : "Active";
      statusEl.className = `badge ${metrics.seatsLeft === 0 ? "badge-full" : "badge-active"}`;

      if (viewBtn) viewBtn.dataset.eventId = String(event.id);
      if (editBtn) editBtn.dataset.eventId = String(event.id);
      if (cancelBtn) cancelBtn.classList.add("hidden");
      if (deleteBtn) deleteBtn.dataset.eventId = String(event.id);

      eventsTableBody.appendChild(fragment);
    }
  }

  function setAuthUI(session) {
    if (session) {
      loginSection.classList.add("hidden");
      dashboardSection.classList.remove("hidden");
      sessionBar?.classList.remove("hidden");
      if (emailDisplay) emailDisplay.textContent = session.email || "Organizer";
    } else {
      loginSection.classList.remove("hidden");
      dashboardSection.classList.add("hidden");
      sessionBar?.classList.add("hidden");
      if (emailDisplay) emailDisplay.textContent = "";
      loadedEvents = [];
      updateMetrics([]);
      eventsTableBody.replaceChildren();
      resetAttendeesPanel();
    }
  }

  async function loadDashboardEvents() {
    try {
      const data = await fetchEvents();
      loadedEvents = data.events || [];
      updateMetrics(loadedEvents);
      renderOrganizerEvents(loadedEvents);
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function handleAuthFailure(error) {
    if (error.status === 401 || error.status === 403) {
      clearOrganizerSession();
      setAuthUI(null);
    }
    showToast(error.message, "error");
  }

  function populateEditorForEvent(event) {
    if (!editorForm) return;
    if (editorEventId) editorEventId.value = String(event.id);
    if (editorTitle) editorTitle.value = event.title || "";
    if (editorVenue) editorVenue.value = event.venue || "";
    if (editorCategory) ensureCategoryOption(editorCategory, event.category);
    if (editorDate) editorDate.value = toLocalDateInputValue(event.starts_at);
    if (editorTime) editorTime.value = toLocalTimeInputValue(event.starts_at);
    if (editorTotalSeats) editorTotalSeats.value = String(event.capacity || "");
    if (editorDescription) editorDescription.value = event.description || "";
    if (editorHeading) editorHeading.textContent = `Edit Event — ${event.title}`;

    editorForm.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleViewAttendees(eventId) {
    const session = getOrganizerSession();
    if (!session) {
      setAuthUI(null);
      showToast("Please sign in as an organizer.", "error");
      return;
    }

    try {
      const [eventData, attendeesData] = await Promise.all([
        fetchEventById(eventId),
        fetchEventAttendees(eventId, session.token)
      ]);

      const ev = eventData.event;
      const attendees = attendeesData.attendees || [];
      const metrics = getSeatMetrics(ev);

      if (attendeesHeading) {
        attendeesHeading.textContent = `Registered Attendees — ${ev.title}`;
      }
      if (attendeeSummaryPill) {
        attendeeSummaryPill.textContent = `${metrics.registered} Registered • ${metrics.seatsLeft} Seats Left`;
      }
      if (attendeesTableBody) {
        attendeesTableBody.replaceChildren();

        if (attendees.length === 0) {
          const tr = document.createElement("tr");
          const td = document.createElement("td");
          td.colSpan = 4;
          td.className = "table-secondary";
          td.textContent = "No students have registered for this event yet.";
          tr.appendChild(td);
          attendeesTableBody.appendChild(tr);
          return;
        }

        for (const attendee of attendees) {
          if (attendeeRowTemplate) {
            const fragment = attendeeRowTemplate.content.cloneNode(true);
            const nameEl = fragment.querySelector('[data-field="student_name"]');
            const idEl = fragment.querySelector('[data-field="student_id"]');
            const emailEl = fragment.querySelector('[data-field="student_email"]');
            const createdEl = fragment.querySelector('[data-field="registered_at"]');

            if (nameEl) nameEl.textContent = attendee.student_name || "";
            if (idEl) idEl.textContent = attendee.student_id || "";
            if (emailEl) emailEl.textContent = attendee.email || "";
            if (createdEl) createdEl.textContent = formatDateTime(attendee.created_at);

            attendeesTableBody.appendChild(fragment);
          } else {
            const tr = document.createElement("tr");
            const values = [
              attendee.student_name || "",
              attendee.student_id || "",
              attendee.email || "",
              formatDateTime(attendee.created_at)
            ];
            for (const value of values) {
              const td = document.createElement("td");
              td.textContent = value;
              tr.appendChild(td);
            }
            attendeesTableBody.appendChild(tr);
          }
        }
      }
    } catch (error) {
      handleAuthFailure(error);
    }
  }

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearAlert(loginErrorAlert);

    const email = document.getElementById("login-email")?.value.trim() || "";
    const password = document.getElementById("login-password")?.value || "";

    loginForm.classList.add("is-loading");
    try {
      const data = await organizerLogin({ email, password });
      const resolvedEmail = data.user?.email || email;
      setOrganizerSession(data.access_token, resolvedEmail);
      loginForm.reset();
      setAuthUI(getOrganizerSession());
      showToast(data.message, "success");
      await loadDashboardEvents();
    } catch (error) {
      setAlert(loginErrorAlert, error.message, "error");
      showToast(error.message, "error");
    } finally {
      loginForm.classList.remove("is-loading");
    }
  });

  logoutBtn?.addEventListener("click", () => {
    clearOrganizerSession();
    editorForm?.reset();
    if (editorEventId) editorEventId.value = "";
    if (editorHeading) editorHeading.textContent = "Create / Edit Event";
    setAuthUI(null);
    showToast("Signed out successfully.", "success");
  });

  editorForm?.addEventListener("reset", () => {
    if (editorEventId) editorEventId.value = "";
    if (editorHeading) editorHeading.textContent = "Create / Edit Event";
  });

  editorForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const session = getOrganizerSession();
    if (!session) {
      setAuthUI(null);
      showToast("Please sign in as an organizer.", "error");
      return;
    }

    const dateVal = editorDate?.value || "";
    const timeVal = editorTime?.value || "";
    const combinedDate = new Date(`${dateVal}T${timeVal}`);
    if (Number.isNaN(combinedDate.getTime())) {
      showToast("Enter a valid event date and time.", "error");
      return;
    }

    const payload = {
      title: editorTitle?.value.trim() || "",
      description: editorDescription?.value.trim() || "",
      category: editorCategory?.value || "",
      venue: editorVenue?.value.trim() || "",
      starts_at: combinedDate.toISOString(),
      capacity: Number(editorTotalSeats?.value)
    };

    const editingId = editorEventId?.value.trim();
    editorForm.classList.add("is-loading");

    try {
      const data = editingId
        ? await updateEvent(editingId, payload, session.token)
        : await createEvent(payload, session.token);

      showToast(data.message, "success");
      editorForm.reset();
      if (editorEventId) editorEventId.value = "";
      if (editorHeading) editorHeading.textContent = "Create / Edit Event";
      await loadDashboardEvents();
    } catch (error) {
      handleAuthFailure(error);
    } finally {
      editorForm.classList.remove("is-loading");
    }
  });

  eventsTableBody.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const eventId = btn.dataset.eventId;
    if (!eventId) return;

    if (action === "edit-event") {
      const targetEvent = loadedEvents.find((ev) => String(ev.id) === String(eventId));
      if (targetEvent) {
        populateEditorForEvent(targetEvent);
      }
      return;
    }

    if (action === "view-attendees") {
      await handleViewAttendees(eventId);
      return;
    }

    if (action === "delete-event") {
      const targetEvent = loadedEvents.find((ev) => String(ev.id) === String(eventId));
      const label = targetEvent ? `"${targetEvent.title}"` : "this event";
      if (!window.confirm(`Delete ${label}? This will also delete its registrations.`)) {
        return;
      }

      const session = getOrganizerSession();
      if (!session) {
        setAuthUI(null);
        showToast("Please sign in as an organizer.", "error");
        return;
      }

      try {
        const data = await deleteEvent(eventId, session.token);
        showToast(data.message, "success");
        if (editorEventId && editorEventId.value === String(eventId)) {
          editorForm?.reset();
          editorEventId.value = "";
          if (editorHeading) editorHeading.textContent = "Create / Edit Event";
        }
        await loadDashboardEvents();
      } catch (error) {
        handleAuthFailure(error);
      }
    }
  });

  const existingSession = getOrganizerSession();
  setAuthUI(existingSession);
  if (existingSession) {
    loadDashboardEvents();
  }
}

