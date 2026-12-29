/* OTOMATIS dari backend/Logika.gs — jangan diubah di sini */
/* Logika.gs — aturan bisnis MyHead. Murni: hanya memakai MH.env (database, waktu, kripto, berkas).
   Berkas ini juga disalin ke frontend/js/demo-logika.js sehingga mode demo berperilaku sama dengan server. */
var MH = { env: null, A: {} };

function galat_(code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; }

/* ---------- pembantu ---------- */
var U = {
  teks: function (v, maks) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, maks || 200); },
  id: function (v) { v = String(v || ''); if (!/^[A-Za-z0-9_-]{4,64}$/.test(v)) throw galat_('VALIDATION', 'ID tidak valid.'); return v; },
  tgl: function (v, nama) { v = String(v || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v))) throw galat_('VALIDATION', (nama || 'Tanggal') + ' tidak valid.'); return v; },
  tambahHari: function (t, n) { var d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
  selisih: function (a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); },
  senin: function (t) { var h = new Date(t + 'T00:00:00Z').getUTCDay(); return U.tambahHari(t, -((h + 6) % 7)); },
  email: function (v) { v = U.teks(v, 120).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw galat_('VALIDATION', 'Alamat email tidak valid.', { email: 'Periksa kembali alamat email.' }); return v; },
  sandi: function (v) { v = String(v || ''); if (v.length < 8 || v.length > 100) throw galat_('VALIDATION', 'Kata sandi minimal 8 karakter.', { sandi: 'Minimal 8 karakter.' }); return v; },
  url: function (v) { v = U.teks(v, 500); if (!/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(v)) throw galat_('VALIDATION', 'Tautan sumber wajib diawali https://', { url_sumber: 'Tautan tidak valid.' }); return v; },
  hp: function (v) { v = String(v || '').replace(/[^\d]/g, ''); if (!v) return ''; if (v.indexOf('62') === 0) v = '0' + v.slice(2); else if (v[0] === '8') v = '0' + v; if (!/^08\d{8,12}$/.test(v)) throw galat_('VALIDATION', 'Nomor WhatsApp tidak valid. Contoh: 081234567890.', { no_wa: 'Contoh: 081234567890.' }); return v; },
  json: function (s, def) { try { return JSON.parse(s); } catch (e) { return def; } }
};
function db_() { return MH.env.db; }
function kel_(u, t, kolom) { return db_().all(t).filter(function (r) { return r[kolom || 'keluarga_id'] === u.keluarga_id; }); }
/* Bayi milik keluarga pengguna. Semua akses data bayi WAJIB lewat sini agar keluarga lain tertolak. */
function bayi_(u, wajib) {
  var d = kel_(u, 'Bayi').sort(function (a, b) { return a.dibuat_pada < b.dibuat_pada ? -1 : 1; })[0] || null;
  if (!d && wajib !== false) throw galat_('PERLU_PROFIL', 'Lengkapi profil bayi terlebih dahulu.');
  return d;
}
function milik_(u, t, id) {
  var r = db_().get(t, id); if (!r) return null;
  if (r.bayi_id !== bayi_(u).bayi_id) throw galat_('FORBIDDEN', 'Anda tidak memiliki akses ke data ini.');
  return r;
}
function bayiList_(t, b) { return db_().all(t).filter(function (r) { return r.bayi_id === b.bayi_id; }); }
function bolehFoto_(u) { if (u.peran !== 'pemilik' && u.izin_foto !== 'YA') throw galat_('FORBIDDEN', 'Foto hanya dapat dilihat pemilik.'); }
function audit_(u, aksi, objek) { db_().sisip('Audit', { audit_id: MH.env.uuid(), waktu: MH.env.now(), user_id: u ? u.user_id : '', aksi: aksi, objek_id: objek || '' }); }
function tanggalKlien_(p) { var h = MH.env.hari(), t = p && p.tanggal; if (t && /^\d{4}-\d{2}-\d{2}$/.test(t) && Math.abs(U.selisih(h, t)) <= 1) return t; return h; }
function simpanBaris_(t, id, patch) { if (db_().get(t, id)) db_().ubah(t, id, patch); else { var o = {}; o[SKEMA[t].pk] = id; Object.keys(patch).forEach(function (k) { o[k] = patch[k]; }); db_().sisip(t, o); } }
function setelan_(k, def) { var r = db_().get('Pengaturan', k); return r ? U.json(r.nilai, def) : def; }

/* ---------- aturan latihan ---------- */
function perluArahan_(b) { return (b.minggu_kehamilan && b.minggu_kehamilan < 37) || b.kondisi_khusus === 'YA'; }
function targetBawaan_(b, hari) {
  var m = Math.max(0, Math.floor(U.selisih(b.tgl_lahir, hari) / 7));
  if (m < 7) return { menit: Math.round(9 + 6 * m / 7), sesi: 3 };       // 3 × 3 menit → 15 menit pada minggu ke-7 (AAP)
  return m < 12 ? { menit: 15, sesi: 3 } : { menit: 20, sesi: 3 };       // tetap di dalam rentang 15–30 menit (AAP)
}
function target_(b, hari) {
  var d = bayiList_('Target', b).filter(function (t) { return t.berlaku_mulai <= hari; }).sort(function (x, y) { return x.berlaku_mulai + x.diubah_pada < y.berlaku_mulai + y.diubah_pada ? 1 : -1; })[0];
  var arahan = perluArahan_(b);
  if (arahan && (b.arahan_dokter !== 'YA' || !d)) return { aktif: false, menit: 0, sesi: 0, sumber: 'arahan' };
  if (d) return { aktif: true, menit: d.menit_harian, sesi: d.sesi_harian || 3, sumber: arahan ? 'dokter' : 'keluarga' };
  var t = targetBawaan_(b, hari); return { aktif: true, menit: t.menit, sesi: t.sesi, sumber: 'bawaan' };
}
function statusCek_(b, hari) {
  var c = bayiList_('CekRedFlag', b).sort(function (x, y) { return x.dibuat_pada < y.dibuat_pada ? 1 : -1; })[0];
  if (!c) return { ada: false, perlu: true, blokir: false, tingkat: '' };
  var blokir = c.tingkat !== 'aman' && !c.izin_dokter_pada;               // K-7: latihan tidak ditawarkan sampai ada izin dokter
  return { ada: true, perlu: U.selisih(c.tanggal, hari) >= 14, blokir: blokir, tingkat: c.tingkat, tanggal: c.tanggal, cek_id: c.cek_id, jawaban: U.json(c.jawaban_json, []), berikut: U.tambahHari(c.tanggal, 14) };
}
function sisi_(b, hari) { var n = U.selisih(b.tgl_lahir, hari); return { kepala: n % 2 ? 'KIRI' : 'KANAN', gendong: n % 2 ? 'KANAN' : 'KIRI' }; }
function petaGerakan_() { var m = {}; db_().all('Gerakan').forEach(function (g) { m[g.gerakan_id] = g; }); return m; }
function logPublik_(l, g, orang) {
  var gr = g[l.gerakan_id] || {};
  return { log_id: l.log_id, gerakan_id: l.gerakan_id, judul: gr.judul || 'Latihan', kategori: gr.kategori || '', mulai: l.mulai, durasi_detik: l.durasi_detik, respons: l.respons, catatan: l.catatan, oleh: orang[l.dicatat_oleh] || 'Anggota lama', oleh_id: l.dicatat_oleh };
}
function petaOrang_(u) { var m = {}; kel_(u, 'Users').forEach(function (x) { m[x.user_id] = x.nama; }); return m; }
function ringkasHari_(logs, g, senin) {
  var hari = []; for (var i = 0; i < 7; i++) hari.push({ tanggal: U.tambahHari(senin, i), detik: 0, sesi: 0 });
  logs.forEach(function (l) { var n = U.selisih(senin, l.mulai.slice(0, 10)); if (n >= 0 && n < 7) { hari[n].sesi++; if ((g[l.gerakan_id] || {}).kategori === 'tummy') hari[n].detik += l.durasi_detik; } });
  return hari.map(function (h) { return { tanggal: h.tanggal, menit: Math.round(h.detik / 60), sesi: h.sesi }; });
}

