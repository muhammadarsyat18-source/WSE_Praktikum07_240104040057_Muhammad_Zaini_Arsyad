# Ruang Baca · Praktikum 07

**Muhammad Zaini Arsyad** · 240104040057 · TI24B  
Web Service Engineering · Muhayat, M.IT

[Unduh laporan](docs/Laporan_Praktikum07_240104040057_Muhammad_Zaini_Arsyad.pdf) · [Hasil pengujian](docs/pengujian.md) · [Refleksi 19–28](docs/refleksi.md)

![Ruang Baca dalam mode admin](docs/screenshots/05-admin-rest.png)

## Menjalankan aplikasi

Gunakan Windows dengan Node.js 24, npm dan OpenSSL. Buka PowerShell di folder yang memuat package.json. Jalankan persiapan berikut sekali setelah mengekstrak arsip.

```powershell
npm.cmd ci
Copy-Item .env.example .env
New-Item -ItemType Directory -Force certs
openssl req -x509 -newkey rsa:2048 -sha256 -days 7 -nodes -keyout certs/localhost.key -out certs/localhost.crt -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

Ganti nilai ADMIN_PASSWORD dan READER_PASSWORD di `.env` dengan dua kata sandi latihan yang berbeda, masing-masing 12–200 karakter. Instalasi lokal yang sudah memiliki `.env` dan sertifikat aktif bisa langsung menjalankan perintah berikut.

```powershell
npm.cmd run docs
npm.cmd start
```

Buka [Ruang Baca](https://localhost:3543/). Gunakan prosedur kepercayaan sertifikat localhost yang disetujui laboratorium. Setelah tujuh hari, buat ulang sertifikat menggunakan perintah OpenSSL di atas dan mulai ulang server. Pilih Pembaca atau Admin lalu masukkan kata sandi yang sesuai.

Pembaca dapat mencari judul, berpindah mode API dan melihat status ketersediaan. Admin bisa menambahkan buku dengan tombol **Simpan buku**. Untuk mengubah atau menghapus, gunakan operasi API di bawah. Pilih **Keluar** untuk mencabut sesi.

### Pengujian HTTPS

Buka terminal PowerShell kedua di direktori yang sama saat server aktif. Gunakan server baru dengan dua buku awal, lalu biarkan pengujian selesai sebelum mengubah katalog.

```powershell
$env:NODE_EXTRA_CA_CERTS = (Resolve-Path .\certs\localhost.crt).Path
npm.cmd run testapi
```

Skrip memeriksa status, kode kegagalan, dan perubahan data. Saat berhasil, buku uji sudah dihapus. Opsi `npm.cmd run testapi -- --simpan` memperbarui `docs/respons.json` setelah seluruh tes lulus. Nilai token login disamarkan. Jalankan opsi ini pada data latihan saja karena daftar buku ikut direkam.

## Susunan layanan

```mermaid
flowchart TD
  A[Browser] -->|HTTPS| B[Express]
  B --> C[Login dan logout]
  C --> D[(Sesi di memori)]
  B --> E[Verifikasi token]
  E --> D
  E --> F[REST]
  E --> G[GraphQL]
  F --> H[books.cjs]
  G --> H
  H --> I[Validasi input]
  H --> J[(Katalog di memori)]
```

REST dan GraphQL memakai layanan buku bersama. REST memilih operasi berdasarkan metode dan URL. GraphQL memilih operasi dari dokumen query atau mutation. ID di REST berbentuk angka, sedangkan GraphQL mengirim ID sebagai string.

## Referensi API

- [OpenAPI REST](docs/openapi.json) tersedia di `GET /openapi.json`. [Skema GraphQL](docs/schema.graphql) tersedia di `GET /graphql-schema`.
- `GET /health` mengembalikan status ok. Gunakan `POST /auth/login` dengan objek JSON berisi username (pembaca atau admin) dan password. Kirim `Authorization: Bearer <token>` untuk operasi terproteksi. `POST /auth/logout` mencabut sesi.
- `GET /api/buku?q=Kotlin` mencari buku. `GET /api/buku/{id}` mengambil detail. Admin dapat memakai `POST /api/buku`, `PUT /api/buku/{id}`, dan `DELETE /api/buku/{id}`.
- Gunakan `Content-Type: application/json` untuk permintaan dengan body. Contoh POST dan PUT adalah `{"judul":"Basis Data Relasional","tersedia":true}`.

### Contoh POST /graphql

```json
{"query":"query Cari($q:String){buku(q:$q){id judul tersedia}}","variables":{"q":"Kotlin"}}
```

Pada data awal, hasilnya berupa `{"data":{"buku":[{"id":"1","judul":"Dasar Pemrograman Kotlin","tersedia":true}]}}`.

```json
{"query":"mutation Tambah($input:BukuInput!){tambahBuku(input:$input){id judul tersedia}}","variables":{"input":{"judul":"Belajar GraphQL","tersedia":false}}}
```

Operasi lain mencakup detailBuku, ubahBuku dan hapusBuku. Periksa errors di respons. Mutation pembaca menghasilkan HTTP 200 dengan kode FORBIDDEN. Input GraphQL yang gagal validasi dapat menghasilkan HTTP 400.

## Batas implementasi

Data dan sesi hilang saat server dimulai ulang. Server membatasi login per IP dalam satu proses. Token acak berlaku 15 menit dan browser menyimpannya di memori halaman. HTTPS lokal menggunakan sertifikat self-signed. JSON dibatasi 10 KB. Dokumen GraphQL dibatasi 2.000 karakter, 25 field dan kedalaman 5 pada pohon sintaks. Untuk operasi produksi, gunakan basis data, pengelolaan identitas dan sesi bersama, sertifikat tepercaya, dan pemantauan akses.
