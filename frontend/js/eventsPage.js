import { fetchEvents } from "./api.js";
import { formatDateTime, getSeatMetrics, showToast } from "./ui.js";

function syncCategoryOptions(selectEl, events) {
  const existingValues = new Set(
    Array.from(selectEl.options).map((option) => option.value.toLowerCase())
  );

  for (const event of events) {
    if (!event.category) continue;
    const lower = event.category.toLowerCase();
    if (!existingValues.has(lower)) {
      const option = document.createElement("option");
      option.value = event.category;
      option.textContent = event.category;
      selectEl.appendChild(option);
      existingValues.add(lower);
    }
  }
}

function sortEvents(events, sortBy) {
  const copy = [...events];
  if (sortBy === "seats_desc") {
    copy.sort((a, b) => (Number(b.seats_left) || 0) - (Number(a.seats_left) || 0));
  } else {
    copy.sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  }
  return copy;
}

function renderEvents(gridEl, emptyEl, templateEl, events) {
  gridEl.replaceChildren();

  if (events.length === 0) {
    emptyEl.classList.remove("hidden");
    return;
  }

  emptyEl.classList.add("hidden");

  for (const event of events) {
    const fragment = templateEl.content.cloneNode(true);
    const card = fragment.querySelector(".event-card");
    const categoryEl = fragment.querySelector('[data-field="category"]');
    const statusBadgeEl = fragment.querySelector('[data-field="status_badge"]');
    const titleEl = fragment.querySelector('[data-field="title"]');
    const datetimeEl = fragment.querySelector('[data-field="datetime"]');
    const venueEl = fragment.querySelector('[data-field="venue"]');
    const seatsSummaryEl = fragment.querySelector('[data-field="seats_summary"]');
    const progressEl = fragment.querySelector('[data-field="seats_progress"]');
    const progressTrackEl = fragment.querySelector(".progress-track");
    const detailsLinkEl = fragment.querySelector('[data-action="view-details"]');

    const metrics = getSeatMetrics(event);

    card.dataset.eventId = String(event.id);
    categoryEl.textContent = event.category;

    statusBadgeEl.textContent = metrics.label;
    statusBadgeEl.className = `badge ${metrics.badgeClass}`;

    titleEl.textContent = event.title;
    datetimeEl.textContent = formatDateTime(event.starts_at);
    venueEl.textContent = event.venue;
    seatsSummaryEl.textContent = `${metrics.seatsLeft} / ${metrics.capacity} seats left`;

    progressEl.className = `progress-fill ${metrics.fillClass}`;
    progressEl.style.width = `${metrics.percentUsed}%`;
    if (progressTrackEl) {
      progressTrackEl.setAttribute("aria-valuenow", String(metrics.percentUsed));
    }

    detailsLinkEl.href = `event-details.html?id=${encodeURIComponent(event.id)}`;
    detailsLinkEl.dataset.eventId = String(event.id);

    gridEl.appendChild(fragment);
  }
}

export function initEventsPage() {
  const gridEl = document.getElementById("events-grid");
  const emptyEl = document.getElementById("events-empty-state");
  const templateEl = document.getElementById("tpl-event-card");
  const searchInput = document.getElementById("input-event-search");
  const categorySelect = document.getElementById("select-category-filter");
  const sortSelect = document.getElementById("select-sort-events");

  if (!gridEl || !emptyEl || !templateEl) return;

  let currentEvents = [];
  let categoriesInitialized = false;
  let searchTimer = null;

  async function loadEvents() {
    gridEl.classList.add("is-loading");
    try {
      const data = await fetchEvents({
        search: searchInput?.value || "",
        category: categorySelect?.value || "all"
      });

      currentEvents = data.events || [];

      if (!categoriesInitialized && categorySelect) {
        syncCategoryOptions(categorySelect, currentEvents);
        categoriesInitialized = true;
      }

      const sorted = sortEvents(currentEvents, sortSelect?.value || "date_asc");
      renderEvents(gridEl, emptyEl, templateEl, sorted);
    } catch (error) {
      gridEl.replaceChildren();
      emptyEl.classList.remove("hidden");
      showToast(error.message, "error");
    } finally {
      gridEl.classList.remove("is-loading");
    }
  }

  searchInput?.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(loadEvents, 250);
  });

  categorySelect?.addEventListener("change", loadEvents);

  sortSelect?.addEventListener("change", () => {
    const sorted = sortEvents(currentEvents, sortSelect.value);
    renderEvents(gridEl, emptyEl, templateEl, sorted);
  });

  loadEvents();
}

