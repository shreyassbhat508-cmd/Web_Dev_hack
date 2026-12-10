import { initEventDetailsPage } from "./eventDetailsPage.js";
import { initEventsPage } from "./eventsPage.js";
import { initOrganizerPage } from "./organizerPage.js";
import { initRegistrationsPage } from "./registrationsPage.js";

document.addEventListener("DOMContentLoaded", () => {
  initEventsPage();
  initEventDetailsPage();
  initRegistrationsPage();
  initOrganizerPage();
});

