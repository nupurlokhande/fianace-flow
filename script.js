// ===== State =====
let transactions = JSON.parse(localStorage.getItem("financeflow_transactions")) || [];
let showAll = false;

// ===== DOM references =====
const totalIncomeEl = document.getElementById("totalIncome");
const totalExpensesEl = document.getElementById("totalExpenses");
const currentBalanceEl = document.getElementById("currentBalance");

const titleInput = document.getElementById("titleInput");
const amountInput = document.getElementById("amountInput");
const categoryInput = document.getElementById("categoryInput");
const incomeRadio = document.getElementById("incomeRadio");
const expenseRadio = document.getElementById("expenseRadio");
const addBtn = document.getElementById("addBtn");

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const transactionList = document.getElementById("transactionList");
const entryCount = document.getElementById("entryCount");
const viewAllBtn = document.getElementById("viewAllBtn");
const resetBtn = document.getElementById("resetBtn");

const landingScreen = document.getElementById("landingScreen");
const trackerScreen = document.getElementById("trackerScreen");
const startIncomeInput = document.getElementById("startIncomeInput");
const startIncomeError = document.getElementById("startIncomeError");
const startTrackingBtn = document.getElementById("startTrackingBtn");

const VISIBLE_LIMIT = 5;
const SETUP_KEY = "financeflow_setup_done";

// ===== Helpers =====
function saveToStorage() {
  localStorage.setItem("financeflow_transactions", JSON.stringify(transactions));
}

function formatCurrency(num) {
  return "₹" + Math.abs(num).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

// ===== Summary =====
function updateSummary() {
  const income = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const expenses = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expenses;

  totalIncomeEl.textContent = formatCurrency(income);
  totalExpensesEl.textContent = formatCurrency(expenses);
  currentBalanceEl.textContent = (balance < 0 ? "-" : "") + formatCurrency(balance);
}

// ===== Render list =====
function renderTransactions(filterText = "") {
  transactionList.innerHTML = "";

  let list = [...transactions].reverse(); // newest first

  const query = filterText.trim().toLowerCase();
  if (query !== "") {
    list = list.filter(
      t =>
        t.title.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query)
    );
  }

  entryCount.textContent = `${list.length} ${list.length === 1 ? "entry" : "entries"}`;

  if (list.length === 0) {
    transactionList.innerHTML = `<p class="empty-state">No transactions yet — add your first entry above.</p>`;
    viewAllBtn.style.display = "none";
    return;
  }

  const itemsToShow = showAll ? list : list.slice(0, VISIBLE_LIMIT);

  itemsToShow.forEach(t => {
    const row = document.createElement("div");
    row.className = "transaction-item";

    const sign = t.type === "income" ? "+" : "-";

    row.innerHTML = `
      <div class="t-info">
        <div class="t-title">${escapeHTML(t.title)}</div>
        <div class="t-category">${escapeHTML(t.category)}</div>
      </div>
      <div class="t-amount ${t.type}">${sign} ${formatCurrency(t.amount)}</div>
      <button class="t-delete" data-id="${t.id}" aria-label="Delete ${escapeHTML(t.title)}">✕</button>
    `;

    transactionList.appendChild(row);
  });

  transactionList.querySelectorAll(".t-delete").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      transactions = transactions.filter(t => t.id !== id);
      saveToStorage();
      refreshUI();
    });
  });

  viewAllBtn.style.display = list.length > VISIBLE_LIMIT ? "block" : "none";
  viewAllBtn.textContent = showAll ? "Show less" : "View all history";
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ===== Refresh everything =====
function refreshUI() {
  updateSummary();
  renderTransactions(searchInput.value);
}

// ===== Onboarding: landing vs tracker =====
function showTracker() {
  landingScreen.classList.add("hidden");
  trackerScreen.classList.remove("hidden");
  refreshUI();
}

function showLanding() {
  trackerScreen.classList.add("hidden");
  landingScreen.classList.remove("hidden");
  startIncomeInput.value = "";
  startIncomeError.classList.remove("show");
  startIncomeInput.focus();
}

startTrackingBtn.addEventListener("click", () => {
  const income = parseFloat(startIncomeInput.value);

  if (isNaN(income) || income <= 0) {
    startIncomeError.classList.add("show");
    startIncomeInput.focus();
    return;
  }
  startIncomeError.classList.remove("show");

  transactions.push({
    id: Date.now(),
    title: "Monthly income",
    amount: income,
    category: "Other",
    type: "income"
  });

  localStorage.setItem(SETUP_KEY, "true");
  saveToStorage();
  showTracker();
});

startIncomeInput.addEventListener("keydown", e => {
  if (e.key === "Enter") startTrackingBtn.click();
});

// ===== Add transaction =====
addBtn.addEventListener("click", () => {
  const title = titleInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const category = categoryInput.value;
  const type = incomeRadio.checked ? "income" : "expense";

  if (title === "") {
    alert("Please enter a title.");
    titleInput.focus();
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    alert("Please enter a valid amount.");
    amountInput.focus();
    return;
  }
  if (category === "") {
    alert("Please select a category.");
    categoryInput.focus();
    return;
  }

  transactions.push({
    id: Date.now(),
    title,
    amount,
    category,
    type
  });

  saveToStorage();

  titleInput.value = "";
  amountInput.value = "";
  categoryInput.value = "";
  incomeRadio.checked = true;
  titleInput.focus();

  refreshUI();
});

// allow Enter key to submit from within the form fields
[titleInput, amountInput].forEach(el => {
  el.addEventListener("keydown", e => {
    if (e.key === "Enter") addBtn.click();
  });
});

// ===== Search =====
searchInput.addEventListener("input", () => {
  renderTransactions(searchInput.value);
});

searchBtn.addEventListener("click", () => {
  renderTransactions(searchInput.value);
});

searchInput.addEventListener("keydown", e => {
  if (e.key === "Enter") renderTransactions(searchInput.value);
});

// ===== View all toggle =====
viewAllBtn.addEventListener("click", () => {
  showAll = !showAll;
  renderTransactions(searchInput.value);
});

// ===== Reset all data =====
resetBtn.addEventListener("click", () => {
  if (confirm("Reset all data? This cannot be undone.")) {
    transactions = [];
    showAll = false;
    saveToStorage();
    localStorage.removeItem(SETUP_KEY);
    showLanding();
  }
});

// ===== Initial load =====
// Show the tracker directly only if onboarding was already completed.
if (localStorage.getItem(SETUP_KEY) === "true") {
  showTracker();
} else {
  landingScreen.classList.remove("hidden");
  trackerScreen.classList.add("hidden");
}