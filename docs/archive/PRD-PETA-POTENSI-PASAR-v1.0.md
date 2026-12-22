# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Fitur: Peta Potensi Pasar LokaGIS

**Versi:** 1.0, Draft untuk brainstorming  
**Status:** Belum disetujui untuk implementasi  
**Halaman target:** `/dashboard/peta`  
**Pengguna utama:** Pelaku UMKM kuliner di Kota Makassar

---

### 1. Latar Belakang

LokaGIS dikembangkan sebagai WebGIS untuk memvisualisasikan indikator potensi pasar UMKM kuliner pada 15 kecamatan di Kota Makassar.

Informasi kewilayahan yang sebelumnya tersebar di berbagai sumber diintegrasikan agar pengguna dapat memahami kondisi wilayah melalui peta interaktif, tanpa harus memiliki kemampuan teknis pengolahan GIS.

Potensi pasar dalam LokaGIS merupakan **hasil perbandingan relatif antarkecamatan**, bukan ukuran keuntungan bisnis, ramalan penjualan, atau penilaian kelayakan suatu alamat usaha secara langsung.

### 2. Tujuan Fitur

Fitur Peta Potensi Pasar harus memungkinkan pengguna:

1. Melihat persebaran kelas potensi pasar di 15 kecamatan Kota Makassar.
2. Memilih satu kecamatan dan membaca informasi kewilayahannya.
3. Berpindah antara peta potensi gabungan dan empat peta indikator.
4. Memahami faktor yang berkontribusi terhadap skor potensi pasar.
5. Mengetahui sumber, periode, satuan, dan keterbatasan data yang ditampilkan.

**Hasil yang diharapkan:** Pengguna dapat menjelaskan kondisi suatu kecamatan berdasarkan data, bukan hanya menyimpulkan dari warna peta.

### 3. Ruang Lingkup Fitur (In Scope)

#### F01. Peta Interaktif

- Menampilkan batas administratif 15 kecamatan Kota Makassar.
- Menggunakan peta dasar dengan atribusi sumber yang sesuai.
- Mendukung zoom, pan, hover, dan klik wilayah.
- Menandai kecamatan yang sedang dipilih.
- Menampilkan legenda warna yang sesuai dengan lapisan aktif.
- Menyediakan kontrol untuk mengembalikan tampilan peta ke seluruh Makassar.

#### F02. Pemilihan Lapisan Peta

Tersedia lima pilihan lapisan utama:

| Lapisan | Informasi yang ditampilkan |
|---|---|
| Potensi Pasar | Skor gabungan dan kelas potensi relatif |
| Kepadatan Penduduk | Jiwa/km² |
| Kepadatan POI | Titik/km² |
| Kepadatan Usaha Kuliner | Usaha/km² |
| Aksesibilitas Wilayah | Km jalan/km² |

Ketentuan:
- Hanya satu lapisan tematik aktif pada satu waktu.
- Lapisan default adalah **Potensi Pasar**, jika hasil perhitungan sudah tervalidasi.
- Jika hasil gabungan belum tersedia, tampilkan informasi status data dan izinkan eksplorasi indikator yang sudah siap.
- Perubahan lapisan harus memperbarui warna, legenda, satuan, dan informasi yang ditonjolkan.
- Warna pada peta indikator tidak boleh diartikan sebagai kelas potensi gabungan.

#### F03. Pemilihan Kecamatan

Pengguna dapat memilih kecamatan dengan:

1. Klik wilayah langsung pada peta.
2. Memilih nama kecamatan melalui dropdown atau pencarian sederhana.

Kedua metode harus menghasilkan keadaan yang sama: kecamatan tersorot dan panel detail menampilkan informasi kecamatan tersebut.

Tidak diperlukan pencarian alamat, nama jalan, koordinat usaha, atau lokasi bangunan.

#### F04. Panel Detail Kecamatan

Panel menampilkan:

