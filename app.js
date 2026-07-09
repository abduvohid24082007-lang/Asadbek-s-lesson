const showItem = document.querySelector('[data-list="todos"]');
const emptyState = document.querySelector('[data-state="empty"]');

const formCreateEl = document.querySelector('[data-form="create"]');

const searchInput = document.querySelector('[data-field="search"]');
const sortSelect = document.querySelector('[data-field="sort"]');
const filterBtns = document.querySelectorAll("[data-filter]");

const statCount = document.querySelector('[data-stat="count"]');
const statDone = document.querySelector('[data-stat="done"]');
const statActive = document.querySelector('[data-stat="active"]');

const refreshBtn = document.querySelector('[data-action="refresh"]');
const openCreateBtn = document.querySelector('[data-action="open-create"]');

const prevBtn = document.querySelector('[data-action="prev"]');
const nextBtn = document.querySelector('[data-action="next"]');
const pageCurrent = document.querySelector('[data-page="current"]');
const pageTotal = document.querySelector('[data-page="total"]');

const baseURL = "https://biyovo1194.pythonanywhere.com/api/v1";

let allTodos = [];
let currentFilter = "all";
let currentSort = "newest";
let searchQuery = "";
let currentPage = 1;
const pageSize = 10;

async function getTodos() {
  try {
    let results = [];
    let url = baseURL + "/tasks/";

    while (url) {
      let res = await fetch(url);
      if (!res.ok) throw new Error("ma'lumot olishda muammo");
      let data = await res.json();

      results = results.concat(data.data.results);
      url = data.data.next;
    }

    allTodos = results;
    currentPage = 1;
    render();
  } catch (error) {
    console.log(error);
  }
}

formCreateEl.addEventListener("submit", (e) => {
  e.preventDefault();
  let formData = new FormData(formCreateEl);

  let title = formData.get("title")?.trim();
  if (!title) return;

  let newTodo = {
    title: title,
    description: formData.get("description"),
    completed: false,
  };
  postTodo(newTodo);
});

async function postTodo(newTodo) {
  try {
    let res = await fetch(baseURL + "/tasks/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTodo),
    });
    if (!res.ok) throw new Error("yaratilishda muammo");
    await res.json();

    formCreateEl.reset();
    await getTodos();
  } catch (error) {
    console.log(error);
  }
}

async function patchTodo(id, changes) {
  try {
    let res = await fetch(`${baseURL}/tasks/${id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    if (!res.ok) throw new Error("yangilashda muammo");
    await res.json();
    await getTodos();
  } catch (error) {
    console.log(error);
  }
}

async function deleteTodo(id) {
  try {
    let res = await fetch(`${baseURL}/tasks/${id}/`, { method: "DELETE" });
    if (!res.ok) throw new Error("o'chirishda muammo");
    await getTodos();
  } catch (error) {
    console.log(error);
  }
}

showItem.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const li = btn.closest(".todo-item");
  const id = li.dataset.id;
  const action = btn.dataset.action;

  if (action === "toggle") {
    const isCompleted = li.dataset.completed === "true";
    patchTodo(id, { completed: !isCompleted });
  }

  if (action === "delete") {
    if (confirm("Bu todo o'chirilsinmi?")) {
      deleteTodo(id);
    }
  }

  if (action === "edit") {
    const title = li.querySelector(".todo-title").textContent.trim();
    const desc = li.querySelector(".todo-desc").textContent.trim();

    const newTitle = prompt("Yangi title:", title);
    if (newTitle === null) return;
    const newDesc = prompt("Yangi description:", desc);
    if (newDesc === null) return;

    patchTodo(id, { title: newTitle, description: newDesc });
  }
});

let searchTimeout;
searchInput.addEventListener("input", (e) => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    searchQuery = e.target.value.trim().toLowerCase();
    currentPage = 1;
    render();
  }, 300);
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    currentFilter = btn.dataset.filter;
    currentPage = 1;
    render();
  });
});

sortSelect.addEventListener("change", (e) => {
  currentSort = e.target.value;
  currentPage = 1;
  render();
});

refreshBtn.addEventListener("click", () => getTodos());

prevBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    render();
  }
});

nextBtn.addEventListener("click", () => {
  const totalPages = getTotalPages();
  if (currentPage < totalPages) {
    currentPage += 1;
    render();
  }
});

function getFilteredSortedTodos() {
  let list = [...allTodos];

  // qidiruv
  if (searchQuery) {
    list = list.filter((t) => t.title.toLowerCase().includes(searchQuery));
  }

  // filter
  if (currentFilter === "active") {
    list = list.filter((t) => !t.completed);
  } else if (currentFilter === "completed") {
    list = list.filter((t) => t.completed);
  }

  // sort
  if (currentSort === "newest") {
    list.sort((a, b) => b.id - a.id);
  } else if (currentSort === "oldest") {
    list.sort((a, b) => a.id - b.id);
  } else if (currentSort === "az") {
    list.sort((a, b) => a.title.localeCompare(b.title));
  } else if (currentSort === "za") {
    list.sort((a, b) => b.title.localeCompare(a.title));
  }

  return list;
}

function getTotalPages() {
  const filtered = getFilteredSortedTodos();
  return Math.max(1, Math.ceil(filtered.length / pageSize));
}

function render() {
  const filtered = getFilteredSortedTodos();

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  showtodos(pageItems);
  renderPagination(totalPages);
  renderStats();
}

function renderPagination(totalPages) {
  pageCurrent.textContent = currentPage;
  pageTotal.textContent = totalPages;

  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;
}

function renderStats() {
  const total = allTodos.length;
  const done = allTodos.filter((t) => t.completed).length;
  const active = allTodos.filter((t) => !t.completed).length;

  statCount.textContent = total;
  statDone.textContent = done;
  statActive.textContent = active;
}

function showtodos(list) {
  showItem.innerHTML = "";

  if (!list || list.length === 0) {
    if (emptyState) emptyState.hidden = false;
    return;
  }
  if (emptyState) emptyState.hidden = true;

  list.forEach((item) => {
    showItem.innerHTML += `
      <li class="todo-item" data-id="${item.id}" data-completed="${item.completed}">
        <button
          class="${item.completed ? "check is-checked" : "check"}"
          type="button"
          aria-label="Mark as completed"
          data-action="toggle"
        >
          <span class="check-icon" aria-hidden="true">${item.completed ? "✓" : ""}</span>
        </button>

        <div class="todo-content">
          <div class="todo-top">
            <h3 class="todo-title">${item.title}</h3>
            <span class="badge ${item.completed ? "badge-done" : "badge-active"}">
              ${item.completed ? "Completed" : "Active"}
            </span>
          </div>
          <p class="todo-desc">${item.description ?? ""}</p>

          <div class="meta">
            <span class="meta-item">
              <span class="meta-label">ID:</span>
              <span class="meta-value">${item.id}</span>
            </span>
            <span class="meta-item">
              <span class="meta-label">Created:</span>
              <span class="meta-value">${item.created_at}</span>
            </span>
          </div>
        </div>

        <div class="todo-actions">
          <button class="icon-btn" type="button" title="Edit" data-action="edit">✎</button>
          <button class="icon-btn danger" type="button" title="Delete" data-action="delete">🗑</button>
        </div>
      </li>
    `;
  });
}

getTodos();