/* ---------- sesi & RBAC ---------- */
function publikUser_(u) { return { user_id: u.user_id, nama: u.nama, email: u.email, peran: u.peran, pengelola: u.pengelola === 'YA', izin_foto: u.peran === 'pemilik' || u.izin_foto === 'YA', no_wa: u.no_wa, notif_wa: u.notif_wa === 'YA', notif_email: u.notif_email === 'YA' }; }
MH.pengguna = function (token, info) {
  var t = MH.env.bacaToken(token); if (!t) return null;
  var u = db_().get('Users', t.u);
  if (!u || u.status !== 'Aktif' || t.i < Number(u.sesi_sejak || 0)) return null;      // akses dicabut / sandi diganti → langsung berakhir
  if (info && Date.now() - t.i > (t.x - t.i) / 2) info.tokenBaru = MH.env.buatToken(u.user_id, t.x - t.i);
  return u;
};
MH.handle = function (req) {
  var a = Object.prototype.hasOwnProperty.call(MH.A, req.action) ? MH.A[req.action] : null, p = req.payload || {}, info = {}, u = null;
  try {
    if (!a) throw galat_('NOT_FOUND', 'Aksi tidak dikenal.');
    if (!a.publik) {
      u = MH.pengguna(req.token, info);
      if (!u) throw galat_('AUTH_REQUIRED', 'Sesi berakhir. Silakan masuk kembali.');
      if (a.peran === 'pemilik' && u.peran !== 'pemilik') throw galat_('FORBIDDEN', 'Hanya pemilik yang dapat melakukan ini.');
      if (a.peran === 'pengelola' && u.pengelola !== 'YA') throw galat_('FORBIDDEN', 'Hanya pengelola aplikasi yang dapat melakukan ini.');
    }
    var jalan = function () { if (u) u = db_().get('Users', u.user_id) || u; return a.fn(u, p); };
    var data = a.tulis && !a.kunciSendiri ? MH.env.kunci(jalan) : jalan();
    var res = { ok: true, data: data === undefined ? null : data }; if (info.tokenBaru) res.tokenBaru = info.tokenBaru; return res;
  } catch (e) {
    if (!e.code || typeof e.code !== 'string') { MH.env.catat(req.action, e); return { ok: false, error: { code: 'SERVER', message: 'Terjadi kesalahan di server. Coba lagi sebentar.' } }; }
    return { ok: false, error: { code: e.code, message: e.message, fields: e.fields || undefined } };
  }
};
function aksi_(nama, opsi, fn) { opsi.fn = fn; MH.A[nama] = opsi; }

/* ================= AKUN ================= */
aksi_('masuk', { publik: true, tulis: true, kunciSendiri: true }, function (_, p) {
  var email = U.email(p.email), E = MH.env, k = 'masuk_' + email;
  E.batas.cek(k);
  var u = db_().all('Users').filter(function (x) { return x.email === email && x.status === 'Aktif'; })[0];
  var cocok = u ? E.sama(E.hash(p.sandi || '', u.salt), u.hash_sandi) : (E.hash(p.sandi || '', 'x'), false);
  if (!cocok) { E.batas.gagal(k); throw galat_('LOGIN_GAGAL', 'Email atau kata sandi salah.'); }
  E.batas.reset(k);
  return { token: E.buatToken(u.user_id, (p.ingat ? 60 : 1) * 864e5), me: publikUser_(u) };
});
aksi_('keluar', {}, function () { return true; });
aksi_('mintaReset', { publik: true, tulis: true, kunciSendiri: true }, function (_, p) {
  var email = U.email(p.email), E = MH.env; E.batas.cek('reset_' + email); E.batas.gagal('reset_' + email);
  var u = db_().all('Users').filter(function (x) { return x.email === email && x.status === 'Aktif'; })[0];
  if (u) { var kode = E.angkaAcak(6); E.sementara.simpan('RST_' + u.user_id, { h: E.hash(kode, u.user_id), x: Date.now() + 15 * 6e4, n: 0 }); E.email(email, 'Kode reset kata sandi MyHead', 'Kode reset Anda: ' + kode + '\nBerlaku 15 menit. Abaikan email ini bila Anda tidak memintanya.'); }
  return { pesan: 'Bila email terdaftar, kode 6 angka sudah dikirim.' };
});
aksi_('resetSandi', { publik: true, tulis: true }, function (_, p) {
  var email = U.email(p.email), sandi = U.sandi(p.sandi), E = MH.env;
  var u = db_().all('Users').filter(function (x) { return x.email === email && x.status === 'Aktif'; })[0], r = u && E.sementara.ambil('RST_' + u.user_id);
  if (!r || r.x < Date.now() || r.n >= 5) throw galat_('KODE_SALAH', 'Kode salah atau sudah kedaluwarsa. Minta kode baru.');
  if (!E.sama(E.hash(String(p.kode || '').trim(), u.user_id), r.h)) { r.n++; E.sementara.simpan('RST_' + u.user_id, r); throw galat_('KODE_SALAH', 'Kode salah atau sudah kedaluwarsa. Minta kode baru.'); }
  E.sementara.hapus('RST_' + u.user_id); E.batas.reset('masuk_' + email);
  var salt = E.uuid(); db_().ubah('Users', u.user_id, { salt: salt, hash_sandi: E.hash(sandi, salt), sesi_sejak: String(Date.now()) }); audit_(u, 'resetSandi', u.user_id);
  return { pesan: 'Kata sandi diperbarui. Silakan masuk.' };
});
aksi_('gantiSandi', { tulis: true }, function (u, p) {
  var E = MH.env, baru = U.sandi(p.baru); E.batas.cek('masuk_' + u.email);
  if (!E.sama(E.hash(p.lama || '', u.salt), u.hash_sandi)) { E.batas.gagal('masuk_' + u.email); throw galat_('VALIDATION', 'Kata sandi lama salah.', { lama: 'Kata sandi lama salah.' }); }
  var salt = E.uuid(), kini = Date.now(); db_().ubah('Users', u.user_id, { salt: salt, hash_sandi: E.hash(baru, salt), sesi_sejak: String(kini) }); audit_(u, 'gantiSandi', u.user_id);
  return { token: E.buatToken(u.user_id, 60 * 864e5) };
});
aksi_('simpanSaya', { tulis: true }, function (u, p) {
  var ubah = { nama: U.teks(p.nama, 40), no_wa: U.hp(p.no_wa), notif_wa: p.notif_wa ? 'YA' : '', notif_email: p.notif_email ? 'YA' : '' };
  if (!ubah.nama) throw galat_('VALIDATION', 'Nama wajib diisi.', { nama: 'Wajib diisi.' });
  if (ubah.notif_wa && !ubah.no_wa) throw galat_('VALIDATION', 'Isi nomor WhatsApp untuk mengaktifkan notifikasi.', { no_wa: 'Wajib diisi.' });
  if (ubah.no_wa !== u.no_wa) ubah.status_wa = '';
  db_().ubah('Users', u.user_id, ubah); return publikUser_(db_().get('Users', u.user_id));
});

