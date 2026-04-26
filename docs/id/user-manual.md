# Royal Steakhouse - Panduan Pengguna

Panduan untuk staf restoran, manajer, dan pemilik yang mengoperasikan platform Royal Steakhouse sehari-hari.

---

## Daftar Isi

1. [Memulai](#1-memulai)
2. [Mengelola Menu](#2-mengelola-menu)
3. [Memproses Pesanan](#3-memproses-pesanan)
4. [Sistem Tampilan Dapur](#4-sistem-tampilan-dapur)
5. [Reservasi Meja](#5-reservasi-meja)
6. [Pengaturan Kode QR](#6-pengaturan-kode-qr)
7. [Voucher dan Diskon](#7-voucher-dan-diskon)
8. [Melihat Ulasan](#8-melihat-ulasan)
9. [Chatbot AI](#9-chatbot-ai)
10. [Pemrosesan Pembayaran](#10-pemrosesan-pembayaran)
11. [Dashboard Analitik](#11-dashboard-analitik)
12. [Manajemen Pengguna](#12-manajemen-pengguna)
13. [Manajemen Stok](#13-manajemen-stok)
14. [Pemecahan Masalah Umum](#14-pemecahan-masalah-umum)

---

## 1. Memulai

### Login Pertama

1. Buka browser dan navigasi ke URL panel admin (contoh: `https://situsanda.com/admin`).
2. Masukkan kredensial admin yang diberikan saat setup.
3. Anda akan diarahkan ke **Dashboard Admin**.

### Peran Pengguna

| Peran | Tingkat Akses |
|---|---|
| **Admin** | Akses penuh: menu, pesanan, reservasi, analitik, manajemen staf, stok, voucher |
| **Staf Dapur** | Tampilan dapur, update status pesanan, update status item pesanan |
| **Pelanggan** | Jelajahi menu, buat pesanan, buat reservasi, tulis ulasan, lacak pesanan |

### Membuat Akun Staf

1. Buka **Dashboard Admin**.
2. Gunakan fitur pembuatan staf di panel admin.
3. Pilih peran: `kitchen_staff` (staf dapur) atau `admin`.
4. Isi email, nama, dan kata sandi.

---

## 2. Mengelola Menu

### Melihat Menu

Menu publik dapat diakses di situs utama. Semua item yang tersedia diorganisasi berdasarkan **kategori** (contoh: Hidangan Pembuka, Steak, Dessert).

### Membuat Kategori

1. Navigasi ke **Menu Editor** di panel admin.
2. Klik **Tambah Kategori**.
3. Isi:
   - **Nama** (wajib, harus unik)
   - **Deskripsi** (opsional)
   - **Urutan Tampilan** (mengatur posisi urutan)
   - **URL Gambar** (opsional, banner kategori)
4. Simpan.

### Menambah Item Menu

1. Di Menu Editor, pilih kategori.
2. Klik **Tambah Item**.
3. Isi:
   - **Nama** (wajib)
   - **Deskripsi** (opsional, ditampilkan di menu)
   - **Harga** dalam IDR/Rupiah (wajib)
   - **Kategori** (wajib)
   - **URL Gambar** (opsional)
   - **Durasi Memasak (menit)** (default: 15, digunakan untuk pacing dapur)
   - **Tingkat Kepedasan** (skala 0-5, 0 = tidak pedas)
   - **Unggulan** (aktifkan untuk menampilkan di halaman utama)
   - **Tersedia** (nonaktifkan untuk menyembunyikan sementara dari menu)
4. Simpan.

### Mengedit Item Menu

1. Temukan item di Menu Editor.
2. Klik **Edit**.
3. Ubah field yang diinginkan. Hanya field yang diubah yang akan diperbarui.
4. Simpan.

### Menandai Item Tidak Tersedia

Jika item habis, nonaktifkan **Tersedia**. Item akan disembunyikan dari menu pelanggan tetapi tetap ada di database. Aktifkan kembali saat tersedia lagi.

### Menghapus Item

Hapus akan menghilangkan item secara permanen. Gunakan "tidak tersedia" untuk penghapusan sementara.

---

## 3. Memproses Pesanan

### Siklus Hidup Pesanan

Pesanan mengikuti alur status berikut:

```
pending -> confirmed -> preparing -> ready -> served -> paid
                                                     \-> cancelled (kapan saja)
```

Setiap item pesanan juga memiliki statusnya sendiri:

```
pending -> preparing -> ready -> served
```

### Melihat Pesanan

- **Admin/Staf**: Buka halaman Pesanan. Filter berdasarkan lokasi franchise dan status.
- **Pelanggan**: Pesanan terlihat di "Pesanan Saya" setelah login.
- **Tamu**: Lacak pesanan menggunakan nomor pesanan di `/order/{nomor_pesanan}/status`.

### Mengupdate Status Pesanan

1. Buka pesanan dari daftar Pesanan atau Tampilan Dapur.
2. Pilih status baru:
   - **Confirmed** (Dikonfirmasi) - Pesanan diterima oleh dapur
   - **Preparing** (Diproses) - Sedang dimasak
   - **Ready** (Siap) - Makanan siap disajikan
   - **Served** (Disajikan) - Sudah diantar ke meja
   - **Paid** (Dibayar) - Pembayaran selesai
   - **Cancelled** (Dibatalkan) - Pesanan dibatalkan
3. Simpan. Tampilan dapur dan halaman pelacakan pelanggan menerima update real-time melalui WebSocket.

### Mengupdate Status Item Individual

Staf dapur dapat mengupdate item secara individual (berguna untuk pesanan multi-course):

1. Temukan item pesanan.
2. Ubah status: `pending` -> `preparing` -> `ready` -> `served`.
3. Pelanggan menerima notifikasi real-time untuk setiap item.

### Course Pacing

Sistem menghitung **rencana pacing course** berdasarkan `cooking_duration_min` setiap item. Lihat di endpoint pacing pesanan. Ini membantu dapur mengkoordinasikan waktu agar semua item untuk satu meja tiba bersamaan.

---

## 4. Sistem Tampilan Dapur

Sistem Tampilan Dapur (Kitchen Display System/KDS) adalah tampilan real-time khusus untuk staf dapur.

### Menghubungkan

1. Buka halaman Kitchen Display untuk lokasi franchise Anda.
2. Halaman terhubung via WebSocket ke `/ws/kitchen/{franchise_id}`.
3. Konfirmasi "Connected to kitchen display" akan muncul.

### Update Real-Time

Tampilan secara otomatis menunjukkan:
- **Pesanan baru** saat masuk
- **Perubahan status** untuk pesanan dan item individual
- Antrian dapur dan statistik saat ini

### Aksi

- Klik pesanan untuk melihat detail.
- Update status item langsung dari tampilan.
- Gunakan tombol **Refresh** untuk meminta reload antrian penuh.

### Heartbeat

Tampilan dapur mengirim pesan `ping` secara berkala untuk menjaga koneksi tetap hidup. Jika koneksi terputus, akan mencoba menghubungkan kembali secara otomatis.

---

## 5. Reservasi Meja

### Area Reservasi

Sistem mendukung empat area makan, masing-masing dengan kapasitasnya sendiri:

| Area | Kapasitas Per Slot |
|---|---|
| Main Dining (Ruang Utama) | 15 reservasi |
| Lounge | 8 reservasi |
| Terrace (Teras) | 10 reservasi |
| Chef's Counter (Konter Chef) | 4 reservasi |

### Slot Waktu

Reservasi tersedia dalam slot 30 menit dari **10:00 hingga 21:30**.

### Mengecek Ketersediaan

1. Pilih lokasi franchise.
2. Pilih tanggal.
3. Pilih area makan.
4. Sistem menampilkan semua slot waktu dengan sisa kapasitas.

### Membuat Reservasi

Reservasi dapat dibuat oleh pengguna terdaftar atau tamu. Field yang diperlukan:

- Lokasi franchise
- Tanggal (tidak boleh di masa lalu)
- Slot waktu
- Jumlah tamu (1-20)
- Area makan
- Nama depan, nama belakang, email
- Telepon (opsional)
- Permintaan khusus (opsional)

### Mengelola Reservasi (Admin)

- Lihat semua reservasi difilter berdasarkan franchise dan tanggal.
- Update status:
  - **Pending** (Menunggu) - Menunggu konfirmasi
  - **Confirmed** (Dikonfirmasi) - Reservasi dikonfirmasi
  - **Cancelled** (Dibatalkan) - Reservasi dibatalkan
  - **Completed** (Selesai) - Tamu sudah berkunjung dan pergi
  - **No Show** (Tidak Hadir) - Tamu tidak datang
- Pelanggan dapat membatalkan reservasi mereka sendiri.

---

## 6. Pengaturan Kode QR

### Cara Kerja Pemesanan QR

1. Setiap meja memiliki kode QR unik.
2. Pelanggan memindai kode QR dengan ponselnya.
3. Data QR berisi ID franchise dan nomor meja.
4. Browser pelanggan membuka menu yang sudah dipilih untuk franchise dan meja tersebut.
5. Pelanggan menjelajah, menambah ke keranjang, dan membuat pesanan.
6. Pesanan secara otomatis menyertakan penugasan meja.

### Membuat Kode QR

**Satu meja:**

1. Navigasi ke bagian manajemen QR.
2. Pilih meja.
3. Kode QR dihasilkan sebagai gambar PNG.
4. Unduh atau cetak.

**Semua meja untuk satu franchise:**

1. Buka Admin > Kode QR.
2. Pilih franchise.
3. Klik "Generate All" (Buat Semua).
4. Sistem menampilkan gambar kode QR untuk setiap meja, termasuk nomor meja dan jumlah kursi.

### Mencetak Kode QR

Unduh gambar PNG dan cetak pada tent card meja atau label stiker. Setiap kode QR menyimpan:

```json
{
  "type": "royal_steakhouse_table",
  "franchise_id": 1,
  "table_id": 5,
  "table_number": 5,
  "url": "https://royalsteakhouse.id/order?franchise=1&table=5"
}
```

---

## 7. Voucher dan Diskon

### Membuat Voucher

1. Buka Admin > Voucher.
2. Klik **Buat Voucher**.
3. Isi:
   - **Kode** (unik, contoh: `WELCOME20`)
   - **Tipe Diskon**: `percentage` (persentase) atau `fixed` (tetap)
   - **Nilai Diskon**: persentase (contoh: 20 untuk 20%) atau jumlah tetap dalam IDR
   - **Minimum Pesanan** (IDR, default 0)
   - **Maksimum Diskon** (IDR, membatasi diskon persentase)
   - **Maksimum Penggunaan** (default 100)
   - **Berlaku Dari** / **Berlaku Sampai** (rentang tanggal)
4. Simpan.

### Cara Kerja Voucher

1. Pelanggan memasukkan kode voucher saat checkout.
2. Sistem memvalidasi:
   - Kode ada dan aktif
   - Tanggal saat ini dalam rentang valid
   - Jumlah penggunaan belum melebihi batas
   - Total pesanan memenuhi minimum pesanan
3. Diskon dihitung dan diterapkan pada pesanan.

### Menonaktifkan Voucher

Klik **Hapus** pada voucher. Ini menonaktifkan (mengatur `is_active` ke false) bukan menghapus permanen.

---

## 8. Melihat Ulasan

### Ulasan Pelanggan

Pelanggan dapat memberikan ulasan setelah memesan. Setiap ulasan mencakup:
- **Rating** (1-5 bintang)
- **Komentar** (teks opsional)
- **Foto** (URL opsional)
- Terhubung ke **item menu** dan **pesanan** tertentu

Ulasan duplikat (pengguna sama, item sama, pesanan sama) dicegah.

### Ringkasan Ulasan

Setiap item menu memiliki ringkasan ulasan yang menunjukkan:
- Rating rata-rata
- Total jumlah ulasan
- Distribusi rating (berapa banyak 1 bintang, 2 bintang, dst.)

### Moderasi

Ulasan memiliki flag `is_visible`. Hanya ulasan yang terlihat yang muncul di menu publik. Admin dapat mengelola visibilitas melalui panel admin.

### Analitik

Dashboard Analitik menyertakan analitik ulasan dengan data sentimen di seluruh menu.

---

## 9. Chatbot AI

Chatbot AI membantu pelanggan dengan pertanyaan umum.

### Menggunakan Chatbot

1. Klik ikon chatbot di situs web.
2. Ketik pertanyaan atau pilih dari saran aksi cepat.
3. Chatbot merespons dengan jawaban dan saran lanjutan.

### Topik yang Didukung

- Jam operasional
- Informasi lokasi
- Instruksi reservasi
- Rekomendasi menu
- Metode pembayaran
- Informasi parkir
- Kode berpakaian (dress code)
- Opsi alergi

### Saran Cepat

Saran awal yang ditampilkan kepada pelanggan:
- "What are your hours?" (Jam buka?)
- "Where are you located?" (Lokasi dimana?)
- "How do I make a reservation?" (Bagaimana cara reservasi?)
- "What do you recommend?" (Apa yang direkomendasikan?)
- "What payment methods do you accept?" (Metode pembayaran apa saja?)
- "Do you have parking?" (Ada parkir?)
- "What's the dress code?" (Kode berpakaian?)
- "Tell me about allergy options" (Tentang opsi alergi)

---

## 10. Pemrosesan Pembayaran

Royal Steakhouse menggunakan **Midtrans** untuk pemrosesan pembayaran.

### Alur Pembayaran

1. Pelanggan membuat pesanan.
2. Pelanggan mengklik **Bayar** pada pesanan.
3. Sistem menghasilkan **token Midtrans Snap**.
4. Popup pembayaran Midtrans muncul dengan metode pembayaran yang tersedia.
5. Pelanggan menyelesaikan pembayaran.
6. Midtrans mengirim **notifikasi webhook** ke backend.
7. Status pembayaran pesanan diperbarui secara otomatis.

### Status Pembayaran

| Status | Keterangan |
|---|---|
| `unpaid` | Belum ada pembayaran |
| `pending` | Pembayaran sedang diproses |
| `paid` | Pembayaran berhasil |
| `failed` | Pembayaran ditolak, dibatalkan, atau kedaluwarsa |
| `refunded` | Pembayaran dikembalikan |

### Pajak

PPN (11%) secara otomatis dihitung dan disertakan sebagai item baris dalam transaksi Midtrans.

### Tampilan Diskon

Jika voucher diterapkan, diskon muncul sebagai item baris negatif dalam rincian pembayaran.

---

## 11. Dashboard Analitik

Dashboard analitik admin menyediakan:

### Ringkasan Dashboard
- Total pesanan, pendapatan, nilai pesanan rata-rata
- Jumlah pesanan aktif
- Metrik utama difilter berdasarkan franchise

### Tren Pendapatan
- Grafik pendapatan harian untuk N hari terakhir (default 30, maksimal 365)

### Item Terlaris
- Daftar peringkat item menu yang paling banyak dipesan

### Performa Kategori
- Rincian pendapatan berdasarkan kategori menu

### Distribusi Per Jam
- Rata-rata pesanan per jam dalam sehari (membantu penjadwalan staf)

### Analitik Ulasan
- Sentimen keseluruhan, rating rata-rata, volume ulasan

Semua analitik dapat difilter berdasarkan **lokasi franchise**.

---

## 12. Manajemen Pengguna

Admin dapat:
- Melihat semua pengguna terdaftar
- Filter berdasarkan peran (`customer`, `kitchen_staff`, `admin`)
- Melihat detail pengguna: email, nama, telepon, peran, status aktif, tanggal pendaftaran
- Paginasi hasil (50 per halaman, maksimal 100)

---

## 13. Manajemen Stok

### Melihat Stok

1. Buka Admin > Stok.
2. Pilih lokasi franchise.
3. Lihat semua item stok dengan jumlah saat ini.
4. Aktifkan **Stok Rendah Saja** untuk melihat item di bawah ambang batas.

### Menambah Item Stok

Berikan:
- **Nama** (contoh: "Daging Wagyu A5")
- **Jumlah** (numerik, contoh: 50.0)
- **Satuan** (contoh: "kg", "pcs", "liter")
- **Ambang Batas Stok Rendah** (default: 10.0)

### Pengisian Ulang (Restock)

1. Temukan item.
2. Masukkan jumlah yang akan ditambahkan.
3. Sistem menambahkannya ke jumlah saat ini dan mencatat waktu pengisian ulang.

### Peringatan Stok Rendah

Item dimana `jumlah <= ambang_batas_stok_rendah` ditandai sebagai stok rendah. Gunakan filter stok rendah untuk mengidentifikasi item yang perlu dipesan ulang dengan cepat.

---

## 14. Pemecahan Masalah Umum

### Pesan "API unavailable" di frontend

Frontend menangani downtime backend dengan baik. Periksa bahwa server backend berjalan dan dapat diakses di `VITE_API_BASE_URL` yang dikonfigurasi.

### Tampilan Dapur tidak menerima update

1. Periksa indikator status koneksi WebSocket.
2. Pastikan ID franchise yang benar telah dipilih.
3. Coba refresh halaman untuk menghubungkan kembali.
4. Periksa bahwa server backend berjalan.

### Pesanan tidak muncul di dapur

1. Verifikasi pesanan dibuat untuk franchise yang benar.
2. Periksa status pesanan (seharusnya `pending` atau lebih baru).
3. Coba kirim `request_refresh` dari tampilan dapur.

### Kode QR tidak dapat dipindai

1. Pastikan gambar kode QR dicetak dengan jelas.
2. Kamera ponsel pelanggan harus memiliki pembaca QR (sebagian besar ponsel modern memiliki dukungan bawaan).
3. Verifikasi URL yang dikodekan sudah benar.

### Pembayaran tidak diproses

1. Verifikasi kredensial Midtrans dikonfigurasi dengan benar.
2. Periksa bahwa `MIDTRANS_SERVER_KEY` dan `MIDTRANS_CLIENT_KEY` sudah diatur.
3. Untuk pengujian sandbox, gunakan `MIDTRANS_IS_PRODUCTION=False`.
4. Periksa log backend untuk error payment gateway.

### Tidak dapat login

1. Verifikasi email dan kata sandi sudah benar.
2. Periksa apakah akun aktif (akun yang dinonaktifkan menerima error 403).
3. Jika token kedaluwarsa, frontend secara otomatis mengarahkan ke halaman login.

### Slot reservasi menunjukkan tidak ada ketersediaan

Setiap area memiliki kapasitas maksimum per slot 30 menit. Jika slot penuh, pilih slot waktu yang berdekatan atau area yang berbeda.
