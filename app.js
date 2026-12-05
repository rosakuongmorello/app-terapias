// Datos guardados aquí permanecen en este navegador y dispositivo.
const KEYS = { appointments: "unDiaAlaVez.appointments.v1", reflection: "unDiaAlaVez.reflection.v1" };
const $ = (selector) => document.querySelector(selector);
let storageAvailable = false;
let appointments = [];
let reflection = { today: "", therapy: "" };

const appointmentForm = $("#appointment-form");
const appointmentDate = $("#appointment-date");
const appointmentTime = $("#appointment-time");
const appointmentList = $("#appointment-list");
const reflectionForm = $("#reflection-form");
const todayNote = $("#today-note");
const therapyNote = $("#therapy-note");
const storageStatus = $("#storage-status");
const storageNotice = $("#storage-notice");

function save(key, value) {
  if (!storageAvailable) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    setStorageUnavailable();
    return false;
  }
}

function load(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    setStorageUnavailable();
    return fallback;
  }
}

function setStorageUnavailable() {
  storageAvailable = false;
  storageStatus.textContent = "El almacenamiento local no está disponible. Lo que escribas no se conservará al cerrar o recargar esta página.";
  storageNotice.hidden = false;
  storageNotice.textContent = "No se pudo acceder al almacenamiento local. Puedes usar esta página mientras esté abierta, pero tus datos no se conservarán.";
}

function renderAppointments() {
  appointmentList.replaceChildren();
  if (appointments.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "Todavía no hay citas guardadas.";
    appointmentList.append(empty);
    return;
  }
  const sorted = [...appointments].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  sorted.forEach((appointment) => {
    const item = document.createElement("li");
    item.className = "appointment-item";
    const detail = document.createElement("span");
    detail.className = "appointment-date";
    const [year, month, day] = appointment.date.split("-").map(Number);
    detail.textContent = new Date(year, month - 1, day).toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    const time = document.createElement("span");
    time.className = "appointment-time";
    time.textContent = appointment.time;
    detail.append(time);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-one";
    remove.textContent = "Eliminar";
    remove.setAttribute("aria-label", `Eliminar cita del ${detail.firstChild.textContent} a las ${appointment.time}`);
    remove.addEventListener("click", () => {
      appointments = appointments.filter((entry) => entry.id !== appointment.id);
      save(KEYS.appointments, appointments);
      renderAppointments();
    });
    item.append(detail, remove);
    appointmentList.append(item);
  });
}

appointmentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!appointmentForm.reportValidity()) return;
  appointments.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, date: appointmentDate.value, time: appointmentTime.value });
  appointments = appointments.filter((entry, index, all) => all.findIndex((other) => other.date === entry.date && other.time === entry.time) === index);
  const saved = save(KEYS.appointments, appointments);
  renderAppointments();
  $("#appointment-feedback").textContent = saved ? "Cita guardada en este navegador." : "Cita añadida mientras esta página permanezca abierta.";
  appointmentForm.reset();
});

reflectionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  reflection = { today: todayNote.value, therapy: therapyNote.value };
  const saved = save(KEYS.reflection, reflection);
  $("#reflection-feedback").textContent = saved ? "Reflexión guardada en este navegador." : "Reflexión disponible mientras esta página permanezca abierta.";
});

$("#delete-reflection").addEventListener("click", () => {
  reflection = { today: "", therapy: "" };
  todayNote.value = "";
  therapyNote.value = "";
  if (storageAvailable) localStorage.removeItem(KEYS.reflection);
  $("#reflection-feedback").textContent = "La reflexión guardada se eliminó.";
});

$("#delete-all").addEventListener("click", () => {
  appointments = [];
  reflection = { today: "", therapy: "" };
  todayNote.value = "";
  therapyNote.value = "";
  if (storageAvailable) {
    try { localStorage.removeItem(KEYS.appointments); localStorage.removeItem(KEYS.reflection); }
    catch (error) { setStorageUnavailable(); }
  }
  renderAppointments();
  $("#appointment-feedback").textContent = "";
  $("#reflection-feedback").textContent = "";
  storageStatus.textContent = storageAvailable ? "Se eliminaron las citas y reflexiones guardadas en este navegador." : "Los datos de esta sesión se borraron de la página.";
});

try {
  // La prueba detecta si el navegador permite escribir y leer localStorage.
  const probe = "unDiaAlaVez.storageCheck";
  localStorage.setItem(probe, "ok");
  localStorage.removeItem(probe);
  storageAvailable = true;
  const savedAppointments = load(KEYS.appointments, []);
  appointments = Array.isArray(savedAppointments) ? savedAppointments : [];
  const savedReflection = load(KEYS.reflection, { today: "", therapy: "" });
  reflection = savedReflection && typeof savedReflection === "object" ? savedReflection : { today: "", therapy: "" };
  storageStatus.textContent = "El almacenamiento local está disponible en este navegador.";
} catch (error) {
  setStorageUnavailable();
}

todayNote.value = typeof reflection.today === "string" ? reflection.today : "";
therapyNote.value = typeof reflection.therapy === "string" ? reflection.therapy : "";
renderAppointments();
