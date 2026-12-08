# LibraryHub — Tugas 11 Komputasi Awan dan Terdistribusi
**Kelompok:** TRIO MACAN (IF-48-07)

Aplikasi web manajemen perpustakaan berbasis arsitektur **Client-Server (Front-End Statis & Back-End REST API)** yang berkomunikasi menggunakan protokol **HTTP (`fetch` JSON)**.

## Struktur Folder
```text
LibraryHub/
├── backend/
│   ├── app.py              # REST API Python Flask (Hardcoded List of Dict tanpa DB)
│   └── requirements.txt    # Dependensi Python
├── frontend/
│   ├── index.html          # UI High-Fidelity (Login, Register, Dashboard, Books, Members, Loans)
│   ├── style.css           # Styling (Deep Teal #0F766E & Dark Slate #0F172A)
│   └── app.js              # HTTP Client (GET, POST, PUT, DELETE ke Back-End)
└── README.md
```

## Cara Menjalankan Lokal
1. **Jalankan Back-End (Port 5000):**
   ```bash
   cd backend
   pip install -r requirements.txt
   python app.py
   ```
2. **Jalankan Front-End (Port 8080 atau Live Server):**
   ```bash
   cd frontend
   python -m http.server 8080
   ```
   Buka browser di `http://localhost:8080`.
   *Akun default:* `admin@libraryhub.com` / `admin123`

## Deployment ke GitHub & AWS EC2
1. Upload seluruh folder `LibraryHub` ke repository GitHub kelompok.
2. Pada VM Back-End (AWS EC2), jalankan `python3 app.py` dan buka inbound port `5000` (TCP) di Security Group.
3. Pada VM Front-End (Nginx / EC2), salin isi folder `frontend/` ke `/var/www/html` dan ubah `API_BASE_URL` di `app.js` menjadi IP Publik VM Back-End (`http://<IP-BACKEND>:5000/api`).
