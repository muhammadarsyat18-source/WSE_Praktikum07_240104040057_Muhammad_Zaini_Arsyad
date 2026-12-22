# Bukti pengujian Ruang Baca
17 Desember 2026 · 34/34 PASS · HTTPS localhost port 3543. [Log](hasil-uji.txt) · [Respons lengkap](respons.json)
## Pengujian browser
1. [Pembaca melihat dua buku di REST.](screenshots/01-pembaca-rest.png)
2. [GraphQL menemukan satu buku Kotlin.](screenshots/02-pembaca-graphql.png)
3. [Kata kunci tidakada menghasilkan daftar kosong.](screenshots/03-kosong.png)
4. [Basis Data Relasional dari REST terlihat pada GraphQL.](screenshots/04-admin-graphql.png)
5. [Belajar GraphQL muncul di REST dengan status tidak tersedia.](screenshots/05-admin-rest.png)

## Matriks pengujian API

| No. | Permintaan | Skenario | Harapan | Aktual | Hasil | Alasan |
|---|---|---|---|---|---|---|
| 1 | GET /health | Kesehatan server | 200 | 200 | PASS | Server mengirim status ok. |
| 2 | GET /api/buku | REST tanpa token | 401 TOKEN_REQUIRED | 401 TOKEN_REQUIRED | PASS | GET membutuhkan token sesi. |
| 3 | POST /graphql | GraphQL tanpa token | 401 TOKEN_REQUIRED | 401 TOKEN_REQUIRED | PASS | Middleware menolak query tanpa sesi. |
| 4 | POST /auth/login | Login pembaca | 200 | 200 | PASS | Sesi reader berlaku 900 detik. |
| 5 | GET /api/buku | Daftar REST | 200 | 200 | PASS | Pembaca menerima daftar buku. |
| 6 | POST /api/buku | Pembaca menulis REST | 403 FORBIDDEN | 403 FORBIDDEN | PASS | Operasi tambah khusus admin. |
| 7 | POST /graphql | Daftar GraphQL | 200 | 200 | PASS | Judul dan ketersediaan cocok setelah ID disamakan. |
| 8 | POST /graphql | Mutation pembaca | 200 FORBIDDEN | 200 FORBIDDEN | PASS | Resolver menolak penulisan dan data bernilai null. |
| 9 | GET /api/buku | Sesudah penolakan | 200 | 200 | PASS | Isi katalog sama dengan sebelum kedua percobaan tulis. |
| 10 | POST /auth/login | Login admin | 200 | 200 | PASS | Sesi admin berlaku 900 detik. |
| 11 | POST /graphql | Tambah GraphQL | 200 | 200 | PASS | Server memberikan ID untuk buku baru. |
| 12 | GET /api/buku/3 | Detail REST | 200 | 200 | PASS | REST menemukan judul yang ditulis lewat mutation. |
| 13 | DELETE /api/buku/3 | Hapus REST | 204 | 204 | PASS | Penghapusan berhasil dengan body kosong. |
| 14 | POST /graphql | Detail GraphQL | 200 | 200 | PASS | Buku yang sudah dihapus menghasilkan null. |
| 15 | POST /api/buku | Tambah REST | 201 | 201 | PASS | Location menunjuk buku baru. |
| 16 | PUT /api/buku/4 | Ubah REST | 200 | 200 | PASS | Status berubah menjadi tidak tersedia. |
| 17 | POST /graphql | Pencarian GraphQL | 200 | 200 | PASS | Pencarian menemukan perubahan dari PUT. |
| 18 | POST /graphql | Ubah GraphQL | 200 | 200 | PASS | Buku kembali tersedia. |
| 19 | POST /graphql | Hapus GraphQL | 200 | 200 | PASS | Mutation mengembalikan true. |
| 20 | GET /api/buku/4 | Detail setelah hapus | 404 BOOK_NOT_FOUND | 404 BOOK_NOT_FOUND | PASS | REST tidak menemukan buku yang dihapus via GraphQL. |
| 21 | POST /graphql | Variabel keliru | 400 GRAPHQL_ERROR | 400 GRAPHQL_ERROR | PASS | Angka 10 ditolak oleh tipe String. |
| 22 | POST /graphql | Query terlalu panjang | 400 INVALID_GRAPHQL_REQUEST | 400 INVALID_GRAPHQL_REQUEST | PASS | Dokumen melampaui 2.000 karakter. |
| 23 | POST /graphql | Terlalu banyak field | 400 QUERY_TOO_COMPLEX | 400 QUERY_TOO_COMPLEX | PASS | Jumlah field melebihi batas 25. |
| 24 | POST /api/buku | Judul spasi | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS | Judul kosong setelah pemangkasan. |
| 25 | POST /api/buku | Tipe ketersediaan | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS | String ditolak untuk kolom boolean. |
| 26 | POST /api/buku | ID tambahan | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS | ID ditentukan oleh server. |
| 27 | POST /api/buku | JSON rusak | 400 INVALID_JSON | 400 INVALID_JSON | PASS | Objek JSON tidak lengkap. |
| 28 | POST /api/buku | Batas ukuran | 413 PAYLOAD_TOO_LARGE | 413 PAYLOAD_TOO_LARGE | PASS | Body melampaui 10 KB. |
| 29 | GET /api/buku/0 | ID nol | 400 INVALID_ID | 400 INVALID_ID | PASS | ID harus bilangan positif. |
| 30 | GET /api/buku | Daftar akhir | 200 | 200 | PASS | Semua data uji telah dihapus dari katalog. |
| 31 | POST /auth/logout | Logout pembaca | 204 | 204 | PASS | Server mengakhiri sesi. |
| 32 | GET /api/buku | Token lama pembaca | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS | Sesi yang dicabut tidak dapat dipakai lagi. |
| 33 | POST /auth/logout | Logout admin | 204 | 204 | PASS | Server mengakhiri sesi. |
| 34 | GET /api/buku | Token lama admin | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS | Sesi yang dicabut tidak dapat dipakai lagi. |
