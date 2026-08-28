const STORAGE_KEY = 'mealOrganizerData';

/** @typedef {{id:string, name:string, type:'comida'|'cena'|'ambas', date:string|null, notes:string, taken:boolean, takenDate:string|null, createdAt:string}} Meal */

function loadMeals() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.meals) ? parsed.meals : [];
  } catch {
    return [];
  }
}

function saveMeals(meals) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ meals }));
}

let meals = loadMeals();

function todayISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function formatDateLabel(iso) {
  const today = todayISO();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowISO = tomorrow.toISOString().slice(0, 10);

  if (iso === today) return 'Hoy';
  if (iso === tomorrowISO) return 'Mañana';

  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
}

function typeLabel(type) {
  return { comida: 'Comida', cena: 'Cena', ambas: 'Comida y cena' }[type] || type;
}

// ---- Form ----
const form = document.getElementById('meal-form');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('meal-name').value.trim();
  if (!name) return;
  const type = form.querySelector('input[name="meal-type"]:checked').value;
  const date = document.getElementById('meal-date').value || null;
  const notes = document.getElementById('meal-notes').value.trim();

  meals.push({
    id: crypto.randomUUID(),
    name,
    type,
    date,
    notes,
    taken: false,
    takenDate: null,
    createdAt: new Date().toISOString(),
  });
  saveMeals(meals);
  form.reset();
  document.querySelector('input[name="meal-type"][value="comida"]').checked = true;
  render();
});

// ---- Tabs ----
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// ---- Rendering ----
const template = document.getElementById('meal-item-template');

function buildMealItem(meal) {
  const node = template.content.cloneNode(true);
  const item = node.querySelector('.meal-item');
  item.dataset.id = meal.id;
  if (meal.taken) item.classList.add('taken');

  const checkbox = node.querySelector('.taken-checkbox');
  checkbox.checked = meal.taken;
  checkbox.addEventListener('change', () => {
    meal.taken = checkbox.checked;
    meal.takenDate = checkbox.checked ? todayISO() : null;
    saveMeals(meals);
    render();
  });

  const badge = node.querySelector('.meal-type-badge');
  badge.textContent = typeLabel(meal.type);
  badge.classList.add(meal.type);

  node.querySelector('.meal-name').textContent = meal.name;

  const notesEl = node.querySelector('.meal-notes');
  notesEl.textContent = meal.notes ? `· ${meal.notes}` : '';

  const takenDateEl = node.querySelector('.meal-taken-date');
  takenDateEl.textContent = meal.taken && meal.takenDate ? `Tomada el ${meal.takenDate}` : '';

  const dateInput = node.querySelector('.assign-date-input');
  dateInput.value = meal.date || '';
  dateInput.addEventListener('change', () => {
    meal.date = dateInput.value || null;
    saveMeals(meals);
    render();
  });

  node.querySelector('.delete-btn').addEventListener('click', () => {
    if (!confirm(`¿Eliminar "${meal.name}"?`)) return;
    meals = meals.filter((m) => m.id !== meal.id);
    saveMeals(meals);
    render();
  });

  return item;
}

function render() {
  renderPlanner();
  renderPool();
  renderHistory();
}

function renderPlanner() {
  const container = document.getElementById('planner-list');
  const empty = document.getElementById('planner-empty');
  container.innerHTML = '';

  const scheduled = meals
    .filter((m) => m.date && !m.taken)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (scheduled.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  const byDate = {};
  scheduled.forEach((m) => {
    (byDate[m.date] ||= []).push(m);
  });

  Object.keys(byDate)
    .sort()
    .forEach((date) => {
      const group = document.createElement('div');
      group.className = 'day-group';

      const title = document.createElement('div');
      title.className = 'day-group-title';
      title.innerHTML = `${formatDateLabel(date)}<span class="day-date">${date}</span>`;
      group.appendChild(title);

      const list = document.createElement('div');
      list.className = 'list';
      byDate[date].forEach((m) => list.appendChild(buildMealItem(m)));
      group.appendChild(list);

      container.appendChild(group);
    });
}

function renderPool() {
  const container = document.getElementById('pool-list');
  const empty = document.getElementById('pool-empty');
  container.innerHTML = '';

  const pool = meals
    .filter((m) => !m.date && !m.taken)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  if (pool.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  pool.forEach((m) => container.appendChild(buildMealItem(m)));
}

function renderHistory() {
  const container = document.getElementById('history-list');
  const empty = document.getElementById('history-empty');
  container.innerHTML = '';

  const history = meals
    .filter((m) => m.taken)
    .sort((a, b) => (b.takenDate || '').localeCompare(a.takenDate || ''));

  if (history.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  history.forEach((m) => container.appendChild(buildMealItem(m)));
}

render();
