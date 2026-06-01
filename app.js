/*
  CONFIGURACIÓN SUPABASE
  1. Crea el proyecto en Supabase.
  2. Ejecuta el SQL incluido en supabase/supabase_sql.txt.
  3. Reemplaza SUPABASE_URL y SUPABASE_ANON_KEY con los datos de tu proyecto.
*/

const SUPABASE_URL = "https://opvqrsmcpkikaivibslg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KFlTHkCIAtx8HNBFRakIvQ_b4kbQrqQ";

const TABLE_NAME = "gastos_viaje";
const PERSONAS = ["Tistipi", "Patty"];

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const form = document.getElementById("expenseForm");
const prestamista = document.getElementById("prestamista");
const deudor = document.getElementById("deudor");
const monto = document.getElementById("monto");
const moneda = document.getElementById("moneda");
const fecha = document.getElementById("fecha");
const categoria = document.getElementById("categoria");
const concepto = document.getElementById("concepto");
const nota = document.getElementById("nota");
const submitBtn = document.getElementById("submitBtn");
const formMessage = document.getElementById("formMessage");
const connectionStatus = document.getElementById("connectionStatus");
const expensesBody = document.getElementById("expensesBody");
const mobileHistory = document.getElementById("mobileHistory");
const refreshBtn = document.getElementById("refreshBtn");
const totalTistipi = document.getElementById("totalTistipi");
const totalPatty = document.getElementById("totalPatty");
const balanceText = document.getElementById("balanceText");
const balanceDetail = document.getElementById("balanceDetail");
const currencyFilter = document.getElementById("currencyFilter");
const currentCurrencyLabel = document.getElementById("currentCurrencyLabel");
const historyCount = document.getElementById("historyCount");

let expenses = [];

function getLocalDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

fecha.value = getLocalDateValue();

function showMessage(message, type = "") {
  formMessage.textContent = message;
  formMessage.className = `form-message ${type}`.trim();
}

function formatMoney(value, currency) {
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
}

function validateDifferentPeople() {
  if (prestamista.value === deudor.value) {
    deudor.value = PERSONAS.find((persona) => persona !== prestamista.value);
  }
}

prestamista.addEventListener("change", validateDifferentPeople);
deudor.addEventListener("change", validateDifferentPeople);

function setConnectionStatus(ok, text) {
  connectionStatus.textContent = text;
  connectionStatus.className = ok ? "status-card status-ok" : "status-card status-error";
}

async function loadExpenses() {
  expensesBody.innerHTML = `<tr><td colspan="6" class="empty-state">Cargando registros...</td></tr>`;
  mobileHistory.innerHTML = `<article class="empty-mobile-card">Cargando registros...</article>`;

  const { data, error } = await supabaseClient
    .from(TABLE_NAME)
    .select("*")
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    setConnectionStatus(false, "Error Supabase");
    const errorMessage = "No se pudieron cargar los registros. Revisa URL, anon key, tabla y políticas RLS.";
    expensesBody.innerHTML = `<tr><td colspan="6" class="empty-state">${errorMessage}</td></tr>`;
    mobileHistory.innerHTML = `<article class="empty-mobile-card">${errorMessage}</article>`;
    console.error(error);
    return;
  }

  expenses = data || [];
  setConnectionStatus(true, "Conectado");
  renderExpenses();
  renderSummary();
}

