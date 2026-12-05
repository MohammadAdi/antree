# Antree

Antree adalah platform manajemen antrean untuk bisnis di Indonesia. Pelanggan dapat mengambil nomor lewat QR dan memantau status antrean. Operator dapat memanggil dan menyelesaikan tiket serta menampilkan nomor yang sedang dilayani.

## Status proyek

Antree sedang dalam tahap prototipe frontend. Prototipe menggunakan Next.js, TypeScript, dan Tailwind CSS dengan data simulasi untuk memvalidasi alur pelanggan dan operator.

## Masuk sebagai Admin Cabang

### Preview di HP

Buka **Admin Cabang** dari dasbor atau langsung ke [halaman `/admin` pada preview PR #9](https://antree-git-feature-ant-06-admin-login-ui-adi-s-pro.vercel.app/admin). Ketuk **Masuk sebagai admin demo**. Preview memakai data simulasi dan tidak meminta email atau kata sandi.

### Contoh akun untuk uji lokal

Setelah .NET dan PostgreSQL berjalan, buat akun admin untuk cabang uji sesuai [panduan backend](src/backend/README.md). Contoh nilai untuk database lokal yang khusus berisi data sintetis:

| Kolom login | Nilai contoh |
| --- | --- |
| Username (email) | `admin@example.invalid` |
| Kata sandi | `Antree-Local-Example-Only!` |

Masukkan nilai contoh tersebut saat membuat akun lokal, lalu buka `/admin` dalam mode API. Akun ini tidak dibuat otomatis. Gunakan [panduan frontend](src/frontend/README.md#staff-sign-in) untuk menghubungkan frontend ke backend. Gunakan kredensial unik untuk lingkungan bersama dan produksi.
