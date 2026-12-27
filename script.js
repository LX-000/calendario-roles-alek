const YEAR = 2027;
const months = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const db = window.supabase.createClient(
  window.SUPABASE_CONFIG.url,
  window.SUPABASE_CONFIG.publishableKey
);

let selectedMonth = 0;
let isAdmin = false;
let editingId = null;
let appointments = [];

const dom = window.document;
const monthList = dom.getElementById("monthList");
const grid = dom.getElementById("calendarGrid");
const monthTitle = dom.getElementById("monthTitle");
const monthEyebrow = dom.getElementById("monthEyebrow");
const appointmentDialog = dom.getElementById("appointmentDialog");
const loginDialog = dom.getElementById("loginDialog");
const form = dom.getElementById("appointmentForm");
const deleteButton = dom.getElementById("deleteButton");

async function loadAppointments() {
  const { data, error } = await db
    .from("appointments")
    .select("id,title,date,time,notes")
    .gte("date", "2027-01-01")
    .lte("date", "2027-12-31")
    .order("date")
    .order("time");

  if (error) {
    grid.innerHTML = `<div class="loading-error">Não foi possível carregar os compromissos: ${escapeHtml(error.message)}</div>`;
    return;
  }
  appointments = data || [];
  render();
}

function escapeHtml(value) {
  const node = dom.createElement("span");
  node.textContent = value;
  return node.innerHTML;
}

