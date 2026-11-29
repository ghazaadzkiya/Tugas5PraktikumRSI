# TUGAS 5 - Validasi, Error Handling & Audit Log System
### Sistem Review Kantin "Maem Bolo"
Repositori ini berisi kelanjutan dari proyek Sistem Review Kantin (Tugas 4) dengan penambahan sistem **Audit Log lengkap** (backend Express.js + database SQL Server append-only trigger + frontend React TypeScript). Arsitektur audit mengadopsi pola dari materi Pertemuan 9 Praktikum RSI.

---

### Identitas Mahasiswa
* **Nama** : Ghaza Adzkiya Nashirulhaq Al Basori
* **NIM** : L0225033
* **Kelas** : A
* **Program Studi** : Sains Data
* **Metode Integrasi** : Axios (Hands-On 2)
* **URL Repository** : [https://github.com/ghazaadzkiya/Tugas5PraktikumRSI](https://github.com/ghazaadzkiya/Tugas5PraktikumRSI)

---

## 📋 Daftar Isi
- [Deskripsi Singkat](#-deskripsi-singkat)
- [Fitur yang Diimplementasikan](#-fitur-yang-diimplementasikan)
- [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
- [Struktur Proyek](#-struktur-proyek)
- [Skema Database, Index, dan Trigger Append-Only](#-skema-database-index-dan-trigger-append-only)
- [Daftar Endpoint API Audit Log & Autentikasi](#-daftar-endpoint-api-audit-log--autentikasi)
- [Validasi Query & Error Handling](#-validasi-query--error-handling)
- [Audit Mutasi Atomik dalam Satu Transaksi (Termasuk Bonus)](#-audit-mutasi-atomik-dalam-satu-transaksi-termasuk-bonus)
- [Instalasi dan Konfigurasi Environment](#-instalasi-dan-konfigurasi-environment)
- [Panduan Pengujian Sesuai Skenario Tugas 5](#-panduan-pengujian-sesuai-skenario-tugas-5)
- [Akun Demo](#-akun-demo)

---

## 📖 Deskripsi Singkat
Tugas 5 menambahkan lapisan audit log menyeluruh pada Sistem Review Kantin:
1. **Append-Only di Level Database**: Tabel `dbo.AUDIT_LOGS` dilindungi trigger `TR_AUDIT_LOGS_AppendOnly` yang menolak perintah `UPDATE` dan `DELETE` dengan kode error custom `50010`.
2. **Pencatatan Autentikasi (LOGIN & LOGOUT)**: Mencatat aktor (`user_id`), aksi (`LOGIN`/`LOGOUT`), `target_table: 'USERS'`, `target_id: user.id`, serta `metadata` berisi `role`, `ip_address`, `user_agent`, dan `result: 'SUCCESS'`.
3. **Audit Mutasi Data dalam Satu Transaksi Atomik (Fitur Bonus)**: Penambahan warung (`CREATE_STALL`), perubahan warung (`UPDATE_STALL` dengan snapshot `before`, `after`, dan `changed`), penghapusan warung (`DELETE_STALL`), serta review (`CREATE_REVIEW`, `UPDATE_REVIEW`, `DELETE_REVIEW`) ditulis bersamaan dengan mutasi bisnis dalam satu transaksi SQL (`withTransaction`). Jika mutasi gagal, audit ikut di-rollback; jika audit gagal, mutasi dibatalkan.
4. **Audit Best-Effort untuk Autentikasi**: Kegagalan mencatat audit pada login/logout tidak menggagalkan proses login/logout pengguna.
5. **Endpoint Riwayat Audit (Admin-Only)**:
   - `GET /api/audit-logs`: Pagination di database, filter terpadu (`action`, `targetTable`, `targetId`, `userId`, rentang tanggal `from` dan `to`), strict validation Zod (parameter asing ditolak 400).
   - `GET /api/audit-logs/:id`: Mengambil detail satu baris audit, me-JOIN nama dan email dari tabel `USERS`, dan mengembalikan 404 jika ID tidak ditemukan.
6. **Frontend Riwayat Audit (Admin Dashboard)**:
   - Filter lengkap dengan input `targetId`, `userId`, `action`, `targetTable`, `from`, dan `to`.
   - Navigasi pagination database dinamis (Next, Prev, Nomor Halaman).
   - Tabel riwayat audit dengan warna tone badge aksi, ringkasan metadata, dan status pemuatan data.
   - Modal detail interaktif yang memanggil `GET /api/audit-logs/:id` lalu menampilkan metadata JSON, IP address, dan user agent.
7. **Proteksi Otorisasi (RBAC)**: Role non-admin (Customer, Owner, Publik) otomatis ditolak (401 Unauthorized / 403 Forbidden).

---

## 🚀 Fitur yang Diimplementasikan
Sesuai poin penugasan Tugas 5:
* ✅ **Audit LOGIN & LOGOUT**: Catatan mencakup `role`, `ip_address`, `user_agent`, dan `result: 'SUCCESS'`. `target_id` berisi ID pengguna.
* ✅ **Endpoint `GET /api/audit-logs/:id` (Admin-Only)**: Mengembalikan satu catatan dengan join `USERS` (`userName`, `userEmail`), mengembalikan 404 jika tidak ditemukan.
* ✅ **Filter `targetId` dan `userId` pada `GET /api/audit-logs`**: Divalidasi positif integer dan digabung dengan logika AND bersama filter `action`, `targetTable`, `from`, dan `to`.
* ✅ **Perlindungan Append-Only Database**: Trigger `TR_AUDIT_LOGS_AppendOnly` menolak perintah `UPDATE` dan `DELETE`.
* ✅ **Frontend Audit Log**: Halaman audit interaktif terintegrasi pada Admin Dashboard, filter lengkap, pagination, dan modal detail yang memanggil `GET /api/audit-logs/:id`.
* 🌟 **BONUS (+10 Poin)**: Audit mutasi tabel `STALLS` (`CREATE_STALL`, `UPDATE_STALL`, `DELETE_STALL`) dan tabel `REVIEWS` (`CREATE_REVIEW`, `UPDATE_REVIEW`, `DELETE_REVIEW`) dalam satu transaksi database atomik.

---

## 🛠 Teknologi yang Digunakan
* **Backend**: Node.js, Express.js, TypeScript, MSSQL (`tedious`), Cookie-Parser, JSON Web Token (JWT), bcryptjs, Zod, Swagger UI OpenAPI.
* **Database**: Microsoft SQL Server (`review_kantin`), `INSTEAD OF` Trigger, Clustered & Nonclustered Indexes.
* **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Axios.

---

## 📂 Struktur Proyek
```text
Tugas5PraktikumRSI/
├── backend/
│   ├── src/
│   │   ├── config/             # Konfigurasi environment (env.ts)
│   │   ├── controllers/        # Controller handler (auditLogController, authController, stallController, dll)
│   │   ├── db/                 # Koneksi pool mssql & transaksi database (pool.ts)
│   │   ├── docs/               # Spesifikasi dokumentasi OpenAPI Swagger (openapi.ts)
│   │   ├── dtos/               # Tipe Data Transfer Object audit & bisnis (auditDto.ts)
│   │   ├── errors/             # Penanganan AppError, NotFoundError, dll
│   │   ├── middlewares/        # Auth, CORS, originGuard, errorHandler, validate
│   │   ├── repositories/       # Query basis data parameterized & join USERS (auditLogRepository.ts)
│   │   ├── routes/             # Router Express (/api/audit-logs, /api/auth, dll)
│   │   ├── schemas/            # Skema validasi Zod strict & rentang tanggal (auditSchema.ts)
│   │   ├── services/           # Service audit log terpusat & mutasi atomik withTransaction
│   │   ├── utils/              # clientInfo.ts (ekstraksi IP address & User-Agent)
│   │   └── index.ts            # Entry point Express server
│   ├── .env                    # Konfigurasi environment backend
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/         # Modal detail audit, layout, proteksi rute, dll
│   │   ├── lib/                # Klien Axios (api.ts) & pemformat metadata/tone badge (format.ts)
│   │   ├── pages/              # AdminDashboardPage.tsx (Tab Audit Log, filter bar, tabel, pagination)
│   │   ├── types/              # Interface TypeScript (api.ts: AuditLog, AuditLogQuery, Pagination)
│   │   ├── App.tsx             # Routing & proteksi RBAC
│   │   └── main.tsx            # Entry point React Vite
│   ├── .env                    # Konfigurasi environment frontend
│   └── package.json
│
├── package-lock.json
└── README.md
```

---

## 🗄 Skema Database, Index, dan Trigger Append-Only

### 1. Struktur Tabel `dbo.AUDIT_LOGS`
```sql
CREATE TABLE dbo.AUDIT_LOGS (
    id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_AUDIT_LOGS PRIMARY KEY,
    user_id INT NOT NULL,
    action NVARCHAR(50) NOT NULL,
    target_table NVARCHAR(50) NOT NULL,
    target_id INT NOT NULL,
    metadata NVARCHAR(MAX) NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT DF_AUDIT_LOGS_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_AUDIT_LOGS_USERS FOREIGN KEY (user_id) REFERENCES dbo.USERS(id)
);
```

### 2. Tiga Index Performa
```sql
-- Sorting default riwayat log
CREATE NONCLUSTERED INDEX IX_AUDIT_LOGS_created_at ON dbo.AUDIT_LOGS (created_at DESC, id DESC);

-- Pencarian riwayat aktivitas spesifik pengguna
CREATE NONCLUSTERED INDEX IX_AUDIT_LOGS_user_created ON dbo.AUDIT_LOGS (user_id, created_at DESC);

-- Filter berdasarkan aksi, tabel target, dan rentang tanggal
CREATE NONCLUSTERED INDEX IX_AUDIT_LOGS_action_target_created ON dbo.AUDIT_LOGS (action, target_table, created_at DESC);
```

### 3. Trigger Append-Only
```sql
CREATE OR ALTER TRIGGER TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 50010, 'AUDIT_LOGS bersifat append-only: rekaman log tidak boleh diubah atau dihapus.', 1;
END;
```

---

## 🔌 Daftar Endpoint API Audit Log & Autentikasi

| Method | Endpoint | Akses | Deskripsi |
| :---: | :--- | :---: | :--- |
| `GET` | `/api/audit-logs` | Admin | Menampilkan daftar riwayat audit dengan filter dan pagination |
| `GET` | `/api/audit-logs/:id` | Admin | Menampilkan rincian satu catatan audit (404 jika tidak ditemukan) |
| `POST` | `/api/auth/login` | Publik | Login pengguna, mengatur cookie auth dan mencatat audit `LOGIN` |
| `POST` | `/api/auth/logout` | Authenticated | Logout pengguna, membersihkan cookie dan mencatat audit `LOGOUT` |

---

## 🔍 Validasi Query & Error Handling

### Parameter Query `GET /api/audit-logs`
| Parameter | Tipe | Default | Aturan |
| :--- | :---: | :---: | :--- |
| `page` | integer | `1` | Minimal 1. Nilai 0 atau negatif ditolak `400 Bad Request` |
| `pageSize` | integer | `20` | Antara 1 sampai 100. Di luar itu ditolak `400 Bad Request` |
| `action` | string | - | Maksimal 50 karakter |
| `targetTable`| string | - | Maksimal 50 karakter |
| `targetId` | integer | - | Harus bilangan bulat positif (> 0) |
| `userId` | integer | - | Harus bilangan bulat positif (> 0) |
| `from` | string | - | Format `YYYY-MM-DD`, tanggal kalender valid |
| `to` | string | - | Format `YYYY-MM-DD`, tanggal kalender valid |

### Ketentuan Validasi Khusus:
1. **Strict Zod Validation**: Parameter asing di luar daftar kontrak langsung ditolak dengan status `400 Bad Request`.
2. **Logika Rentang Tanggal**: Jika parameter `from` lebih besar dari `to` (`from > to`), sistem otomatis mengembalikan status `400 Bad Request`.

#### Contoh Format Respons Daftar Audit:
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "id": 21,
        "userId": 1,
        "userName": "Admin Kantin",
        "userEmail": "admin@kantin.test",
        "action": "LOGOUT",
        "targetTable": "USERS",
        "targetId": 1,
        "metadata": {
          "role": "admin",
          "ip_address": "127.0.0.1",
          "user_agent": "Mozilla/5.0",
          "result": "SUCCESS"
        },
        "createdAt": "2026-11-29T10:15:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

---

## ⚡ Audit Mutasi Atomik dalam Satu Transaksi (Termasuk Bonus)
Mutasi data bisnis pada tabel `STALLS` dan `REVIEWS` dibungkus bersama operasi penulisan ke `AUDIT_LOGS` dalam satu transaksi SQL (`withTransaction`):
* `CREATE_STALL`: Mencatat metadata `{ after: { ... } }`
* `UPDATE_STALL`: Mencatat metadata `{ before: { ... }, after: { ... }, changed: [...] }`
* `DELETE_STALL`: Mencatat metadata `{ before: { ... } }`
* `CREATE_REVIEW`: Mencatat metadata `{ after: { ... } }`
* `UPDATE_REVIEW`: Mencatat metadata `{ before: { ... }, after: { ... }, changed: [...] }`
* `DELETE_REVIEW`: Mencatat metadata `{ before: { ... } }`

---

## ⚙️ Instalasi dan Konfigurasi Environment

### 1. Konfigurasi Backend
Pastikan file `backend/.env` telah terkonfigurasi dengan basis data SQL Server Anda:
```env
PORT=3000
DB_SERVER=localhost
DB_PORT=1433
DB_USER=praktikum_user
DB_PASSWORD=Password123!
DB_NAME=review_kantin
DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true
COOKIE_SECRET=kantin-secret-key-32-chars-min!
FRONTEND_ORIGIN=http://localhost:5173
```
Jalankan backend:
```bash
cd backend
npm install
npm run dev
```
Dokumentasi API Swagger dapat diakses di: `http://localhost:3000/api-docs`

### 2. Konfigurasi Frontend
Pastikan file `frontend/.env` terhubung ke backend:
```env
VITE_API_URL=http://localhost:3000
```
Jalankan frontend:
```bash
cd frontend
npm install
npm run dev
```
Akses antarmuka web di: `http://localhost:5173`

---

## 🧪 Panduan Pengujian Sesuai Skenario Tugas 5

1. **Uji Login dan Logout**:
   - Masuk sebagai Admin (`admin@kantin.test` / `admin123`).
   - Masuk ke Admin Dashboard -> tab **Audit Log**.
   - Verifikasi terdapat baris aksi `LOGIN` dengan `targetTable: USERS`, metadata memuat `role`, `ip_address`, `user_agent`, dan `result: SUCCESS`.
   - Logout dari aplikasi, login kembali, dan verifikasi bahwa aksi `LOGOUT` dari sesi sebelumnya berhasil tercatat.
2. **Uji `GET /api/audit-logs/:id`**:
   - Di halaman audit, klik tombol **Detail** pada salah satu baris log.
   - Modal detail muncul dan secara asinkron memanggil `GET /api/audit-logs/:id`.
   - Modal menampilkan data lengkap pengguna (`userName`, `userEmail`, `userId`), IP Address, User Agent, dan metadata JSON terformat.
   - Uji via Swagger dengan ID acak yang tidak ada (`GET /api/audit-logs/99999`), respons mengembalikan status `404 Not Found`.
3. **Uji Filter `targetId` dan `userId`**:
   - Pada form filter: masukkan Target ID misal `1` lalu klik **Terapkan Filter**.
   - Verifikasi tabel menampilkan catatan yang sesuai.
   - Klik **Reset Filter** untuk mengembalikan tampilan default.
4. **Uji Trigger Append-Only pada Database**:
   - Jalankan query berikut di SQL Server Management Studio (SSMS):
     ```sql
     USE review_kantin;
     -- Coba update audit log
     UPDATE dbo.AUDIT_LOGS SET action = 'HACKED' WHERE id = 1;
     -- Hasil: DITOLAK dengan pesan error 50010: "AUDIT_LOGS bersifat append-only..."
     
     -- Coba delete audit log
     DELETE FROM dbo.AUDIT_LOGS WHERE id = 1;
     -- Hasil: DITOLAK dengan pesan error 50010: "AUDIT_LOGS bersifat append-only..."
     ```
5. **Uji Otorisasi Role (RBAC)**:
   - Akses endpoint `/api/audit-logs` tanpa login -> `401 Unauthorized`.
   - Login sebagai Customer (`bagas@student.test`) atau Owner (`tini@kantin.test`) lalu coba akses rute admin -> `403 Forbidden`.

---

## 👥 Akun Demo Uji Coba

| Role | Email | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@kantin.test` | `admin123` | Akses penuh dashboard audit log & moderasi |
| **Owner / Pemilik Warung** | `tini@kantin.test` | `rahasia123` | Pengelolaan warung & menu |
| **Customer / Mahasiswa** | `bagas@student.test` | `rahasia123` | Penjelajahan warung, review & rating |
