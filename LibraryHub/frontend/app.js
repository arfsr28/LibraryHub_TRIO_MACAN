// Konfigurasi Base URL HTTP Back-End (Ganti dengan IP Public EC2 saat deploy ke AWS)
const API_BASE_URL = "http://localhost:5000/api";

let currentUser = null;

// ==============================================================================
// AUTHENTICATION HANDLERS (HTTP POST)
// ==============================================================================
document.getElementById("show-register").addEventListener("click", (e) => {
  e.preventDefault();
  document.getElementById("login-card").classList.add("hidden");
  document.getElementById("register-card").classList.remove("hidden");
});

document.getElementById("show-login").addEventListener("click", (e) => {
  e.preventDefault();
  document.getElementById("register-card").classList.add("hidden");
  document.getElementById("login-card").classList.remove("hidden");
});

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  try {
    const res = await fetch(`${API_BASE_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Login gagal");

    currentUser = data.user;
    document.getElementById("current-user-name").textContent = currentUser.full_name;
    document.getElementById("auth-view").classList.add("hidden");
    document.getElementById("app-view").classList.remove("hidden");
    loadAllData();
  } catch (err) {
    alert("Gagal terhubung ke server HTTP Back-End. Pastikan Flask berjalan di port 5000.");
  }
});

document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const full_name = document.getElementById("reg-name").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;
  const confirm = document.getElementById("reg-confirm").value;

  if (password !== confirm) return alert("Konfirmasi kata sandi tidak cocok!");

  const res = await fetch(`${API_BASE_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name, email, password })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error || "Registrasi gagal");

  alert("Registrasi berhasil! Silakan masuk.");
  document.getElementById("register-card").classList.add("hidden");
  document.getElementById("login-card").classList.remove("hidden");
});

document.getElementById("logout-btn").addEventListener("click", () => {
  currentUser = null;
  document.getElementById("app-view").classList.add("hidden");
  document.getElementById("auth-view").classList.remove("hidden");
});

// ==============================================================================
// NAVIGATION TABS
// ==============================================================================
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const tab = btn.dataset.tab;
    document.getElementById("page-title").textContent = btn.textContent.replace(/^[^a-zA-Z]+/, "");
    document.querySelectorAll(".tab-section").forEach((sec) => sec.classList.add("hidden"));
    document.getElementById(`tab-${tab}`).classList.remove("hidden");

    // Tab Our Team berisi konten statis, jadi tidak perlu memanggil API backend.
    if (tab !== "team") loadAllData();
  });
});

async function loadAllData() {
  await Promise.all([loadDashboard(), loadBooks(), loadMembers(), loadLoans()]);
}

// ==============================================================================
// DASHBOARD (HTTP GET)
// ==============================================================================
async function loadDashboard() {
  const res = await fetch(`${API_BASE_URL}/dashboard`);
  const data = await res.json();

  document.getElementById("stat-books").textContent = data.total_books;
  document.getElementById("stat-titles").textContent = `${data.total_titles} judul terdaftar`;
  document.getElementById("stat-members").textContent = data.total_members;
  document.getElementById("stat-loans").textContent = data.active_loans;

  const tbody = document.getElementById("dashboard-recent-table");
  tbody.innerHTML = data.recent_loans.map((l) => `
    <tr>
      <td>${l.id}</td>
      <td>${l.member_name}</td>
      <td>${l.book_title}</td>
      <td>${l.due_date}</td>
      <td><span class="badge ${l.status === 'Returned' ? 'badge-success' : 'badge-warning'}">${l.status}</span></td>
    </tr>
  `).join("");
}

// ==============================================================================
// BOOKS CRUD & BORROW FORM (HTTP GET, POST, PUT, DELETE)
// ==============================================================================
async function loadBooks(query = "") {
  const res = await fetch(`${API_BASE_URL}/books?q=${encodeURIComponent(query)}`);
  const books = await res.json();

  const tbody = document.getElementById("books-table-body");
  tbody.innerHTML = books.map((b) => `
    <tr>
      <td>${b.id}</td>
      <td><strong>${b.title}</strong></td>
      <td>${b.author}</td>
      <td><span class="badge ${b.stock > 0 ? 'badge-success' : 'badge-danger'}">${b.stock}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" onclick='openEditBook(${JSON.stringify(b)})'>Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteBook('${b.id}')">Hapus</button>
      </td>
    </tr>
  `).join("");

  // Populate dropdown Borrow Book
  const bookSelect = document.getElementById("borrow-book");
  bookSelect.innerHTML = books.map((b) =>
    `<option value="${b.id}" ${b.stock === 0 ? "disabled" : ""}>${b.title} (Stok: ${b.stock})</option>`
  ).join("");
}

document.getElementById("book-search").addEventListener("input", (e) => {
  loadBooks(e.target.value);
});

document.getElementById("btn-open-book-modal").addEventListener("click", () => {
  document.getElementById("book-modal-title").textContent = "Tambah Buku";
  document.getElementById("book-id").value = "";
  document.getElementById("book-form").reset();
  document.getElementById("book-modal").classList.remove("hidden");
});

