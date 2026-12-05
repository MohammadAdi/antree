# Antree

Antree adalah platform manajemen antrean untuk bisnis di Indonesia. Pelanggan dapat mengambil nomor lewat QR dan memantau status antrean. Operator dapat memanggil dan menyelesaikan tiket serta menampilkan nomor yang sedang dilayani.

## Status proyek

Preview Vercel memakai data simulasi untuk meninjau alur pelanggan, operator, dan Admin Cabang. Integrasi Next.js, .NET, PostgreSQL, dan SignalR tersedia untuk pengujian lokal.

## Masuk sebagai Admin Cabang

### Preview di HP

Buka **Admin Cabang** dari dasbor atau tambah `/admin` pada URL preview Vercel di PR sprint. Ketuk **Masuk sebagai admin demo**, lalu buka tab **Layanan**, **Loket**, **Operator**, atau **QR**. Buka tautan pendaftaran di profil browser yang sama untuk mencoba layanan yang sudah dibuat. Pelanggan memilih layanan jika ada beberapa pilihan, lalu melihat loket tujuan saat dipanggil.

Dalam mode API lokal, buat layanan **Customer Service** dengan awalan **A** dan **Teller** dengan awalan **B**. Buat **Loket Teller**, beri operator akses, lalu bagikan tautan aktivasi satu kali. Setelah aktivasi, operator masuk di `/operator`. Pelanggan memilih Teller dari halaman QR untuk mendapat **B-001** dan melihat **Loket Teller** setelah dipanggil.

### Contoh akun untuk uji lokal

Setelah .NET dan PostgreSQL berjalan, buat akun admin untuk cabang uji sesuai [panduan backend](src/backend/README.md). Contoh nilai untuk database lokal yang khusus berisi data sintetis:

| Kolom login | Nilai contoh |
| --- | --- |
| Username (email) | `admin@example.invalid` |
| Kata sandi | `Antree-Local-Example-Only!` |

Masukkan nilai contoh tersebut saat membuat akun lokal, lalu buka `/admin` dalam mode API. Akun ini tidak dibuat otomatis. Gunakan [panduan frontend](src/frontend/README.md#staff-sign-in) untuk menghubungkan frontend ke backend. Gunakan kredensial unik untuk lingkungan bersama dan produksi.
