from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime

app = Flask(__name__)
CORS(app)  # Mengizinkan komunikasi HTTP dari front-end (berbeda port/origin)

# ==============================================================================
# HARDCODED DATA (LIST OF DICT) - SESUAI KETENTUAN TUGAS 9 (TANPA DATABASE)
# ==============================================================================

users = [
    {
        "id": "U01",
        "full_name": "Petugas Perpustakaan",
        "email": "admin@libraryhub.com",
        "password": "admin123",
        "role": "Petugas"
    }
]

books = [
    {"id": "B01", "title": "Laskar Pelangi", "author": "Andrea Hirata", "stock": 3},
    {"id": "B02", "title": "Bumi Manusia", "author": "Pramoedya A. T.", "stock": 1},
    {"id": "B03", "title": "Atomic Habits", "author": "James Clear", "stock": 0},
    {"id": "B04", "title": "Clean Code", "author": "Robert C. Martin", "stock": 4}
]

members = [
    {"id": "M01", "name": "M. Rayhan Pratama", "email": "rayhan@student.telkomuniversity.ac.id", "status": "Active"},
    {"id": "M02", "name": "M. Fahd Asyhab", "email": "fahd@student.telkomuniversity.ac.id", "status": "Active"},
    {"id": "M03", "name": "Arief Saepul Ramdan", "email": "arief@student.telkomuniversity.ac.id", "status": "Active"}
]

loans = [
    {
        "id": "L01",
        "member_id": "M01",
        "book_id": "B01",
        "borrow_date": "2026-11-20",
        "due_date": "2026-12-01",
        "status": "Borrowed"
    },
    {
        "id": "L02",
        "member_id": "M02",
        "book_id": "B02",
        "borrow_date": "2026-11-15",
        "due_date": "2026-11-25",
        "status": "Returned"
    }
]

def generate_id(prefix, items):
    if not items:
        return f"{prefix}01"
    nums = [int(item["id"].replace(prefix, "")) for item in items if item["id"].startswith(prefix)]
    next_num = max(nums) + 1 if nums else 1
    return f"{prefix}{next_num:02d}"


# ==============================================================================
# AUTH ENDPOINTS (TUGAS 10: REGISTER & LOGIN)
# ==============================================================================

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json()
    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()

    if not full_name or not email or not password:
        return jsonify({"error": "Semua field wajib diisi"}), 400

    if any(u["email"] == email for u in users):
        return jsonify({"error": "Email sudah terdaftar"}), 409

    new_user = {
        "id": generate_id("U", users),
        "full_name": full_name,
        "email": email,
        "password": password,
        "role": "Petugas"
    }
    users.append(new_user)
    return jsonify({"message": "Registrasi berhasil", "user": {"id": new_user["id"], "full_name": full_name, "email": email}}), 201


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()

    user = next((u for u in users if u["email"] == email and u["password"] == password), None)
    if not user:
        return jsonify({"error": "Email atau kata sandi salah"}), 401

    return jsonify({
        "message": "Login berhasil",
        "user": {"id": user["id"], "full_name": user["full_name"], "email": user["email"], "role": user["role"]}
    }), 200


# ==============================================================================
# DASHBOARD SUMMARY ENDPOINT (TUGAS 10)
# ==============================================================================

@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    total_books = sum(b["stock"] for b in books)
    total_titles = len(books)
    total_members = len(members)
    active_loans = sum(1 for l in loans if l["status"] == "Borrowed")

    # Gabungkan detail loan dengan nama member & judul buku
    enriched_loans = []
    for l in loans:
        m = next((x for x in members if x["id"] == l["member_id"]), {"name": "Unknown"})
        b = next((x for x in books if x["id"] == l["book_id"]), {"title": "Unknown"})
        enriched_loans.append({**l, "member_name": m["name"], "book_title": b["title"]})

    return jsonify({
        "total_books": total_books,
        "total_titles": total_titles,
        "total_members": total_members,
        "active_loans": active_loans,
        "recent_loans": enriched_loans[-5:][::-1]
    }), 200


# ==============================================================================
# ENTITY 1: BOOKS CRUD
# ==============================================================================

@app.route("/api/books", methods=["GET"])
def get_books():
    q = request.args.get("q", "").lower()
    if q:
        filtered = [b for b in books if q in b["title"].lower() or q in b["author"].lower()]
        return jsonify(filtered), 200
    return jsonify(books), 200


@app.route("/api/books", methods=["POST"])
def create_book():
    data = request.get_json()
    title = data.get("title", "").strip()
    author = data.get("author", "").strip()
    stock = int(data.get("stock", 0))

    if not title or not author:
        return jsonify({"error": "Judul dan penulis wajib diisi"}), 400

    new_book = {
        "id": generate_id("B", books),
        "title": title,
        "author": author,
        "stock": max(0, stock)
    }
    books.append(new_book)
    return jsonify(new_book), 201


@app.route("/api/books/<book_id>", methods=["PUT"])
def update_book(book_id):
    book = next((b for b in books if b["id"] == book_id), None)
    if not book:
        return jsonify({"error": "Buku tidak ditemukan"}), 404

    data = request.get_json()
    book["title"] = data.get("title", book["title"]).strip()
    book["author"] = data.get("author", book["author"]).strip()
    if "stock" in data:
        book["stock"] = max(0, int(data["stock"]))
    return jsonify(book), 200


