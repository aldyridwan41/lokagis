PRD Peta Potensi Pasar LokaGIS | Draft v1.1

PRODUCT REQUIREMENTS DOCUMENT (PRD)

Fitur: Peta Potensi Pasar LokaGIS

Versi: 1.1, Draft brainstorming terintegrasi
Status: Belum disetujui untuk implementasi
Halaman target: /dashboard/peta
Pengguna utama: Pelaku UMKM kuliner di Kota Makassar
Perubahan utama: Fokus wilayah otomatis, eksplorasi tanpa lokasi, penanda personal, daftar wilayah, alternatif kontekstual.

1. Latar Belakang

LokaGIS dikembangkan sebagai WebGIS untuk memvisualisasikan indikator potensi pasar UMKM kuliner pada 15 kecamatan di Kota Makassar.

Informasi kewilayahan yang sebelumnya tersebar di berbagai sumber diintegrasikan agar pengguna dapat memahami kondisi wilayah melalui peta interaktif, tanpa harus memiliki kemampuan teknis pengolahan GIS.

Potensi pasar dalam LokaGIS merupakan hasil perbandingan relatif antarkecamatan, bukan ukuran keuntungan bisnis, ramalan penjualan, atau penilaian kelayakan suatu alamat usaha secara langsung.

2. Tujuan Fitur

Fitur Peta Potensi Pasar harus memungkinkan pengguna:

1. Melihat persebaran kelas potensi pasar di 15 kecamatan Kota Makassar.
2. Memilih satu kecamatan dan membaca informasi kewilayahannya.
3. Berpindah antara peta potensi gabungan dan empat peta indikator.
4. Memahami faktor yang berkontribusi terhadap skor potensi pasar.
5. Mengetahui sumber, periode, satuan, dan keterbatasan data yang ditampilkan.

Hasil yang diharapkan: Pengguna dapat menjelaskan kondisi suatu kecamatan berdasarkan data, bukan hanya menyimpulkan dari warna peta.

3. Ruang Lingkup Fitur (In Scope)

F01. Peta Interaktif

- Menampilkan batas administratif 15 kecamatan Kota Makassar.
- Menggunakan peta dasar dengan atribusi sumber yang sesuai.
- Mendukung zoom, pan, hover, dan klik wilayah.
- Menandai kecamatan yang sedang dipilih.
- Menampilkan legenda warna yang sesuai dengan lapisan aktif.
- Menyediakan kontrol untuk mengembalikan tampilan peta ke seluruh Makassar.

F02. Pemilihan Lapisan Peta

Tersedia lima pilihan lapisan utama:

Lapisan

Informasi yang ditampilkan

Potensi Pasar

Skor gabungan dan kelas potensi relatif

Kepadatan Penduduk

Jiwa/km²

Kepadatan POI

Titik/km²

Kepadatan Usaha Kuliner

Usaha/km²

Aksesibilitas Wilayah

Km jalan/km²

Ketentuan:

- Hanya satu lapisan tematik aktif pada satu waktu.
- Lapisan default adalah Potensi Pasar, jika hasil perhitungan sudah tervalidasi.
- Jika hasil gabungan belum tersedia, tampilkan informasi status data dan izinkan eksplorasi indikator yang sudah siap.
- Perubahan lapisan harus memperbarui warna, legenda, satuan, dan informasi yang ditonjolkan.
- Warna pada peta indikator tidak boleh diartikan sebagai kelas potensi gabungan.

F03. Pemilihan Kecamatan

Pengguna dapat memilih kecamatan dengan:

1. Klik wilayah langsung pada peta.
2. Memilih nama kecamatan melalui dropdown atau pencarian sederhana.

Pemilihan melalui peta, dropdown, atau daftar kecamatan harus menghasilkan keadaan yang sama: satu kecamatan tersorot, panel detail memperlihatkan informasi wilayah itu, dan alternatif wilayah diperbarui.

Peta tidak memerlukan pencarian alamat, koordinat usaha, atau lokasi bangunan. Alamat rumah berupa teks boleh tersimpan pada profil sebagai informasi opsional, tetapi fokus wilayah dibaca hanya dari pilihan kecamatan.

F04. Panel Detail Kecamatan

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

F05. Legenda dan Keterangan Data

- Legenda potensi gabungan menggunakan tiga kelas: Tinggi, Sedang, Rendah.
- Legenda indikator menggunakan skala warna berurutan beserta rentang nilai dan satuan.
- Pengguna dapat membedakan peta potensi gabungan dari peta yang hanya menunjukkan besarnya suatu indikator.
- Sumber data dan periode disediakan dalam keterangan ringkas yang mudah ditemukan.
- Tersedia penjelasan singkat bahwa hasil bersifat relatif antarkecamatan.

