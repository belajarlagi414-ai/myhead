/* OTOMATIS dari backend/Skema.gs — jangan diubah di sini */
/* Skema.gs — struktur tabel MyHead. Dipakai server (Sheets) dan mode demo di browser.
   Kolom baru cukup ditambahkan di sini; pasangSkema_() menambahkannya ke spreadsheet tanpa mengubah data. */
var SKEMA_VER = 1;
var SKEMA = {
  Keluarga:       { pk: 'keluarga_id',    kolom: ['keluarga_id', 'nama', 'status'] },
  Users:          { pk: 'user_id',        kolom: ['user_id', 'keluarga_id', 'nama', 'email', 'hash_sandi', 'salt', 'peran', 'pengelola', 'izin_foto', 'status', 'sesi_sejak', 'terakhir_masuk', 'no_wa', 'notif_wa', 'notif_email', 'status_wa'] },
  Undangan:       { pk: 'kode_hash',      kolom: ['kode_hash', 'keluarga_id', 'dibuat_oleh', 'kedaluwarsa', 'dipakai_pada'] },
  Persetujuan:    { pk: 'persetujuan_id', kolom: ['persetujuan_id', 'user_id', 'jenis', 'versi_teks', 'waktu'] },
  Bayi:           { pk: 'bayi_id',        kolom: ['bayi_id', 'keluarga_id', 'nama_panggilan', 'tgl_lahir', 'minggu_kehamilan', 'sisi_datar', 'sudah_periksa', 'kondisi_khusus', 'arahan_dokter'], angka: ['minggu_kehamilan'] },
  Target:         { pk: 'target_id',      kolom: ['target_id', 'bayi_id', 'menit_harian', 'sesi_harian', 'berlaku_mulai'], angka: ['menit_harian', 'sesi_harian'] },
  Gerakan:        { pk: 'gerakan_id',     kolom: ['gerakan_id', 'judul', 'kategori', 'usia_min_minggu', 'usia_max_minggu', 'durasi_detik', 'langkah', 'larangan', 'url_media', 'audio_id', 'url_sumber', 'nama_sumber', 'tgl_cek', 'status', 'urutan'], angka: ['usia_min_minggu', 'usia_max_minggu', 'durasi_detik', 'urutan'] },
  Audio:          { pk: 'audio_id',       kolom: ['audio_id', 'judul', 'jenis', 'url', 'volume_maks', 'lisensi', 'status', 'urutan'], angka: ['volume_maks', 'urutan'] },
  LogSesi:        { pk: 'log_id',         kolom: ['log_id', 'bayi_id', 'dicatat_oleh', 'gerakan_id', 'mulai', 'durasi_detik', 'respons', 'catatan'], angka: ['durasi_detik'] },
  ChecklistHarian:{ pk: 'check_id',       kolom: ['check_id', 'bayi_id', 'tanggal', 'item', 'selesai', 'dicatat_oleh'] },
  SetFoto:        { pk: 'set_id',         kolom: ['set_id', 'bayi_id', 'tanggal', 'id_file_atas', 'id_file_kiri', 'id_file_kanan', 'id_file_depan', 'catatan'] },
  FotoMini:       { pk: 'mini_id',        kolom: ['mini_id', 'set_id', 'sudut', 'data'] },
  Ukuran:         { pk: 'ukuran_id',      kolom: ['ukuran_id', 'bayi_id', 'tanggal', 'lingkar_kepala_cm', 'pengukur', 'catatan'], angka: ['lingkar_kepala_cm'] },
  CekRedFlag:     { pk: 'cek_id',         kolom: ['cek_id', 'bayi_id', 'tanggal', 'jawaban_json', 'tingkat', 'diisi_oleh', 'izin_dokter_pada'] },
  Artikel:        { pk: 'artikel_id',     kolom: ['artikel_id', 'judul', 'menit_baca', 'isi', 'url_sumber', 'nama_sumber', 'tgl_cek', 'status', 'urutan'], angka: ['menit_baca', 'urutan'] },
  Kontrol:        { pk: 'kontrol_id',     kolom: ['kontrol_id', 'bayi_id', 'tanggal', 'pertanyaan', 'hasil'] },
  Pengaturan:     { pk: 'kunci',          kolom: ['kunci', 'nilai'] },
  AntrianNotif:   { pk: 'antrian_id',     kolom: ['antrian_id', 'keluarga_id', 'kanal', 'tujuan', 'nama_penerima', 'subjek', 'pesan', 'event', 'ref_id', 'status', 'percobaan', 'respon', 'dikirim_pada'], angka: ['percobaan'] },
  Audit:          { pk: 'audit_id',       kolom: ['audit_id', 'waktu', 'user_id', 'aksi', 'objek_id'] }
};
Object.keys(SKEMA).forEach(function (t) { SKEMA[t].kolom.push('dibuat_pada', 'diubah_pada'); SKEMA[t].angka = SKEMA[t].angka || []; });
