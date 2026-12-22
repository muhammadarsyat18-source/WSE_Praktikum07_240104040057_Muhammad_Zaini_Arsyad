# Refleksi Praktikum 07 · Ruang Baca

## 19. Mengapa kedua API perlu memakai books.cjs yang sama?

Satu buku harus memiliki ID dan status ketersediaan yang sama dari kedua jalur. Jika tiap jalur menyimpan array sendiri, buku yang baru ditulis pada satu jalur dapat hilang dari hasil pencarian jalur lain. Fungsi bersama juga membuat kedua jalur mengikuti batas panjang judul dan aturan tipe yang sama.

Pada uji 11, admin menambahkan Praktik API Kampus menggunakan mutation. Pembaca langsung memperoleh buku yang sama melalui GET /api/buku/3 pada uji 12. Setelah DELETE, detailBuku menghasilkan null.

## 20. Apa yang berubah pada URL, body, dan respons pencarian?

Untuk mencari Kotlin melalui REST, browser mengirim `GET /api/buku?q=Kotlin` tanpa body. Server mengembalikan penanda success dan daftar buku pada data.

Pada GraphQL, browser mengirim `POST /graphql`. Body JSON memisahkan teks query dari variables yang memuat q. Klien memilih id, judul, dan tersedia. Hasilnya dibaca dari data.buku dan ID diterima sebagai string. Karena itu, skrip uji mengubah ID REST ke string sebelum membandingkan kedua daftar.

## 21. Apakah GraphQL otomatis lebih cepat atau lebih aman?

Jika daftar hanya membutuhkan judul, GraphQL dapat mengecilkan respons dengan meminta satu field. Pada katalog dua buku, biaya mengurai dan memvalidasi dokumen bisa melebihi penghematan ukuran respons. Perbandingan kecepatan memerlukan pengukuran waktu dan ukuran data pada beban setara.

Keamanan tetap bergantung pada izin, validasi dan batas penggunaan sumber daya. Pada uji 23, server menolak permintaan yang berisi 26 field. Uji 08 memeriksa hal berbeda, yakni hak menulis milik pemanggil.

## 22. Mengapa menyembunyikan form admin belum cukup?

Form hanya mengatur tampilan browser. Pengguna yang sudah memiliki token pembaca tetap dapat menghubungi endpoint secara langsung. Server memperoleh peran dari sesi terverifikasi. Middleware adminOnly menjaga operasi tulis REST dan onlyAdmin memeriksa setiap mutation.

Skrip mengirim permintaan tambah melalui kedua jalur sebagai pembaca. Keduanya ditolak. Pembacaan ulang pada uji 09 menunjukkan dua buku awal tetap utuh.

## 23. Mengapa API key dalam JavaScript browser mudah diketahui?

Berkas JavaScript dikirim ke perangkat pengguna. Pengguna dapat memeriksa kode atau header melalui alat pengembang browser. Kunci bersama yang ditanam di dalamnya bisa disalin dan dipakai ulang. Ruang Baca memakai login per akun. Server menerbitkan token untuk satu sesi yang dapat dicabut.

## 24. Apa beda HTTP 401 dan kode FORBIDDEN saat eksekusi GraphQL?

Pada uji 03, token tidak dikirim sehingga middleware menghentikan permintaan dengan HTTP 401 dan TOKEN_REQUIRED. Pada uji 08, server mengenali identitas pembaca, lalu menolak hak tambah di resolver.

Dalam kasus kedua, server mengembalikan HTTP 200, data null dan `errors[0].extensions.code` bernilai FORBIDDEN. Jika antarmuka hanya memeriksa status HTTP, ia bisa menampilkan pemberitahuan berhasil padahal buku gagal dibuat.

## 25. Mengapa judul ditampilkan dengan textContent?

Nama buku dapat berisi tanda kurung sudut. Contohnya, judul `<b>Web</b>` tetap tampak lengkap jika ditulis melalui textContent. Browser memperlakukannya sebagai teks biasa sehingga masukan pengguna tidak membentuk elemen HTML baru di dalam daftar.

## 26. Apa akibat menyimpan buku dan sesi di memori saat restart?

Server baru membentuk array berisi dua buku awal dan Map sesi kosong. Buku yang ditambahkan selama demonstrasi hilang, penomoran berikutnya kembali ke 3, dan token lama kehilangan sesi acuannya. Pengguna harus login ulang.

Menyegarkan halaman memiliki dampak berbeda. Browser kehilangan token dari memori halaman, tetapi data buku di server tetap ada. Tombol Keluar secara eksplisit meminta pencabutan sesi.

## 27. Apa keuntungan memakai satu origin?

Skema HTTPS, nama host localhost dan port 3543 sama untuk halaman dan API. Frontend cukup memakai path relatif, sehingga alamat server mudah dikelola dan komunikasi halaman dengan API ini tidak memerlukan konfigurasi CORS lintas origin. Server tetap memeriksa token dan izin karena permintaan juga bisa dikirim dari klien lain.

## 28. Bagaimana mempersiapkan backend untuk produksi?

Langkah pertama adalah mengganti array dengan tabel buku yang memiliki kunci utama, batas panjang judul dan kolom boolean. Operasi tulis menggunakan transaksi. Repository mengembalikan hasil secara asinkron, sehingga route dan resolver perlu menunggu hasilnya serta menangani kegagalan.

Untuk autentikasi, gunakan pengelola identitas atau hash kata sandi dengan salt per pengguna. Simpan sesi pada layanan bersama dengan batas waktu dan pencabutan. Tambahkan pembatasan akses per objek, sertifikat tepercaya, audit tanpa rahasia, serta pengujian untuk restart dan penulisan bersamaan.