/* ================= KELUARGA ================= */
aksi_('buatUndangan', { tulis: true, peran: 'pemilik' }, function (u) {
  var kode = MH.env.hurufAcak(8), hash = MH.env.hash(kode, 'undangan');
  db_().sisip('Undangan', { kode_hash: hash, keluarga_id: u.keluarga_id, dibuat_oleh: u.user_id, kedaluwarsa: new Date(Date.now() + 48 * 36e5).toISOString(), dipakai_pada: '' }); audit_(u, 'buatUndangan', '');
  return { kode: kode, jam: 48 };
});
aksi_('terimaUndangan', { publik: true, tulis: true }, function (_, p) {
  var E = MH.env, email = U.email(p.email), sandi = U.sandi(p.sandi), nama = U.teks(p.nama, 40);
  if (!nama) throw galat_('VALIDATION', 'Nama wajib diisi.', { nama: 'Wajib diisi.' });
  if (!p.setuju) throw galat_('VALIDATION', 'Centang persetujuan terlebih dahulu.', { setuju: 'Wajib dicentang.' });
  E.batas.cek('undangan');
  var r = db_().get('Undangan', E.hash(String(p.kode || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), 'undangan'));
  if (!r || r.dipakai_pada || r.kedaluwarsa < E.now()) { E.batas.gagal('undangan'); throw galat_('KODE_SALAH', 'Kode undangan salah, sudah dipakai, atau kedaluwarsa.', { kode: 'Minta kode baru kepada pemilik.' }); }
  if (db_().all('Users').some(function (x) { return x.email === email && x.status === 'Aktif'; })) throw galat_('VALIDATION', 'Email sudah terdaftar. Silakan masuk.', { email: 'Sudah terdaftar.' });
  var id = E.uuid(), salt = E.uuid();
  db_().sisip('Users', { user_id: id, keluarga_id: r.keluarga_id, nama: nama, email: email, salt: salt, hash_sandi: E.hash(sandi, salt), peran: 'anggota', pengelola: '', izin_foto: '', status: 'Aktif', sesi_sejak: '0' });
  db_().ubah('Undangan', r.kode_hash, { dipakai_pada: E.now() });
  ['medis', 'data'].forEach(function (j) { db_().sisip('Persetujuan', { persetujuan_id: E.uuid(), user_id: id, jenis: j, versi_teks: '1', waktu: E.now() }); });
  return { token: E.buatToken(id, 60 * 864e5), me: publikUser_(db_().get('Users', id)) };
});
aksi_('getKeluarga', { peran: 'pemilik' }, function (u) {
  return { anggota: kel_(u, 'Users').filter(function (x) { return x.status === 'Aktif'; }).map(publikUser_), undangan: kel_(u, 'Undangan').filter(function (x) { return !x.dipakai_pada && x.kedaluwarsa > MH.env.now(); }).length };
});
function anggotaLain_(u, id) { var x = db_().get('Users', U.id(id)); if (!x || x.keluarga_id !== u.keluarga_id || x.peran === 'pemilik') throw galat_('FORBIDDEN', 'Anggota tidak ditemukan.'); return x; }
aksi_('ubahAnggota', { tulis: true, peran: 'pemilik' }, function (u, p) { var x = anggotaLain_(u, p.user_id); db_().ubah('Users', x.user_id, { izin_foto: p.izin_foto ? 'YA' : '' }); audit_(u, p.izin_foto ? 'izinFoto' : 'cabutIzinFoto', x.user_id); return true; });
aksi_('cabutAnggota', { tulis: true, peran: 'pemilik' }, function (u, p) { var x = anggotaLain_(u, p.user_id); db_().ubah('Users', x.user_id, { status: 'Dicabut', izin_foto: '', notif_wa: '', notif_email: '', sesi_sejak: String(Date.now()) }); audit_(u, 'cabutAnggota', x.user_id); return true; });