F06. Fokus Wilayah Otomatis

Ketika pengguna membuka halaman Peta Potensi Pasar, sistem menentukan maksimal satu kecamatan fokus berdasarkan data profil yang tersedia. Penentuan ini hanya mengendalikan sorotan dan konteks eksplorasi, bukan skor potensi.

Prioritas

Kondisi

Sumber fokus awal

1

Ada kecamatan yang diminati

Kecamatan diminati

2

Tidak ada minat, tetapi ada lokasi usaha

Kecamatan lokasi usaha

3

Tidak ada keduanya, tetapi ada domisili

Kecamatan domisili

4

Semua kosong

Tidak ada fokus, tampilkan seluruh Makassar

Jika pengguna sudah punya beberapa sumber lokasi, hanya satu sumber prioritas tertinggi yang otomatis menjadi fokus. Pengguna selalu bisa mengeksplorasi kecamatan lain.

Perilaku visual saat ada fokus: peta berpusat/zoom secukupnya ke kecamatan fokus, poligon memiliki garis tepi penekanan yang dapat dibedakan dari hover, panel menampilkan data kecamatan itu, dan baris kecamatan terkait pada daftar ikut tersorot. Warna isi poligon tetap berdasarkan kelas potensi atau lapisan tematik aktif. Ikon kecil atau label menjelaskan sumber fokus: diminati, lokasi usaha, atau domisili. Penanda ditempatkan pada representasi wilayah, bukan pin alamat rumah/usaha yang presisi.

Perilaku saat tidak ada data lokasi: tampilan awal memperlihatkan 15 kecamatan tanpa sorotan, panel memberi instruksi singkat untuk memilih kecamatan, dan tidak ada klaim rekomendasi personal. Semua data wilayah tetap dapat diakses.

F07. Interaksi Seleksi Wilayah

Pengguna dapat memilih kecamatan dengan klik poligon, dropdown, atau daftar kecamatan. Pilihan manual menggantikan fokus yang sedang aktif selama sesi eksplorasi, tetapi tidak mengubah profil. Sorotan di peta, baris daftar, panel detail, dan acuan alternatif wilayah diperbarui secara serentak.

Kontrol Lihat seluruh Makassar menghapus sorotan aktif dan mengembalikan cakupan 15 kecamatan tanpa menghapus informasi lokasi dari profil. Bila tersedia fokus profil, pengguna dapat memilih Kembali ke acuan profil. Pembukaan halaman baru menggunakan kembali urutan prioritas profil; pilihan sementara tidak diperlakukan sebagai preferensi permanen.

Jika satu kecamatan sekaligus merupakan domisili, lokasi usaha, dan wilayah diminati, gunakan satu sorotan dengan sumber fokus utama. Hubungan lainnya boleh ditampilkan sebagai keterangan pada detail atau daftar, tanpa menumpuk tiga ikon di peta.

F08. Alternatif Wilayah Kontekstual

Komponen diberi judul Alternatif Wilayah, terpisah secara visual dan konseptual dari daftar atau ranking skor. Tampilkan kalimat transparan seperti Berdasarkan kecamatan lokasi usaha Anda di Panakkukang atau Berdasarkan kecamatan yang Anda minati di Tamalanrea. Nama wilayah hanya contoh ilustratif, bukan hasil analisis.

Aturan awal yang diusulkan untuk MVP: (1) gunakan kecamatan yang sedang difokuskan; (2) jika fokus berkelas rendah, cari kelas sedang/tinggi; jika sedang, cari kelas tinggi; jika tinggi, tampilkan kelas tinggi lainnya sebagai pilihan setara, bukan klaim lebih unggul; (3) keluarkan kecamatan fokus dari kandidat; (4) urutkan kandidat yang lolos berdasarkan kedekatan geografis antar titik representatif wilayah dan tampilkan hingga tiga alternatif; (5) setiap alternatif menampilkan nama, kelas, skor tervalidasi, dan jarak perkiraan garis lurus bila tersedia. Jelaskan bahwa jarak bukan rute maupun waktu tempuh.

Klik alternatif harus memfokuskan peta dan panel pada kecamatan yang dipilih. Bila tidak ada kandidat memenuhi syarat, tampilkan penjelasan yang jujur dan ajakan menjelajahi peta, bukan membuat hasil buatan. Jika tidak ada fokus atau skor/kelas belum tervalidasi, tampilkan panduan eksplorasi umum dan jangan menyebut rekomendasi personal.

Komponen ini adalah pemandu eksplorasi berdasarkan aturan yang transparan, bukan model AHP baru, bukan rekomendasi kelayakan titik usaha, dan bukan bukti wilayah tertentu lebih menguntungkan.

F09. Daftar Kecamatan dan Opsi Ranking

