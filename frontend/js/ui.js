export function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container || !message) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : "toast-success"}`;

  const title = document.createElement("strong");
  title.className = "toast-title";
  title.textContent = type === "error" ? "Error" : "Success";

  const body = document.createElement("span");
  body.className = "toast-message";
  body.textContent = message;

  toast.append(title, body);
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 4000);
}

export function setAlert(element, message, type = "error") {
  if (!element) return;
  element.textContent = message;
  element.classList.remove("hidden", "alert-error", "alert-success");
  element.classList.add(type === "success" ? "alert-success" : "alert-error");
}

export function clearAlert(element) {
  if (!element) return;
  element.textContent = "";
  element.classList.add("hidden");
  element.classList.remove("alert-error", "alert-success");
}

export function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function formatTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatDateTime(isoString) {
  const dateStr = formatDate(isoString);
  const timeStr = formatTime(isoString);
  if (!dateStr || !timeStr) return "";
  return `${dateStr} • ${timeStr}`;
}

export function toLocalDateInputValue(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toLocalTimeInputValue(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function getSeatMetrics(event) {
  const capacity = Math.max(Number(event.capacity) || 0, 1);
  const registered = Math.max(Number(event.registered) || 0, 0);
  const seatsLeft = Math.max(
    event.seats_left !== undefined ? Number(event.seats_left) : capacity - registered,
    0
  );
  const percentUsed = Math.min(Math.round((registered / capacity) * 100), 100);

  if (seatsLeft === 0) {
    return {
      capacity,
      registered,
      seatsLeft,
      percentUsed: 100,
      label: "Event Full",
      badgeClass: "badge-full",
      fillClass: "progress-fill-full"
    };
  }

  if (seatsLeft / capacity <= 0.25) {
    return {
      capacity,
      registered,
      seatsLeft,
      percentUsed,
      label: "Filling Fast",
      badgeClass: "badge-filling",
      fillClass: "progress-fill-filling"
    };
  }

  return {
    capacity,
    registered,
    seatsLeft,
    percentUsed,
    label: "Open",
    badgeClass: "badge-open",
    fillClass: "progress-fill-open"
  };
}