/* ================= AWAL ================= */
aksi_('getBoot', {}, function (u, p) {
  var b = bayi_(u, false), hari = tanggalKlien_(p), setuju = {};
  db_().all('Persetujuan').forEach(function (x) { if (x.user_id === u.user_id) setuju[x.jenis] = 1; });
  return { me: publikUser_(u), bayi: b && { bayi_id: b.bayi_id, nama_panggilan: b.nama_panggilan, tgl_lahir: b.tgl_lahir, minggu_kehamilan: b.minggu_kehamilan, sisi_datar: b.sisi_datar, sudah_periksa: b.sudah_periksa, kondisi_khusus: b.kondisi_khusus, arahan_dokter: b.arahan_dokter },
    target: b && target_(b, hari), cek: b && statusCek_(b, hari), setuju: !!(setuju.medis && setuju.data), red_flag: RED_FLAG };
});
aksi_('simpanPersetujuan', { tulis: true }, function (u, p) {
  if (!p.medis || !p.data) throw galat_('VALIDATION', 'Kedua persetujuan perlu dicentang.');
  ['medis', 'data'].forEach(function (j) { simpanBaris_('Persetujuan', u.user_id + '_' + j, { user_id: u.user_id, jenis: j, versi_teks: '1', waktu: MH.env.now() }); }); return true;
});
aksi_('simpanBayi', { tulis: true, peran: 'pemilik' }, function (u, p) {
  var hari = MH.env.hari(), lahir = U.tgl(p.tgl_lahir, 'Tanggal lahir'), mg = Math.round(Number(p.minggu_kehamilan)), nama = U.teks(p.nama_panggilan, 30), f = {};
  if (!nama) f.nama_panggilan = 'Wajib diisi.';
  if (U.selisih(lahir, hari) < 0) f.tgl_lahir = 'Tanggal lahir tidak boleh di masa depan.'; else if (U.selisih(lahir, hari) > 1100) f.tgl_lahir = 'MyHead untuk bayi. Periksa tahun lahirnya.';
  if (!(mg >= 22 && mg <= 44)) f.minggu_kehamilan = 'Isi antara 22 dan 44 minggu.';
  if (['kiri', 'kanan', 'tengah', 'belum'].indexOf(p.sisi_datar) < 0) f.sisi_datar = 'Pilih salah satu.';
  var baru = { keluarga_id: u.keluarga_id, nama_panggilan: nama, tgl_lahir: lahir, minggu_kehamilan: mg, sisi_datar: p.sisi_datar, sudah_periksa: p.sudah_periksa ? 'YA' : 'BELUM', kondisi_khusus: p.kondisi_khusus ? 'YA' : 'TIDAK', arahan_dokter: p.arahan_dokter ? 'YA' : '' };
  var arahan = perluArahan_(baru), menit = Math.round(Number(p.target_dokter));
  if (arahan && baru.arahan_dokter && !(menit >= 1 && menit <= 90)) f.target_dokter = 'Isi target dari dokter, 1 sampai 90 menit.';
  if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
  if (!arahan) baru.arahan_dokter = '';
  var b = bayi_(u, false), id = b ? b.bayi_id : (p.bayi_id ? U.id(p.bayi_id) : MH.env.uuid());
  if (!b && db_().get('Bayi', id)) throw galat_('FORBIDDEN', 'Data tidak dapat disimpan.');
  simpanBaris_('Bayi', id, baru);
  if (arahan && baru.arahan_dokter) simpanBaris_('Target', id + '_' + hari, { bayi_id: id, menit_harian: menit, sesi_harian: 3, berlaku_mulai: hari });
  return true;
});
aksi_('simpanTarget', { tulis: true, peran: 'pemilik' }, function (u, p) {
  var b = bayi_(u), hari = MH.env.hari(), m = Math.round(Number(p.menit)), arahan = perluArahan_(b);
  if (arahan && !p.arahan_dokter) throw galat_('VALIDATION', 'Untuk bayi prematur atau dengan kondisi khusus, target harus dari dokter.', { arahan_dokter: 'Wajib dicentang.' });
  if (!(m >= 1 && m <= (arahan ? 90 : 60))) throw galat_('VALIDATION', 'Target harus antara 1 dan ' + (arahan ? 90 : 60) + ' menit.', { menit: 'Periksa angkanya.' });
  if (arahan) db_().ubah('Bayi', b.bayi_id, { arahan_dokter: 'YA' });
  simpanBaris_('Target', b.bayi_id + '_' + hari, { bayi_id: b.bayi_id, menit_harian: m, sesi_harian: Math.min(8, Math.max(1, Math.round(Number(p.sesi) || 3))), berlaku_mulai: hari }); return target_(b, hari);
});
aksi_('simpanCekRedFlag', { tulis: true }, function (u, p) {
  var b = bayi_(u), hari = tanggalKlien_(p), jaw = (p.jawaban || []).filter(function (k) { return RED_FLAG.some(function (r) { return r.kode === k; }); });
  if (!jaw.length && !p.tidak_ada) throw galat_('VALIDATION', 'Pilih tanda yang ada, atau centang "Tidak ada tanda di atas".');
  var t = 'aman'; ['bicara', 'janji', 'segera'].forEach(function (x) { if (jaw.some(function (k) { return RED_FLAG.some(function (r) { return r.kode === k && r.tingkat === x; }); })) t = x; });
  var id = U.id(p.cek_id || MH.env.uuid()); if (milik_(u, 'CekRedFlag', id)) return statusCek_(b, hari);
  db_().sisip('CekRedFlag', { cek_id: id, bayi_id: b.bayi_id, tanggal: hari, jawaban_json: JSON.stringify(jaw), tingkat: t, diisi_oleh: u.user_id, izin_dokter_pada: '' }); return statusCek_(b, hari);
});
aksi_('izinDokter', { tulis: true, peran: 'pemilik' }, function (u, p) {
  var b = bayi_(u), hari = tanggalKlien_(p), s = statusCek_(b, hari); if (!s.blokir) return s;
  if (!p.setuju) throw galat_('VALIDATION', 'Centang pernyataan terlebih dahulu.');
  db_().ubah('CekRedFlag', s.cek_id, { izin_dokter_pada: MH.env.now() }); db_().ubah('Bayi', b.bayi_id, { sudah_periksa: 'YA' }); audit_(u, 'izinDokter', s.cek_id); return statusCek_(b, hari);
});