function render() {
  monthTitle.textContent = months[selectedMonth];
  monthEyebrow.textContent = months[selectedMonth].toUpperCase();
  dom.getElementById("addButton").hidden = !isAdmin;

  monthList.innerHTML = "";
  months.forEach((name, index) => {
    const prefix = `${YEAR}-${String(index + 1).padStart(2, "0")}-`;
    const count = appointments.filter(item => item.date.startsWith(prefix)).length;
    const button = dom.createElement("button");
    button.type = "button";
    button.className = `month-button${index === selectedMonth ? " active" : ""}`;
    button.innerHTML = `<span>${name}</span>${count ? `<span class="month-count">${count}</span>` : ""}`;
    button.onclick = () => { selectedMonth = index; render(); };
    monthList.appendChild(button);
  });

  grid.innerHTML = "";
  const firstDay = new Date(YEAR, selectedMonth, 1).getDay();
  const dayCount = new Date(YEAR, selectedMonth + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = dom.createElement("div");
    empty.className = "day empty";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= dayCount; day++) {
    const date = `${YEAR}-${String(selectedMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const daily = appointments.filter(item => item.date === date);
    const cell = dom.createElement("button");
    cell.type = "button";
    cell.className = `day${isAdmin ? " admin" : ""}${daily.length ? " has-events" : ""}`;
    cell.innerHTML = `<span class="day-number">${day}</span>`;

    daily.slice(0, 2).forEach(item => {
      const chip = dom.createElement("span");
      chip.className = "appointment-chip";
      chip.innerHTML = `<span>${escapeHtml(item.title)}</span>`;
      chip.title = `${item.time} - ${item.title}${item.notes ? `\n${item.notes}` : ""}`;
      chip.onclick = event => { event.stopPropagation(); openDetails(item); };
      cell.appendChild(chip);
    });

    if (isAdmin) cell.onclick = () => openEditor(null, date);
    else if (daily.length) cell.onclick = () => openDetails(daily[0]);
    grid.appendChild(cell);
  }
}

function setReadOnly(readOnly) {
  ["titleInput","dateInput","timeInput","notesInput"].forEach(id => {
    dom.getElementById(id).disabled = readOnly;
  });
  dom.querySelector(".save-button").hidden = readOnly;
}

function openEditor(id = null, date = null) {
  if (!isAdmin) return;
  editingId = id;
  const item = id ? appointments.find(entry => entry.id === id) : null;
  dom.getElementById("dialogTitle").textContent = item ? "Editar compromisso" : "Adicionar compromisso";
  dom.getElementById("dialogEyebrow").textContent = item ? "COMPROMISSO" : "NOVO COMPROMISSO";
  dom.getElementById("titleInput").value = item?.title || "";
  dom.getElementById("dateInput").value = item?.date || date || `${YEAR}-${String(selectedMonth + 1).padStart(2, "0")}-01`;
  dom.getElementById("timeInput").value = item?.time || "09:00";
  dom.getElementById("notesInput").value = item?.notes || "";
  setReadOnly(false);
  deleteButton.hidden = !item;
  appointmentDialog.showModal();
}

function openDetails(item) {
  editingId = item.id;
  dom.getElementById("dialogTitle").textContent = item.title;
  dom.getElementById("dialogEyebrow").textContent = formatDate(item.date);
  dom.getElementById("titleInput").value = item.title;
  dom.getElementById("dateInput").value = item.date;
  dom.getElementById("timeInput").value = item.time;
  dom.getElementById("notesInput").value = item.notes || "";
  setReadOnly(!isAdmin);
  deleteButton.hidden = !isAdmin;
  if (isAdmin) dom.querySelector(".save-button").hidden = false;
  appointmentDialog.showModal();
}

function formatDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} de ${months[month - 1].toLowerCase()} de ${year}`;
}

form.onsubmit = async event => {
  event.preventDefault();
  if (!isAdmin) return;

  const item = {
    title: dom.getElementById("titleInput").value.trim(),
    date: dom.getElementById("dateInput").value,
    time: dom.getElementById("timeInput").value,
    notes: dom.getElementById("notesInput").value.trim()
  };
  if (!item.title || !item.date || !item.time) return;

  const result = editingId
    ? await db.from("appointments").update(item).eq("id", editingId)
    : await db.from("appointments").insert(item);

  if (result.error) {
    alert(`Não foi possível salvar: ${result.error.message}`);
    return;
  }
  selectedMonth = new Date(`${item.date}T00:00:00`).getMonth();
  appointmentDialog.close();
  await loadAppointments();
};

deleteButton.onclick = async () => {
  if (!isAdmin || !editingId) return;
  if (!confirm("Excluir este compromisso?")) return;
  const { error } = await db.from("appointments").delete().eq("id", editingId);
  if (error) {
    alert(`Não foi possível excluir: ${error.message}`);
    return;
  }
  appointmentDialog.close();
  await loadAppointments();
};

dom.getElementById("closeDialog").onclick = () => appointmentDialog.close();
dom.getElementById("closeLogin").onclick = () => loginDialog.close();
dom.getElementById("addButton").onclick = () => openEditor();
dom.getElementById("prevMonth").onclick = () => { selectedMonth = (selectedMonth + 11) % 12; render(); };
dom.getElementById("nextMonth").onclick = () => { selectedMonth = (selectedMonth + 1) % 12; render(); };
dom.getElementById("todayButton").onclick = () => { selectedMonth = 0; render(); };

dom.getElementById("adminButton").onclick = async () => {
  if (isAdmin) await db.auth.signOut();
  else loginDialog.showModal();
};

dom.getElementById("loginForm").onsubmit = async event => {
  event.preventDefault();
  dom.getElementById("loginError").textContent = "";
  const email = dom.getElementById("emailInput").value.trim();
  const password = dom.getElementById("passwordInput").value;
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) dom.getElementById("loginError").textContent = "E-mail ou senha incorretos.";
  else loginDialog.close();
};

db.auth.onAuthStateChange((_event, session) => {
  isAdmin = Boolean(session);
  updateAdminStatus();
  render();
});

async function restoreSession() {
  const { data } = await db.auth.getSession();
  isAdmin = Boolean(data.session);
  updateAdminStatus();
  await loadAppointments();
}

function updateAdminStatus() {
  const status = dom.getElementById("adminStatus");
  status.textContent = isAdmin ? "Administrador" : "Visualização";
  status.classList.toggle("active", isAdmin);
}

restoreSession();