- Nama kecamatan.
- Kelas potensi pasar: Tinggi, Sedang, atau Rendah.
- Skor potensi relatif pada skala 0–100.
- Empat nilai indikator asli beserta satuannya.
- Penjelasan sederhana mengenai kontribusi masing-masing indikator.
- Keterangan sumber dan tahun data.
- Catatan keterbatasan interpretasi.

Skor, kelas, dan kontribusi hanya ditampilkan jika perhitungannya sudah tervalidasi.

Jika data belum tersedia, tampilkan "Data belum tersedia", bukan angka nol atau nilai pengganti.

Panel tidak menampilkan chatbot, grafik kompleks, atau analisis bisnis yang belum dibangun.

#### F05. Legenda dan Keterangan Data

- Legenda potensi gabungan menggunakan tiga kelas: Tinggi, Sedang, Rendah.
- Legenda indikator menggunakan skala warna berurutan beserta rentang nilai dan satuan.
- Pengguna dapat membedakan peta potensi gabungan dari peta yang hanya menunjukkan besarnya suatu indikator.
- Sumber data dan periode disediakan dalam keterangan ringkas yang mudah ditemukan.
- Tersedia penjelasan singkat bahwa hasil bersifat relatif antarkecamatan.

### 4. Topologi dan Tata Letak

#### Desktop

Halaman menggunakan pendekatan **map-first**.

Susunan utama:

1. Header halaman yang ringkas.
2. Kontrol pemilihan lapisan dan kecamatan.
3. Peta interaktif sebagai komponen dominan.
4. Panel detail kecamatan di sebelah kanan.
5. Legenda serta keterangan sumber yang tidak menghalangi peta.

Proporsi awal yang disarankan adalah sekitar **70% peta dan 30% panel detail**, tetapi harus disesuaikan dengan ukuran layar.

Saat belum ada kecamatan terpilih, panel memberikan petunjuk singkat: "Pilih kecamatan pada peta untuk melihat informasi wilayah."

#### Mobile

- Peta memenuhi lebar layar.
- Kontrol lapisan dapat dibuka melalui menu ringkas.
- Panel detail menggunakan bottom sheet atau panel yang dapat ditutup.
- Informasi yang panjang dapat digulir di dalam panel.
- Pengguna tetap dapat melihat peta tanpa panel menutupi keseluruhan layar.

### 5. Aturan Pengolahan dan Interpretasi Data

Empat indikator mengikuti metode penelitian:

1. Kepadatan penduduk, kepadatan POI, dan aksesibilitas merupakan indikator manfaat.
2. Kepadatan usaha kuliner sejenis merupakan indikator biaya atau representasi persaingan.
3. Nilai indikator dinormalisasi menggunakan min-max pada skala 0–100.
4. Skor gabungan dihitung melalui weighted linear combination dengan bobot yang sesuai hasil AHP.
5. Kelas potensi ditentukan dari skor gabungan sesuai aturan klasifikasi penelitian.

**Syarat penting:** Jangan menampilkan skor gabungan sebagai hasil penelitian jika bobot AHP, normalisasi, arah indikator, atau data dasarnya belum tervalidasi.

Data pengembangan atau fallback lokal boleh dipakai untuk menguji antarmuka, tetapi harus diberi status simulasi dan tidak boleh ditampilkan sebagai hasil resmi.

### 6. Aturan Pencegahan Bias dan Kesalahan Interpretasi

- Kepadatan penduduk tinggi tidak otomatis membuktikan daya beli tinggi.
- Banyak POI tidak otomatis membuktikan volume pengunjung tinggi.
- Kepadatan usaha kuliner rendah tidak otomatis berarti persaingan rendah secara nyata.
- Kepadatan jaringan jalan tidak otomatis menggambarkan waktu tempuh atau kemudahan parkir.
- Kecamatan berkelas potensi tinggi tidak otomatis menjadi lokasi usaha yang paling menguntungkan.
- Jangan menggunakan kata "terbaik", "pasti ramai", "pasti menguntungkan", atau klaim sejenis tanpa data yang mendukung.

Gunakan istilah seperti "indikasi", "berdasarkan indikator yang tersedia", dan "relatif terhadap kecamatan lain".