function renderExpenses() {
  historyCount.textContent = `${expenses.length} ${expenses.length === 1 ? "registro" : "registros"}`;

  if (!expenses.length) {
    expensesBody.innerHTML = `<tr><td colspan="6" class="empty-state">Aún no hay gastos registrados.</td></tr>`;
    mobileHistory.innerHTML = `<article class="empty-mobile-card">Aún no hay gastos registrados.</article>`;
    return;
  }

  expensesBody.innerHTML = expenses
    .map((expense) => {
      const note = expense.nota ? `<span class="tag">${escapeHtml(expense.nota)}</span>` : "";
      return `
        <tr>
          <td>${formatDate(expense.fecha)}</td>
          <td>${escapeHtml(expense.prestamista)}</td>
          <td>${escapeHtml(expense.deudor)}</td>
          <td>
            <strong>${escapeHtml(expense.concepto)}</strong><br />
            <span class="tag">${escapeHtml(expense.categoria)}</span>
            ${note}
          </td>
          <td class="amount">${formatMoney(expense.monto, expense.moneda)}</td>
          <td><button class="delete-btn" type="button" onclick="deleteExpense('${expense.id}')">Eliminar</button></td>
        </tr>
      `;
    })
    .join("");

  mobileHistory.innerHTML = expenses
    .map((expense) => {
      const note = expense.nota
        ? `<p><strong>Nota:</strong> ${escapeHtml(expense.nota)}</p>`
        : "";

      return `
        <article class="history-item">
          <div class="history-item-head">
            <div>
              <strong>${escapeHtml(expense.concepto)}</strong>
              <span class="label">${formatDate(expense.fecha)}</span>
            </div>
            <span class="tag amount-chip">${formatMoney(expense.monto, expense.moneda)}</span>
          </div>

          <p><strong>${escapeHtml(expense.prestamista)}</strong> prestó a <strong>${escapeHtml(expense.deudor)}</strong>.</p>

          <div class="history-item-meta">
            <span class="tag">${escapeHtml(expense.categoria)}</span>
            <span class="tag person-chip">${escapeHtml(expense.moneda)}</span>
          </div>

          ${note}

          <div class="history-item-actions">
            <button class="delete-btn" type="button" onclick="deleteExpense('${expense.id}')">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderSummary() {
  const selectedCurrency = currencyFilter.value;
  currentCurrencyLabel.textContent = selectedCurrency;

  const filtered = expenses.filter((expense) => expense.moneda === selectedCurrency);

  const tistipiLent = filtered
    .filter((expense) => expense.prestamista === "Tistipi")
    .reduce((sum, expense) => sum + Number(expense.monto), 0);

  const pattyLent = filtered
    .filter((expense) => expense.prestamista === "Patty")
    .reduce((sum, expense) => sum + Number(expense.monto), 0);

  totalTistipi.textContent = formatMoney(tistipiLent, selectedCurrency);
  totalPatty.textContent = formatMoney(pattyLent, selectedCurrency);

  const balance = tistipiLent - pattyLent;
  const absBalance = Math.abs(balance);

  if (absBalance < 0.01) {
    balanceText.textContent = "Sin deuda";
    balanceDetail.textContent = `Están equilibrados en ${selectedCurrency}.`;
  } else if (balance > 0) {
    balanceText.textContent = "Patty debe a Tistipi";
    balanceDetail.textContent = formatMoney(absBalance, selectedCurrency);
  } else {
    balanceText.textContent = "Tistipi debe a Patty";
    balanceDetail.textContent = formatMoney(absBalance, selectedCurrency);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  validateDifferentPeople();

  if (prestamista.value === deudor.value) {
    showMessage("La persona que prestó y la persona que recibió no pueden ser la misma.", "error");
    return;
  }

  const amount = Number(monto.value);
  if (!amount || amount <= 0) {
    showMessage("Ingresa un monto válido mayor a cero.", "error");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Guardando...";
  showMessage("");

  const payload = {
    prestamista: prestamista.value,
    deudor: deudor.value,
    monto: amount,
    moneda: moneda.value,
    fecha: fecha.value,
    categoria: categoria.value,
    concepto: concepto.value.trim(),
    nota: nota.value.trim() || null,
  };

  const { error } = await supabaseClient.from(TABLE_NAME).insert(payload);

  submitBtn.disabled = false;
  submitBtn.textContent = "Guardar gasto";

  if (error) {
    showMessage("No se pudo guardar. Revisa la configuración de Supabase.", "error");
    console.error(error);
    return;
  }

  form.reset();
  fecha.valueAsDate = new Date();
  prestamista.value = "Tistipi";
  deudor.value = "Patty";
  moneda.value = currencyFilter.value;
  showMessage("Gasto guardado correctamente.", "success");
  await loadExpenses();
});

async function deleteExpense(id) {
  const confirmDelete = window.confirm("¿Eliminar este registro?");
  if (!confirmDelete) return;

  const { error } = await supabaseClient.from(TABLE_NAME).delete().eq("id", id);

  if (error) {
    showMessage("No se pudo eliminar el registro.", "error");
    console.error(error);
    return;
  }

  showMessage("Registro eliminado.", "success");
  await loadExpenses();
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

refreshBtn.addEventListener("click", loadExpenses);
currencyFilter.addEventListener("change", renderSummary);
moneda.addEventListener("change", () => {
  currencyFilter.value = moneda.value;
  renderSummary();
});

loadExpenses();