/* ================= HARI INI ================= */
aksi_('getHariIni', { cache: true }, function (u, p) {
  var b = bayi_(u), hari = tanggalKlien_(p), g = petaGerakan_(), t = target_(b, hari), cek = statusCek_(b, hari), s = sisi_(b, hari), orang = petaOrang_(u);
  var logs = bayiList_('LogSesi', b), kini = logs.filter(function (l) { return l.mulai.slice(0, 10) === hari; }), detik = 0, pagi = false, sore = false;
  kini.forEach(function (l) { if ((g[l.gerakan_id] || {}).kategori === 'tummy') { detik += l.durasi_detik; if (l.mulai.slice(11, 13) < '12') pagi = true; else sore = true; } });
  var ada = {}; bayiList_('ChecklistHarian', b).forEach(function (c) { if (c.tanggal === hari) ada[c.item] = c.selesai === 'YA'; });
  var item = [], sisi = s.kepala.toLowerCase(), latih = t.aktif && !cek.blokir;
  if (latih) { var a = Math.floor(t.menit / 2); item.push({ item: 'tengkurap_pagi', teks: 'Tengkurap pagi ' + Math.max(1, a) + ' menit', oto: pagi }); }
  item.push({ item: 'arah_kepala', teks: 'Ubah arah kepala ke ' + sisi + ', tetap telentang' });
  item.push({ item: 'sisi_gendong', teks: 'Gendong dan susui mulai dari sisi ' + s.gendong.toLowerCase() });
  if (latih) { item.push({ item: 'tengkurap_sore', teks: 'Tengkurap sore ' + Math.max(1, t.menit - Math.floor(t.menit / 2)) + ' menit', oto: sore }); item.push({ item: 'mainan', teks: 'Taruh mainan di sisi ' + sisi }); }
  item = item.map(function (i) { return { item: i.item, teks: i.teks, oto: !!i.oto, selesai: !!i.oto || !!ada[i.item] }; });
  var senin = U.senin(hari), minggu = ringkasHari_(logs, g, senin), foto = bayiList_('SetFoto', b).map(function (f) { return f.tanggal; }).sort().pop() || '';
  var kontrol = bayiList_('Kontrol', b).filter(function (k) { return k.tanggal >= hari; }).sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : 1; })[0];
  return { tanggal: hari, detik: detik, menit: Math.round(detik / 60), target: t, cek: cek, sisi: s, checklist: item, minggu: minggu, hari_aktif: minggu.filter(function (h) { return h.sesi > 0; }).length,
    foto_terakhir: foto, foto_berikut: foto ? U.tambahHari(foto, 7) : hari, kontrol: kontrol ? { kontrol_id: kontrol.kontrol_id, tanggal: kontrol.tanggal } : null, pernah: logs.length > 0,
    sesi: kini.sort(function (x, y) { return x.mulai < y.mulai ? 1 : -1; }).map(function (l) { return logPublik_(l, g, orang); }) };
});
aksi_('simpanChecklist', { tulis: true }, function (u, p) {
  var b = bayi_(u), hari = U.tgl(p.tanggal), item = U.teks(p.item, 30); if (['tengkurap_pagi', 'tengkurap_sore', 'arah_kepala', 'sisi_gendong', 'mainan'].indexOf(item) < 0) throw galat_('VALIDATION', 'Item tidak dikenal.');
  if (Math.abs(U.selisih(hari, MH.env.hari())) > 7) throw galat_('VALIDATION', 'Tanggal di luar jangkauan.');
  simpanBaris_('ChecklistHarian', b.bayi_id + '_' + hari + '_' + item, { bayi_id: b.bayi_id, tanggal: hari, item: item, selesai: p.selesai ? 'YA' : '', dicatat_oleh: u.user_id }); return true;
});

/* ================= LOG & JADWAL ================= */
aksi_('simpanLog', { tulis: true }, function (u, p) {
  var b = bayi_(u), id = U.id(p.log_id), g = db_().get('Gerakan', U.teks(p.gerakan_id, 64)), d = Math.round(Number(p.durasi_detik)), mulai = String(p.mulai || '').slice(0, 16), f = {};
  if (!g) f.gerakan_id = 'Pilih gerakan.';
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(mulai) || isNaN(Date.parse(mulai)) || mulai.slice(0, 10) < b.tgl_lahir || U.selisih(MH.env.hari(), mulai.slice(0, 10)) > 1) f.mulai = 'Periksa tanggal dan jam.';
  if (!(d >= 5 && d <= 7200)) f.durasi = 'Durasi 1 sampai 120 menit.';
  if (['tenang', 'biasa', 'rewel'].indexOf(p.respons) < 0) f.respons = 'Pilih respons bayi.';
  if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
  var lama = milik_(u, 'LogSesi', id), isi = { bayi_id: b.bayi_id, gerakan_id: g.gerakan_id, mulai: mulai, durasi_detik: d, respons: p.respons, catatan: U.teks(p.catatan, 500) };
  if (lama) { if (u.peran !== 'pemilik' && lama.dicatat_oleh !== u.user_id) throw galat_('FORBIDDEN', 'Anda hanya dapat mengubah catatan milik sendiri.'); db_().ubah('LogSesi', id, isi); return { log_id: id, baru: false }; }   // kiriman ulang tidak pernah menggandakan log
  isi.log_id = id; isi.dicatat_oleh = u.user_id; db_().sisip('LogSesi', isi);
  if (p.dari_sesi) MH.env.notif('SESI_SELESAI', u, b, isi, g);
  return { log_id: id, baru: true };
});
aksi_('hapusLog', { tulis: true }, function (u, p) { var l = milik_(u, 'LogSesi', U.id(p.log_id)); if (!l) return true; if (u.peran !== 'pemilik' && l.dicatat_oleh !== u.user_id) throw galat_('FORBIDDEN', 'Anda hanya dapat menghapus catatan milik sendiri.'); db_().hapus('LogSesi', l.log_id); return true; });
aksi_('getLog', { cache: true }, function (u, p) {
  var b = bayi_(u), senin = U.senin(U.tgl(p.mulai)), akhir = U.tambahHari(senin, 6), g = petaGerakan_(), orang = petaOrang_(u);
  var logs = bayiList_('LogSesi', b).filter(function (l) { var t = l.mulai.slice(0, 10); return t >= senin && t <= akhir; }), h = ringkasHari_(logs, g, senin);
  return { senin: senin, hari: h, total: h.reduce(function (n, x) { return n + x.menit; }, 0), hari_aktif: h.filter(function (x) { return x.sesi > 0; }).length, sesi: logs.sort(function (x, y) { return x.mulai < y.mulai ? 1 : -1; }).map(function (l) { return logPublik_(l, g, orang); }) };
});
aksi_('getJadwal', { cache: true }, function (u) {
  return bayiList_('Kontrol', bayi_(u)).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).map(function (k) { return { kontrol_id: k.kontrol_id, tanggal: k.tanggal, pertanyaan: k.pertanyaan, hasil: k.hasil }; });
});
aksi_('simpanKontrol', { tulis: true, peran: 'pemilik' }, function (u, p) { var id = U.id(p.kontrol_id), b = bayi_(u); milik_(u, 'Kontrol', id); simpanBaris_('Kontrol', id, { bayi_id: b.bayi_id, tanggal: U.tgl(p.tanggal), pertanyaan: U.teks(String(p.pertanyaan || '').replace(/\r/g, ''), 1500), hasil: U.teks(p.hasil, 1500) }); return true; });
aksi_('hapusKontrol', { tulis: true, peran: 'pemilik' }, function (u, p) { var k = milik_(u, 'Kontrol', U.id(p.kontrol_id)); if (k) db_().hapus('Kontrol', k.kontrol_id); return true; });