### 7. Batasan Fitur (Out of Scope)

Hal-hal berikut **tidak boleh dimasukkan ke pekerjaan Peta Potensi Pasar versi ini**:

1. Perbandingan dua atau lebih kecamatan dalam satu panel.
2. Chatbot AI dan pertanyaan otomatis.
3. Pembuatan, penyimpanan, dan ekspor laporan analisis.
4. Sistem rekomendasi lokasi usaha pada alamat atau titik koordinat tertentu.
5. Prediksi omzet, keuntungan, jumlah pelanggan, atau peluang keberhasilan usaha.
6. Grafik tren tahunan yang memerlukan data historis.
7. Filter jenis usaha kuliner seperti bakso, kopi, atau restoran jika klasifikasi datanya belum tersedia.
8. Pemetaan titik seluruh usaha individual dan seluruh POI sebagai fitur tersendiri.
9. Pengaturan bobot AHP secara bebas oleh pengguna.
10. Pengelolaan data oleh admin, paket Pro, pembayaran, atau fitur langganan.
11. Perombakan Dashboard dan sistem navigasi global di luar kebutuhan integrasi halaman peta.

Fitur-fitur tersebut dapat dibahas secara terpisah setelah Peta Potensi Pasar selesai.

### 8. Kebutuhan Data

Setiap kecamatan membutuhkan:

- Identitas dan nama kecamatan.
- Geometri batas wilayah.
- Jumlah penduduk dan luas wilayah.
- Nilai kepadatan penduduk.
- Jumlah dan kepadatan POI.
- Jumlah dan kepadatan usaha kuliner terdata.
- Panjang serta kepadatan jaringan jalan.
- Nilai indikator hasil normalisasi.
- Bobot masing-masing indikator yang telah divalidasi.
- Skor gabungan dan kelas potensi.
- Metadata sumber, tahun, dan status validasi.

Data mentah dan hasil pengolahan harus dapat dibedakan.

**Tidak boleh mengisi nilai kosong dengan angka asumsi tanpa penandaan.**

### 9. Kriteria Penerimaan (Acceptance Criteria)

Fitur dinyatakan siap apabila:

1. Seluruh 15 kecamatan dapat ditampilkan dan batas wilayahnya sesuai dataset geografis.
2. Pengguna dapat memilih kecamatan melalui peta dan dropdown.
3. Kecamatan terpilih tersorot secara konsisten.
4. Panel menampilkan nilai indikator dengan satuan yang benar.
5. Kelima pilihan lapisan tersedia sesuai kesiapan data yang tervalidasi.
6. Legenda berubah sesuai lapisan dan tidak menyesatkan pengguna.
7. Skor dan kelas yang tampil sesuai metode serta dataset penelitian yang disetujui.
8. Data kosong dan kegagalan pemuatan mempunyai tampilan yang jelas.
9. Peta tetap berfungsi ketika sidebar dibuka atau dilipat.
10. Tampilan desktop dan mobile dapat digunakan tanpa konten terpotong.
11. Sumber dan tahun data dapat ditemukan oleh pengguna.
12. Fitur lain tidak rusak akibat perubahan halaman peta.

### 10. Definisi Selesai (Definition of Done)

Pekerjaan fitur Peta Potensi Pasar dianggap selesai ketika:

- UI peta dan panel detail sesuai PRD.
- Interaksi dasar berfungsi dengan baik.
- Data yang ditampilkan sesuai sumber dan metode penelitian.
- Tidak ada nilai buatan yang disamarkan sebagai hasil penelitian.
- Pengujian fungsional dan responsivitas berhasil.
- Kode sudah ditinjau dan hasil visual disetujui.

Tidak perlu menunggu fitur AI, laporan, membership, atau perbandingan kecamatan selesai untuk menutup pekerjaan fitur ini.

---

**Batas pekerjaan:** Satu halaman, satu tujuan utama, yaitu visualisasi serta pemahaman potensi pasar relatif antarkecamatan.