Tampilkan daftar kecamatan yang sinkron dengan peta: klik item memfokuskan wilayah; item yang aktif memiliki sorotan; kecamatan yang terkait profil dapat diberi label Diminati, Lokasi usaha, atau Domisili tanpa memengaruhi skor ataupun urutan. Pada satu saat hanya satu baris berstatus fokus aktif.

Keputusan yang masih memerlukan persetujuan akademik: daftar yang diurutkan sebagai Ranking Potensi Pasar (skor AHP tertinggi ke terendah) harus dikonfirmasi dengan dosen pembimbing, sebab proposal saat ini menempatkan ranking untuk telaah hasil penelitian, bukan keluaran WebGIS. Sampai disetujui, implementasi yang selaras proposal menggunakan Daftar Kecamatan tanpa nomor ranking. Apabila disetujui, urutan ranking mutlak sama bagi semua pengguna, dan label personal tidak mengubah posisinya.

F10. Kontrak Profil yang Digunakan Fitur

- Status pengguna hanya sudah memiliki usaha kuliner atau belum memiliki usaha kuliner. Tidak ada jenis usaha, seperti kafe, warung makan, atau restoran, karena penelitian mencakup UMKM kuliner secara umum.
- Nama usaha bersifat opsional dan tidak dipakai dalam perhitungan potensi.
- Alamat rumah berupa teks bersifat opsional; bila diisi, kecamatan domisili harus dipilih. Kecamatan domisili dapat diisi tanpa alamat lengkap; keduanya boleh kosong.
- Kecamatan lokasi usaha, jika tersedia dan sesuai kondisi pengguna, menjadi salah satu acuan awal. Kecamatan diminati juga opsional, dan jika ada mengalahkan lokasi usaha serta domisili.
- Backend menggunakan ID kecamatan dari pilihan terstruktur yang merujuk ke 15 kecamatan Makassar. Tidak melakukan geocoding alamat jalan, prediksi lokasi otomatis, atau pemetaan alamat pribadi ke koordinat.
- Data alamat lengkap tidak dikirim ke algoritme skor maupun algoritme alternatif. Pengguna yang tidak mengisi lokasi tetap bisa memakai peta.

F11. Skenario Awal Pengguna

Profil pengguna

Fokus saat halaman dibuka

Keterangan pada UI

Kecamatan diminati terisi

Wilayah diminati

Berdasarkan kecamatan yang diminati

Tidak ada minat, lokasi usaha terisi

Wilayah usaha

Berdasarkan lokasi usaha

Hanya domisili terisi

Domisili

Berdasarkan tempat tinggal

Minat, usaha, dan domisili semua terisi

Wilayah diminati

Sumber fokus utama tetap wilayah diminati

Semua lokasi kosong

Tidak ada

Jelajahi 15 kecamatan Kota Makassar

4. Topologi dan Tata Letak

Desktop

Halaman menggunakan pendekatan map-first.

Susunan utama:

1. Header halaman yang ringkas.
2. Kontrol pemilihan lapisan dan kecamatan.
3. Peta interaktif sebagai komponen dominan.
4. Panel detail kecamatan di sebelah kanan.
5. Legenda serta keterangan sumber yang tidak menghalangi peta.

Proporsi awal yang disarankan adalah sekitar 70% peta dan 30% panel detail, tetapi harus disesuaikan dengan ukuran layar.

Saat tidak ada kecamatan fokus, panel memberikan petunjuk singkat: "Pilih kecamatan pada peta untuk melihat informasi wilayah." Bila profil menyediakan kecamatan fokus, panel langsung menampilkan kecamatan tersebut.

Mobile

- Peta memenuhi lebar layar.
- Kontrol lapisan dapat dibuka melalui menu ringkas.
- Panel detail menggunakan bottom sheet atau panel yang dapat ditutup.
- Informasi yang panjang dapat digulir di dalam panel.
- Pengguna tetap dapat melihat peta tanpa panel menutupi keseluruhan layar.

5. Aturan Pengolahan dan Interpretasi Data

Empat indikator mengikuti metode penelitian:

1. Kepadatan penduduk, kepadatan POI, dan aksesibilitas merupakan indikator manfaat.
2. Kepadatan usaha kuliner sejenis merupakan indikator biaya atau representasi persaingan.
3. Nilai indikator dinormalisasi menggunakan min-max pada skala 0–100.
4. Skor gabungan dihitung melalui weighted linear combination dengan bobot yang sesuai hasil AHP.
5. Kelas potensi ditentukan dari skor gabungan sesuai aturan klasifikasi penelitian.

Syarat penting: Jangan menampilkan skor gabungan sebagai hasil penelitian jika bobot AHP, normalisasi, arah indikator, atau data dasarnya belum tervalidasi.