/* ================= FOTO & UKURAN ================= */
var SUDUT = ['atas', 'kiri', 'kanan', 'depan'];
aksi_('getSetFoto', { cache: true }, function (u) {
  bolehFoto_(u); var b = bayi_(u);
  return bayiList_('SetFoto', b).sort(function (a, c) { return a.tanggal + a.dibuat_pada < c.tanggal + c.dibuat_pada ? 1 : -1; }).map(function (s) { return { set_id: s.set_id, tanggal: s.tanggal, catatan: s.catatan, sudut: SUDUT.filter(function (x) { return s['id_file_' + x]; }), v: s.diubah_pada }; });
});
aksi_('getMini', {}, function (u, p) {
  bolehFoto_(u); var minta = (p.set || []).slice(0, 12), ok = {}, h = {};
  minta.forEach(function (id) { if (milik_(u, 'SetFoto', U.id(id))) ok[id] = 1; });
  db_().all('FotoMini').forEach(function (m) { if (ok[m.set_id]) { h[m.set_id] = h[m.set_id] || {}; h[m.set_id][m.sudut] = m.data; } }); return h;
});
aksi_('getFoto', {}, function (u, p) {
  bolehFoto_(u); var s = milik_(u, 'SetFoto', U.id(p.set_id)), f = s && SUDUT.indexOf(p.sudut) >= 0 && s['id_file_' + p.sudut];
  if (!f) throw galat_('NOT_FOUND', 'Foto tidak ditemukan.'); return { data: MH.env.berkas.ambil(f) };
});
aksi_('unggahFoto', { tulis: true, kunciSendiri: true, peran: 'pemilik' }, function (u, p) {
  var id = U.id(p.set_id), b = bayi_(u), tgl = U.tgl(p.tanggal), data = String(p.data || ''), mini = String(p.mini || '');
  if (SUDUT.indexOf(p.sudut) < 0) throw galat_('VALIDATION', 'Sudut foto tidak dikenal.');
  if (data.indexOf('/9j/') !== 0 || data.length > 2000000 || !/^[A-Za-z0-9+\/=]+$/.test(data)) throw galat_('VALIDATION', 'Foto harus JPEG dan maksimal 1,5 MB.');
  if (mini.indexOf('/9j/') !== 0 || mini.length > 45000 || !/^[A-Za-z0-9+\/=]+$/.test(mini)) throw galat_('VALIDATION', 'Gambar kecil tidak valid.');
  milik_(u, 'SetFoto', id);
  var file = MH.env.berkas.simpan(b.bayi_id, tgl + '_' + p.sudut + '.jpg', data), lama = '';      // Drive ditulis di luar kunci
  try {
    MH.env.kunci(function () {
      var s = db_().get('SetFoto', id), k = {}; k['id_file_' + p.sudut] = file; k.catatan = U.teks(p.catatan, 500) || (s ? s.catatan : '');
      if (s) lama = s['id_file_' + p.sudut]; else { k.bayi_id = b.bayi_id; k.tanggal = tgl; }
      simpanBaris_('SetFoto', id, k); simpanBaris_('FotoMini', id + '_' + p.sudut, { set_id: id, sudut: p.sudut, data: mini });
    });
  } catch (e) { MH.env.berkas.hapus(file); throw e; }
  if (lama) MH.env.berkas.hapus(lama); return true;
});
aksi_('hapusFoto', { tulis: true, peran: 'pemilik' }, function (u, p) {
  var s = milik_(u, 'SetFoto', U.id(p.set_id)); if (!s) return true;
  SUDUT.forEach(function (x) { if (s['id_file_' + x]) MH.env.berkas.hapus(s['id_file_' + x]); if (db_().get('FotoMini', s.set_id + '_' + x)) db_().hapus('FotoMini', s.set_id + '_' + x); });
  var sid = s.set_id; db_().hapus('SetFoto', sid); audit_(u, 'hapusFoto', sid); return true;
});
aksi_('getUkuran', { cache: true }, function (u) { bolehFoto_(u); return bayiList_('Ukuran', bayi_(u)).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).map(function (x) { return { ukuran_id: x.ukuran_id, tanggal: x.tanggal, cm: x.lingkar_kepala_cm, pengukur: x.pengukur, catatan: x.catatan }; }); });
aksi_('simpanUkuran', { tulis: true, peran: 'pemilik' }, function (u, p) {
  var b = bayi_(u), id = U.id(p.ukuran_id), cm = Math.round(Number(String(p.cm).replace(',', '.')) * 10) / 10; milik_(u, 'Ukuran', id);
  if (!(cm >= 20 && cm <= 65)) throw galat_('VALIDATION', 'Lingkar kepala harus antara 20 dan 65 cm.', { cm: 'Periksa angkanya.' });
  simpanBaris_('Ukuran', id, { bayi_id: b.bayi_id, tanggal: U.tgl(p.tanggal), lingkar_kepala_cm: cm, pengukur: p.pengukur === 'nakes' ? 'nakes' : 'orangtua', catatan: U.teks(p.catatan, 300) }); return true;
});
aksi_('hapusUkuran', { tulis: true, peran: 'pemilik' }, function (u, p) { var x = milik_(u, 'Ukuran', U.id(p.ukuran_id)); if (x) db_().hapus('Ukuran', x.ukuran_id); return true; });