@app.route("/api/books/<book_id>", methods=["DELETE"])
def delete_book(book_id):
    global books
    book = next((b for b in books if b["id"] == book_id), None)
    if not book:
        return jsonify({"error": "Buku tidak ditemukan"}), 404
    books = [b for b in books if b["id"] != book_id]
    return jsonify({"message": "Buku berhasil dihapus"}), 200


# ==============================================================================
# ENTITY 2: MEMBERS CRUD
# ==============================================================================

@app.route("/api/members", methods=["GET"])
def get_members():
    return jsonify(members), 200


@app.route("/api/members", methods=["POST"])
def create_member():
    data = request.get_json()
    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    status = data.get("status", "Active")

    if not name or not email:
        return jsonify({"error": "Nama dan email anggota wajib diisi"}), 400

    new_member = {
        "id": generate_id("M", members),
        "name": name,
        "email": email,
        "status": status
    }
    members.append(new_member)
    return jsonify(new_member), 201


@app.route("/api/members/<member_id>", methods=["PUT"])
def update_member(member_id):
    member = next((m for m in members if m["id"] == member_id), None)
    if not member:
        return jsonify({"error": "Anggota tidak ditemukan"}), 404

    data = request.get_json()
    member["name"] = data.get("name", member["name"]).strip()
    member["email"] = data.get("email", member["email"]).strip()
    member["status"] = data.get("status", member["status"])
    return jsonify(member), 200


@app.route("/api/members/<member_id>", methods=["DELETE"])
def delete_member(member_id):
    global members
    member = next((m for m in members if m["id"] == member_id), None)
    if not member:
        return jsonify({"error": "Anggota tidak ditemukan"}), 404
    members = [m for m in members if m["id"] != member_id]
    return jsonify({"message": "Anggota berhasil dihapus"}), 200


# ==============================================================================
# ENTITY 3: LOANS CRUD + MULTI-ENTITY TRANSACTIONS (BORROW & RETURN)
# ==============================================================================

@app.route("/api/loans", methods=["GET"])
def get_loans():
    result = []
    for l in loans:
        m = next((x for x in members if x["id"] == l["member_id"]), {"name": "Unknown"})
        b = next((x for x in books if x["id"] == l["book_id"]), {"title": "Unknown"})
        result.append({
            **l,
            "member_name": m["name"],
            "book_title": b["title"]
        })
    return jsonify(result), 200


@app.route("/api/loans/borrow", methods=["POST"])
def borrow_book():
    """Fitur Multi-Entitas (Member + Book + Loan): Pinjam buku & kurangi stok."""
    data = request.get_json()
    member_id = data.get("member_id")
    book_id = data.get("book_id")
    due_date = data.get("due_date")

    member = next((m for m in members if m["id"] == member_id), None)
    if not member:
        return jsonify({"error": "Anggota tidak valid"}), 404

    book = next((b for b in books if b["id"] == book_id), None)
    if not book:
        return jsonify({"error": "Buku tidak valid"}), 404

    if book["stock"] <= 0:
        return jsonify({"error": f"Stok buku '{book['title']}' habis!"}), 400

    # Kurangi stok buku
    book["stock"] -= 1

    new_loan = {
        "id": generate_id("L", loans),
        "member_id": member_id,
        "book_id": book_id,
        "borrow_date": datetime.now().strftime("%Y-%m-%d"),
        "due_date": due_date or "2026-12-15",
        "status": "Borrowed"
    }
    loans.append(new_loan)
    return jsonify({"message": "Peminjaman berhasil dicatat", "loan": new_loan}), 201


@app.route("/api/loans/<loan_id>/return", methods=["PUT"])
def return_book(loan_id):
    """Fitur Multi-Entitas (Loan + Book): Kembalikan buku & tambah stok."""
    loan = next((l for l in loans if l["id"] == loan_id), None)
    if not loan:
        return jsonify({"error": "Data peminjaman tidak ditemukan"}), 404

    if loan["status"] == "Returned":
        return jsonify({"error": "Buku sudah dikembalikan sebelumnya"}), 400

    loan["status"] = "Returned"
    book = next((b for b in books if b["id"] == loan["book_id"]), None)
    if book:
        book["stock"] += 1

    return jsonify({"message": "Buku berhasil dikembalikan", "loan": loan}), 200


@app.route("/api/loans/<loan_id>", methods=["DELETE"])
def delete_loan(loan_id):
    global loans
    loan = next((l for l in loans if l["id"] == loan_id), None)
    if not loan:
        return jsonify({"error": "Data peminjaman tidak ditemukan"}), 404

    # Jika masih dipinjam dan dihapus karena salah input, kembalikan stok
    if loan["status"] == "Borrowed":
        book = next((b for b in books if b["id"] == loan["book_id"]), None)
        if book:
            book["stock"] += 1

    loans = [l for l in loans if l["id"] != loan_id]
    return jsonify({"message": "Record peminjaman dihapus"}), 200


import os

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