function openEditBook(book) {
  document.getElementById("book-modal-title").textContent = "Edit Buku";
  document.getElementById("book-id").value = book.id;
  document.getElementById("book-title").value = book.title;
  document.getElementById("book-author").value = book.author;
  document.getElementById("book-stock").value = book.stock;
  document.getElementById("book-modal").classList.remove("hidden");
}

function closeBookModal() {
  document.getElementById("book-modal").classList.add("hidden");
}

document.getElementById("book-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("book-id").value;
  const payload = {
    title: document.getElementById("book-title").value,
    author: document.getElementById("book-author").value,
    stock: parseInt(document.getElementById("book-stock").value, 10)
  };

  if (id) {
    await fetch(`${API_BASE_URL}/books/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } else {
    await fetch(`${API_BASE_URL}/books`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  }
  closeBookModal();
  loadAllData();
});

async function deleteBook(id) {
  if (!confirm("Hapus buku ini?")) return;
  await fetch(`${API_BASE_URL}/books/${id}`, { method: "DELETE" });
  loadAllData();
}

// ==============================================================================
// MEMBERS CRUD (HTTP GET, POST, PUT, DELETE)
// ==============================================================================
async function loadMembers() {
  const res = await fetch(`${API_BASE_URL}/members`);
  const members = await res.json();

  const tbody = document.getElementById("members-table-body");
  tbody.innerHTML = members.map((m) => `
    <tr>
      <td>${m.id}</td>
      <td><strong>${m.name}</strong></td>
      <td>${m.email}</td>
      <td><span class="badge ${m.status === 'Active' ? 'badge-success' : 'badge-danger'}">${m.status}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" onclick='openEditMember(${JSON.stringify(m)})'>Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteMember('${m.id}')">Hapus</button>
      </td>
    </tr>
  `).join("");

  const memberSelect = document.getElementById("borrow-member");
  memberSelect.innerHTML = members.map((m) => `<option value="${m.id}">${m.name} (${m.id})</option>`).join("");
}

document.getElementById("btn-open-member-modal").addEventListener("click", () => {
  document.getElementById("member-modal-title").textContent = "Tambah Anggota";
  document.getElementById("member-id").value = "";
  document.getElementById("member-form").reset();
  document.getElementById("member-modal").classList.remove("hidden");
});

function openEditMember(member) {
  document.getElementById("member-modal-title").textContent = "Edit Anggota";
  document.getElementById("member-id").value = member.id;
  document.getElementById("member-name").value = member.name;
  document.getElementById("member-email").value = member.email;
  document.getElementById("member-status").value = member.status;
  document.getElementById("member-modal").classList.remove("hidden");
}

function closeMemberModal() {
  document.getElementById("member-modal").classList.add("hidden");
}

document.getElementById("member-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("member-id").value;
  const payload = {
    name: document.getElementById("member-name").value,
    email: document.getElementById("member-email").value,
    status: document.getElementById("member-status").value
  };

  if (id) {
    await fetch(`${API_BASE_URL}/members/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } else {
    await fetch(`${API_BASE_URL}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  }
  closeMemberModal();
  loadAllData();
});

async function deleteMember(id) {
  if (!confirm("Hapus anggota ini?")) return;
  await fetch(`${API_BASE_URL}/members/${id}`, { method: "DELETE" });
  loadAllData();
}

// ==============================================================================
// LOANS: BORROW, RETURN & DELETE (MULTI-ENTITY HTTP CALLS)
// ==============================================================================
document.getElementById("borrow-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    member_id: document.getElementById("borrow-member").value,
    book_id: document.getElementById("borrow-book").value,
    due_date: document.getElementById("borrow-due").value
  };

  const res = await fetch(`${API_BASE_URL}/loans/borrow`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error || "Gagal meminjam buku");

  alert("Peminjaman berhasil dicatat!");
  loadAllData();
});

async function loadLoans() {
  const res = await fetch(`${API_BASE_URL}/loans`);
  const loans = await res.json();

  const tbody = document.getElementById("loans-table-body");
  tbody.innerHTML = loans.map((l) => `
    <tr>
      <td>${l.id}</td>
      <td>${l.member_name}</td>
      <td>${l.book_title}</td>
      <td>${l.borrow_date}</td>
      <td>${l.due_date}</td>
      <td><span class="badge ${l.status === 'Returned' ? 'badge-success' : 'badge-warning'}">${l.status}</span></td>
      <td>
        ${l.status === "Borrowed"
          ? `<button class="btn btn-primary btn-sm" onclick="returnBook('${l.id}')">Return</button>`
          : ""}
        <button class="btn btn-danger btn-sm" onclick="deleteLoan('${l.id}')">Hapus</button>
      </td>
    </tr>
  `).join("");
}

async function returnBook(id) {
  await fetch(`${API_BASE_URL}/loans/${id}/return`, { method: "PUT" });
  loadAllData();
}

async function deleteLoan(id) {
  if (!confirm("Hapus riwayat peminjaman ini?")) return;
  await fetch(`${API_BASE_URL}/loans/${id}`, { method: "DELETE" });
  loadAllData();
}