/* ================= KONTEN ================= */
aksi_('getKonten', { cache: true }, function (u) {
  var semua = u.pengelola === 'YA', pilih = function (t) { return db_().all(t).filter(function (r) { return semua || r.status === 'Terbit'; }).sort(function (a, b) { return a.urutan - b.urutan; }).map(function (r) { var o = {}; SKEMA[t].kolom.forEach(function (k) { if (k !== 'dibuat_pada' && k !== 'diubah_pada') o[k] = r[k]; }); return o; }); };
  return { gerakan: pilih('Gerakan').map(function (g) { g.langkah = U.json(g.langkah, []); g.larangan = U.json(g.larangan, []); return g; }), audio: pilih('Audio'), artikel: pilih('Artikel').map(function (a) { a.isi = U.json(a.isi, []); return a; }) };
});
function daftarTeks_(v) { return (Array.isArray(v) ? v : String(v || '').split('\n')).map(function (x) { return U.teks(x, 400); }).filter(Boolean).slice(0, 12); }
aksi_('simpanKonten', { tulis: true, peran: 'pengelola' }, function (u, p) {
  var t = { gerakan: 'Gerakan', audio: 'Audio', artikel: 'Artikel' }[p.jenis], d = p.data || {}, f = {}; if (!t) throw galat_('VALIDATION', 'Jenis konten tidak dikenal.');
  var id = U.id(d.id || MH.env.uuid()), lama = db_().get(t, id), terbit = d.status === 'Terbit', o = { judul: U.teks(d.judul, 80), status: terbit ? 'Terbit' : 'Draf', urutan: lama ? lama.urutan : db_().all(t).length + 1 };
  if (!o.judul) f.judul = 'Wajib diisi.';
  if (t !== 'Audio') {                                                          // K-9: tanpa sumber tidak dapat diterbitkan
    o.nama_sumber = U.teks(d.nama_sumber, 120); o.url_sumber = U.teks(d.url_sumber, 500); o.tgl_cek = U.teks(d.tgl_cek, 10);
    if (o.url_sumber) { try { U.url(o.url_sumber); } catch (e) { f.url_sumber = 'Tautan harus diawali https://'; } }
    if (terbit && !o.url_sumber) f.url_sumber = 'Sumber wajib diisi sebelum diterbitkan.';
    if (terbit && !/^\d{4}-\d{2}-\d{2}$/.test(o.tgl_cek)) f.tgl_cek = 'Tanggal dicek wajib diisi sebelum diterbitkan.';
  }
  if (t === 'Gerakan') {
    o.kategori = ['tummy', 'main', 'gendong'].indexOf(d.kategori) < 0 ? 'tummy' : d.kategori; o.usia_min_minggu = Math.max(0, Math.round(Number(d.usia_min_minggu) || 0)); o.usia_max_minggu = Math.min(104, Math.round(Number(d.usia_max_minggu) || 52)); o.durasi_detik = Math.min(1800, Math.max(30, Math.round(Number(d.durasi_detik) || 180)));
    o.langkah = JSON.stringify(daftarTeks_(d.langkah)); o.larangan = JSON.stringify(daftarTeks_(d.larangan)); o.audio_id = U.teks(d.audio_id, 64); o.url_media = lama ? lama.url_media : '';
    if (o.langkah === '[]') f.langkah = 'Isi minimal satu langkah.';
  } else if (t === 'Audio') {
    o.jenis = U.teks(d.jenis, 40); o.url = U.teks(d.url, 300); o.volume_maks = Math.min(1, Math.max(0.1, Number(d.volume_maks) || 0.7)); o.lisensi = U.teks(d.lisensi, 200);
    if (!/^(synth:[a-z]+|\.?\/?audio\/[\w.-]+|https:\/\/[^\s"'<>]+)$/.test(o.url)) f.url = 'Isi audio/nama.mp3 atau tautan https://'; if (terbit && !o.lisensi) f.lisensi = 'Lisensi wajib diisi sebelum diterbitkan.';
  } else {
    o.menit_baca = Math.min(20, Math.max(1, Math.round(Number(d.menit_baca) || 2))); var isi = [];
    (Array.isArray(d.isi) ? d.isi : []).slice(0, 40).forEach(function (x) { if (x && (x[0] === 'p' || x[0] === 'h')) { var s = U.teks(x[1], 1500); if (s) isi.push([x[0], s]); } else if (x && (x[0] === 'do' || x[0] === 'dont')) { var l = daftarTeks_(x[1]); if (l.length) isi.push([x[0], l]); } });
    o.isi = JSON.stringify(isi); if (!isi.length) f.isi = 'Isi artikel wajib diisi.';
  }
  if (Object.keys(f).length) throw galat_('VALIDATION', f.url_sumber || f.tgl_cek || 'Periksa kembali isian yang ditandai.', f);
  simpanBaris_(t, id, o); audit_(u, 'simpanKonten', t + ':' + id); return { id: id };
});

/* ================= NOTIFIKASI ================= */
var NOTIF_BAWAAN = { SESI_SELESAI: true, PENGINGAT_LATIHAN: true, PENGINGAT_FOTO: true, PENGINGAT_KONTROL: true, jam: '17:00' };
function notifKel_(kid) { var s = setelan_(kid + ':NOTIF', {}), o = {}; Object.keys(NOTIF_BAWAAN).forEach(function (k) { o[k] = s[k] === undefined ? NOTIF_BAWAAN[k] : s[k]; }); return o; }
aksi_('getNotif', {}, function (u) {
  var r = kel_(u, 'AntrianNotif').slice(-15).reverse().map(function (a) { return { waktu: a.dibuat_pada, kanal: a.kanal, nama: a.nama_penerima, event: a.event, status: a.status, respon: a.status === 'Gagal' ? a.respon : '' }; });
  return { atur: notifKel_(u.keluarga_id), token: u.pengelola === 'YA' ? MH.env.rahasia.lihat('FONNTE_TOKEN') : { ada: MH.env.rahasia.lihat('FONNTE_TOKEN').ada }, riwayat: u.peran === 'pemilik' ? r : [] };
});
aksi_('simpanNotif', { tulis: true, peran: 'pemilik' }, function (u, p) {
  var o = {}; ['SESI_SELESAI', 'PENGINGAT_LATIHAN', 'PENGINGAT_FOTO', 'PENGINGAT_KONTROL'].forEach(function (k) { o[k] = !!p[k]; }); o.jam = /^([01]\d|2[0-3]):[0-5]\d$/.test(p.jam) ? p.jam : '17:00';
  simpanBaris_('Pengaturan', u.keluarga_id + ':NOTIF', { nilai: JSON.stringify(o) }); return o;
});
aksi_('simpanRahasia', { tulis: true, peran: 'pengelola' }, function (u, p) {
  if (p.kunci !== 'FONNTE_TOKEN') throw galat_('FORBIDDEN', 'Kunci tidak diizinkan.');                    // allowlist (R5)
  var v = String(p.nilai || '').trim(); if (v && v !== '__HAPUS__' && !/^[\w@#!$%^&*.+-]{8,100}$/.test(v)) throw galat_('VALIDATION', 'Format token tidak valid.', { nilai: 'Salin ulang token dari Fonnte.' });
  if (v) { MH.env.rahasia.simpan('FONNTE_TOKEN', v === '__HAPUS__' ? '' : v); audit_(u, 'simpanRahasia', 'FONNTE_TOKEN'); } return MH.env.rahasia.lihat('FONNTE_TOKEN');
});
aksi_('tesNotif', { tulis: true }, function (u) { if (!u.no_wa) throw galat_('VALIDATION', 'Simpan nomor WhatsApp Anda dulu.'); if (!MH.env.rahasia.lihat('FONNTE_TOKEN').ada) throw galat_('VALIDATION', 'Token Fonnte belum diisi oleh pengelola.'); MH.env.batas.cek('tes_' + u.user_id); MH.env.batas.gagal('tes_' + u.user_id); MH.env.antre({ keluarga_id: u.keluarga_id, kanal: 'WA', tujuan: u.no_wa, nama_penerima: u.nama, subjek: '', pesan: 'Halo ' + u.nama + ', notifikasi MyHead sudah aktif. 🌱', event: 'TES', ref_id: '' }); return true; });
aksi_('kurasNotif', { tulis: true, kunciSendiri: true }, function () { return MH.env.kuras(); });

/* ================= LAPORAN, EKSPOR, HAPUS ================= */
aksi_('getLaporan', {}, function (u, p) {
  bolehFoto_(u); var b = bayi_(u), a = U.tgl(p.dari), z = U.tgl(p.sampai), g = petaGerakan_(), dalam = function (t) { return t >= a && t <= z; }; if (a > z || U.selisih(a, z) > 366) throw galat_('VALIDATION', 'Rentang tanggal tidak valid.');
  var per = {}, resp = { tenang: 0, biasa: 0, rewel: 0 }, aktif = {}, tummy = 0, n = 0;
  bayiList_('LogSesi', b).forEach(function (l) { if (!dalam(l.mulai.slice(0, 10))) return; var x = per[l.gerakan_id] = per[l.gerakan_id] || { judul: (g[l.gerakan_id] || {}).judul || 'Latihan', sesi: 0, detik: 0 }; x.sesi++; x.detik += l.durasi_detik; resp[l.respons]++; aktif[l.mulai.slice(0, 10)] = 1; n++; if ((g[l.gerakan_id] || {}).kategori === 'tummy') tummy += l.durasi_detik; });
  var sets = bayiList_('SetFoto', b).filter(function (s) { return dalam(s.tanggal); }).sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : 1; }).map(function (s) { return { set_id: s.set_id, tanggal: s.tanggal, sudut: SUDUT.filter(function (x) { return s['id_file_' + x]; }) }; });
  var ini = MH.env.hari(), kon = bayiList_('Kontrol', b).filter(function (k) { return k.pertanyaan; }).sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : 1; }), k = kon.filter(function (x) { return x.tanggal >= ini; })[0] || kon[kon.length - 1];
  return { dari: a, sampai: z, hari: U.selisih(a, z) + 1, sesi: n, hari_aktif: Object.keys(aktif).length, tummy_detik: tummy, target: target_(b, ini), latihan: Object.keys(per).map(function (x) { return per[x]; }).sort(function (x, y) { return y.detik - x.detik; }), respons: resp,
    ukuran: bayiList_('Ukuran', b).filter(function (x) { return dalam(x.tanggal); }).sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : 1; }).map(function (x) { return { tanggal: x.tanggal, cm: x.lingkar_kepala_cm, pengukur: x.pengukur }; }), foto: sets,
    cek: bayiList_('CekRedFlag', b).filter(function (c) { return dalam(c.tanggal); }).sort(function (x, y) { return x.dibuat_pada < y.dibuat_pada ? -1 : 1; }).map(function (c) { return { tanggal: c.tanggal, tingkat: c.tingkat, tanda: U.json(c.jawaban_json, []).map(function (x) { return (RED_FLAG.filter(function (r) { return r.kode === x; })[0] || {}).teks; }) }; }), pertanyaan: k ? k.pertanyaan : '' };
});
aksi_('eksporData', { peran: 'pemilik' }, function (u) {
  var b = bayi_(u, false), o = { aplikasi: 'MyHead', diekspor: MH.env.now(), pengguna: kel_(u, 'Users').map(publikUser_), bayi: b };
  if (b) ['Target', 'LogSesi', 'ChecklistHarian', 'SetFoto', 'Ukuran', 'CekRedFlag', 'Kontrol'].forEach(function (t) { o[t] = bayiList_(t, b).map(function (r) { var c = {}; SKEMA[t].kolom.forEach(function (k) { if (k.indexOf('id_file_') !== 0) c[k] = r[k]; }); return c; }); }); return o;
});
aksi_('hapusData', { tulis: true, peran: 'pemilik' }, function (u, p) {
  if (p.ketik !== 'HAPUS') throw galat_('VALIDATION', 'Ketik HAPUS untuk melanjutkan.', { ketik: 'Ketik HAPUS.' });
  MH.env.batas.cek('masuk_' + u.email); if (!MH.env.sama(MH.env.hash(p.sandi || '', u.salt), u.hash_sandi)) { MH.env.batas.gagal('masuk_' + u.email); throw galat_('VALIDATION', 'Kata sandi salah.', { sandi: 'Kata sandi salah.' }); }
  kel_(u, 'Bayi').forEach(function (b) {
    bayiList_('SetFoto', b).forEach(function (s) { SUDUT.forEach(function (x) { if (s['id_file_' + x]) MH.env.berkas.hapus(s['id_file_' + x]); if (db_().get('FotoMini', s.set_id + '_' + x)) db_().hapus('FotoMini', s.set_id + '_' + x); }); });
    ['Target', 'LogSesi', 'ChecklistHarian', 'SetFoto', 'Ukuran', 'CekRedFlag', 'Kontrol'].forEach(function (t) { bayiList_(t, b).forEach(function (r) { db_().hapus(t, r[SKEMA[t].pk]); }); }); db_().hapus('Bayi', b.bayi_id);
  });
  kel_(u, 'AntrianNotif').forEach(function (a) { db_().hapus('AntrianNotif', a.antrian_id); }); kel_(u, 'Undangan').forEach(function (a) { db_().hapus('Undangan', a.kode_hash); });
  kel_(u, 'Users').forEach(function (x) { if (x.peran !== 'pemilik') { db_().all('Persetujuan').forEach(function (s) { if (s.user_id === x.user_id) db_().hapus('Persetujuan', s.persetujuan_id); }); db_().hapus('Users', x.user_id); } });
  MH.env.hapusCadangan(); audit_(u, 'hapusData', u.keluarga_id); return true;
});

/* ================= CADANGAN & MIGRASI ================= */
aksi_('getCadangan', { peran: 'pengelola' }, function () { return MH.env.cadangan.daftar(); });
aksi_('buatCadangan', { tulis: true, kunciSendiri: true, peran: 'pengelola' }, function (u) { return MH.env.cadangan.buat(); });
aksi_('pindaiMigrasi', { peran: 'pengelola' }, function (u, p) { return MH.env.migrasi(u, U.teks(p.sumber, 300), true); });
aksi_('jalankanMigrasi', { tulis: true, peran: 'pengelola' }, function (u, p) { audit_(u, 'jalankanMigrasi', ''); return MH.env.migrasi(u, U.teks(p.sumber, 300), false); });