Data pengembangan atau fallback lokal boleh dipakai untuk menguji antarmuka, tetapi harus diberi status simulasi dan tidak boleh ditampilkan sebagai hasil resmi.

6. Aturan Pencegahan Bias dan Kesalahan Interpretasi

- Kepadatan penduduk tinggi tidak otomatis membuktikan daya beli tinggi.
- Banyak POI tidak otomatis membuktikan volume pengunjung tinggi.
- Kepadatan usaha kuliner rendah tidak otomatis berarti persaingan rendah secara nyata.
- Kepadatan jaringan jalan tidak otomatis menggambarkan waktu tempuh atau kemudahan parkir.
- Kecamatan berkelas potensi tinggi tidak otomatis menjadi lokasi usaha yang paling menguntungkan.
- Jangan menggunakan kata "terbaik", "pasti ramai", "pasti menguntungkan", atau klaim sejenis tanpa data yang mendukung.

Gunakan istilah seperti "indikasi", "berdasarkan indikator yang tersedia", dan "relatif terhadap kecamatan lain".

7. Batasan Fitur (Out of Scope)

Hal-hal berikut tidak boleh dimasukkan ke pekerjaan Peta Potensi Pasar versi ini:

1. Perbandingan dua atau lebih kecamatan dalam satu panel.
2. Chatbot AI dan pertanyaan otomatis.
3. Pembuatan, penyimpanan, dan ekspor laporan analisis.
4. Sistem rekomendasi lokasi usaha pada alamat atau titik koordinat tertentu.
5. Prediksi omzet, keuntungan, jumlah pelanggan, atau peluang keberhasilan usaha.
6. Grafik tren tahunan yang memerlukan data historis.
7. Filter dan personalisasi berdasarkan jenis usaha kuliner seperti warung makan, restoran, kafe, atau produk tertentu. Analisis tetap untuk UMKM kuliner secara keseluruhan.
8. Pemetaan titik seluruh usaha individual dan seluruh POI sebagai fitur tersendiri.
9. Pengaturan bobot AHP secara bebas oleh pengguna.
10. Pengelolaan data oleh admin, paket Pro, pembayaran, atau fitur langganan.
11. Perombakan Dashboard dan sistem navigasi global di luar kebutuhan integrasi halaman peta.

Fitur-fitur tersebut dapat dibahas secara terpisah setelah Peta Potensi Pasar selesai.

8. Kebutuhan Data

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

Tidak boleh mengisi nilai kosong dengan angka asumsi tanpa penandaan.

9. Kriteria Penerimaan (Acceptance Criteria)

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
13. Saat profil memuat wilayah diminati, fokus awal memilih wilayah tersebut mengungguli lokasi usaha dan domisili.
14. Saat hanya lokasi usaha tersedia, sorotan awal menggunakan kecamatan usaha; saat hanya domisili tersedia, sorotan awal menggunakan domisili.
15. Saat semua sumber lokasi kosong, 15 kecamatan tampak tanpa sorotan dan tetap dapat dipilih.
16. Klik peta, dropdown, dan daftar menghasilkan satu kecamatan aktif yang sama serta panel dan alternatif yang sinkron.
17. Sorotan wilayah tidak mengubah warna klasifikasi, skor AHP, atau metadata penelitian.
18. Pilihan eksplorasi tidak mengubah data profil; Lihat seluruh Makassar menghapus sorotan sementara.
19. Alamat rumah tetap opsional; ketika alamat diisi kecamatan domisili diwajibkan; tidak ada geocoding alamat.
20. Alternatif wilayah menyebutkan sumber acuannya, mengikuti kelas dan jarak terdefinisi, serta mempunyai keadaan kosong dan belum tervalidasi.
21. Daftar wilayah bisa dipilih; angka ranking hanya ditampilkan apabila kesesuaiannya dengan proposal telah disetujui.
22. Tidak ada kolom jenis usaha kuliner maupun perubahan skor berdasarkan profil pengguna.

10. Definisi Selesai (Definition of Done)

Pekerjaan fitur Peta Potensi Pasar dianggap selesai ketika:

- UI peta dan panel detail sesuai PRD.
- Interaksi dasar berfungsi dengan baik.
- Data yang ditampilkan sesuai sumber dan metode penelitian.
- Tidak ada nilai buatan yang disamarkan sebagai hasil penelitian.
- Pengujian fungsional dan responsivitas berhasil.
- Kode sudah ditinjau dan hasil visual disetujui.

Tidak perlu menunggu fitur AI, laporan, membership, atau perbandingan kecamatan selesai untuk menutup pekerjaan fitur ini.

Batas pekerjaan: Satu halaman, satu tujuan utama, yaitu visualisasi serta pemahaman potensi pasar relatif antarkecamatan.