/* inti.js — pembantu, sesi, API, lapisan data (cache instan), antrean offline. */
var CFG = window.APP_CONFIG || {}, VERSI = '1.0.1';
/* Ambil URL /exec dari teks apa pun, sehingga spasi atau kelebihan tempel tidak merusak aplikasi */
function cariUrl(t) { var m = String(t || '').match(/https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec/); return m ? m[0] : ''; }
CFG.GAS_URL = cariUrl(CFG.GAS_URL) || CFG.GAS_URL || '';
var DEMO = !!window.APP_CONFIG && !cariUrl(CFG.GAS_URL) && !/^http:\/\/localhost/.test(CFG.GAS_URL || '') || /[?&]demo/.test(location.search);
var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function H(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function I(n, k) { return '<svg class="i ' + (k || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function uid() { return crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12); }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function nol(n) { return ('0' + n).slice(-2); }

/* ---------- tanggal (lokal perangkat) ---------- */
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], BLN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var Tgl = {
  kini: function () { var d = new Date(); return d.getFullYear() + '-' + nol(d.getMonth() + 1) + '-' + nol(d.getDate()); },
  waktu: function (ms) { var d = new Date(ms || Date.now()); return d.getFullYear() + '-' + nol(d.getMonth() + 1) + '-' + nol(d.getDate()) + 'T' + nol(d.getHours()) + ':' + nol(d.getMinutes()); },
  tambah: function (t, n) { var d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
  selisih: function (a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); },
  senin: function (t) { return Tgl.tambah(t, -((new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7)); },
  baca: function (t, p) { var a = String(t).slice(0, 10).split('-'); return +a[2] + ' ' + (p ? BLN_P : BLN)[+a[1] - 1] + ' ' + a[0]; },
  relatif: function (t) { var n = Tgl.selisih(Tgl.kini(), t); return n === 0 ? 'hari ini' : n === 1 ? 'besok' : n === -1 ? 'kemarin' : n < 0 ? 'sudah waktunya' : n <= 7 ? n + ' hari lagi' : Tgl.baca(t); },
  usia: function (lahir, pada) { var a = lahir.split('-'), b = (pada || Tgl.kini()).split('-'), m = (b[0] - a[0]) * 12 + (b[1] - a[1]) - (+b[2] < +a[2] ? 1 : 0); if (m < 1) return Math.max(0, Math.floor(Tgl.selisih(lahir, pada || Tgl.kini()) / 7)) + ' minggu'; return m < 24 ? m + ' bulan' : Math.floor(m / 12) + ' tahun'; },
  minggu: function (lahir) { return Math.floor(Tgl.selisih(lahir, Tgl.kini()) / 7); }
};
function menit(d) { return d < 60 ? d + ' dtk' : Math.round(d / 60) + ' mnt'; }

/* ---------- umpan balik ---------- */
var Muat = { n: 0, mulai: function () { this.n++; var b = $('#bilah'); if (this.n === 1) { clearTimeout(this.t); this.t = setTimeout(function () { b.className = 'on'; }, 250); } }, selesai: function () { if (--this.n > 0) return; this.n = 0; clearTimeout(this.t); var b = $('#bilah'); if (b.className === 'on') { b.className = 'on akhir'; setTimeout(function () { b.className = ''; }, 250); } } };
var tToast; function toast(p, jenis) { var e = $('#toast'); e.innerHTML = '<div class="' + (jenis || '') + '">' + I(jenis === 'galat' ? 'error' : jenis === 'info' ? 'info' : 'check_circle') + '<span>' + H(p) + '</span></div>'; clearTimeout(tToast); tToast = setTimeout(function () { e.innerHTML = ''; }, jenis === 'galat' ? 5000 : 2600); }
var Lembar = {
  buka: function (html, o) { o = o || {}; this.tutup(true); this.asal = document.activeElement; this.saatTutup = o.tutup; $('#lapis').innerHTML = '<div class="tirai"' + (o.kunci ? '' : ' data-tirai') + '><div class="lembar" role="dialog" aria-modal="true" tabindex="-1">' + html + '</div></div>'; var l = $('.lembar'), h = $('h2', l); if (h) { h.id = 'jl'; l.setAttribute('aria-labelledby', 'jl'); } l.focus({ preventScroll: true }); return l; },
  tutup: function (diam) { if (!$('#lapis').innerHTML) return; $('#lapis').innerHTML = ''; var f = this.saatTutup; this.saatTutup = null; if (!diam && f) f(); if (this.asal && this.asal.isConnected) this.asal.focus({ preventScroll: true }); },
  ada: function () { return !!$('#lapis').innerHTML; },
  tanya: function (judul, isi, tombol, bahaya) { return new Promise(function (ok) { var l = Lembar.buka('<h2>' + H(judul) + '</h2><p>' + H(isi) + '</p><div class="dua"><button class="t garis" data-t="0">Batal</button><button class="t ' + (bahaya ? 'merah' : '') + '" data-t="1">' + H(tombol) + '</button></div>', { tutup: function () { ok(false); } }); l.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; Lembar.saatTutup = null; Lembar.tutup(); ok(b.dataset.t === '1'); }); }); }
};

/* ---------- penyimpanan: "ingat saya" → bertahan di perangkat; tidak → hilang saat tab ditutup. Foto tidak pernah disimpan. ---------- */
var Simpan = {
  toko: function () { try { return localStorage.getItem('mh_ingat') === '1' ? localStorage : sessionStorage; } catch (e) { return null; } },
  ambil: function (k, d) { try { var v = this.toko().getItem('mh_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  taruh: function (k, v) { try { this.toko().setItem('mh_' + k, JSON.stringify(v)); } catch (e) { } },
  bersih: function () { [localStorage, sessionStorage].forEach(function (s) { try { Object.keys(s).forEach(function (k) { if (k.indexOf('mh_') === 0 && k !== 'mh_tema' && k !== 'mh_volume') s.removeItem(k); }); } catch (e) { } }); }
};
function pref(k, v) { try { if (v === undefined) return localStorage.getItem('mh_' + k); localStorage.setItem('mh_' + k, v); } catch (e) { return null; } }

/* ---------- API ---------- */
var BACA = {}; 'getBoot getHariIni getLog getJadwal getSetFoto getMini getFoto getUkuran getKonten getKeluarga getNotif getLaporan eksporData getCadangan pindaiMigrasi'.split(' ').forEach(function (a) { BACA[a] = 1; });
function ApiError(c, m, f) { this.code = c || 'SERVER'; this.message = m || 'Terjadi kesalahan.'; this.fields = f || null; } ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false,
  panggil: function (aksi, p, o) {
    o = o || {}; var self = this, req = { action: aksi, token: this.token, payload: Object.assign({}, p) }; if (o.sesudah) req.payload._sesudah = o.sesudah; if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai(); if (res.tokenBaru) { self.token = res.tokenBaru; Simpan.taruh('token', res.tokenBaru); } if (res.nq > 0) kuras();
      if (!res.ok) { var er = res.error || {}; if (er.code === 'AUTH_REQUIRED' && self.token) Sesi.berakhir(er.message); throw new ApiError(er.code, er.message, er.fields); }
      if (!BACA[aksi] && aksi !== 'batch' && aksi !== 'kurasNotif') Data.setelahTulis(o.sesudah, res.sesudah, aksi); return o.lengkap ? res : res.data;
    }, function (e) { if (!o.diam) Muat.selesai(); throw e; });
  },
  _kirim: function (req, o, coba) {
    var self = this; if (DEMO) return Demo.post(req);
    var c = new AbortController(), batas = setTimeout(function () { c.abort(); }, o.batas || 45000), ulang = BACA[req.action] || req.action === 'batch' || o.ulang;
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: c.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { clearTimeout(batas); try { return JSON.parse(t); } catch (e) { throw new ApiError('KONFIG', 'Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) { self.jaringan(false); if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 3) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); }); return res; }, function (e) {
        clearTimeout(batas); if (e.code === 'KONFIG') throw e; if (ulang && coba < 1 && navigator.onLine !== false) return jeda(700).then(function () { return self._kirim(req, o, coba + 1); });
        self.jaringan(true); throw new ApiError('JARINGAN', e && e.name === 'AbortError' ? 'Server lama merespons. Coba lagi.' : 'Tidak dapat terhubung. Periksa internet Anda.');
      });
  },
  jaringan: function (putus) { if (this.putus !== putus) { this.putus = putus; if (window.Rangka) Rangka.strip(); } },
  hangatkan: function () { if (DEMO) return; try { var t = +sessionStorage.getItem('hangat') || 0; if (Date.now() - t < 24e4) return; sessionStorage.setItem('hangat', Date.now()); fetch(CFG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
};
var kuras = debounce(function () { API.panggil('kurasNotif', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------- data: tampil seketika dari cache, segarkan di latar, gabung menjadi satu panggilan ---------- */
function hash(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var TAK_SIMPAN = { getMini: 1, getFoto: 1, getLaporan: 1, getNotif: 1, getKeluarga: 1, getCadangan: 1 };
var Data = {
  c: {}, jalan: {}, epoch: 0, antre: null, SEGAR: 30000,
  k: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ada: function (a, p) { var e = this.c[this.k(a, p)]; return e && !e.tulis ? e : null; },
  ambil: function (a, p, o) { o = o || {}; var k = this.k(a, p), e = this.c[k]; if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > (a === 'getMini' ? 36e5 : this.SEGAR)) this._net(a, p, k, true); return Promise.resolve(e.d); } var j = this._net(a, p, k, false); return e ? j.catch(function (x) { if (x.code === 'JARINGAN') return e.d; throw x; }) : j; },
  _net: function (a, p, k, latar) {
    var self = this, ep = this.epoch, jk = k + '#' + ep; if (this.jalan[jk]) return this.jalan[jk];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.jalan[jk]; if (ep !== self.epoch) { if (latar) return d; return self.ambil(a, p); }
      var l = self.c[k], h = hash(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpan(); if (latar && l && l.h !== h && window.Router) Router.segarkanDiam(); return d;
    }, function (e) { delete self.jalan[jk]; if (latar) return null; throw e; });
    return (this.jalan[jk] = pr);
  },
  _antre: function (a, p, diam) { var self = this; return new Promise(function (ok, no) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirim(); }, 0); } self.antre.push({ a: a, p: p || {}, ok: ok, no: no, diam: diam }); }); },
  _kirim: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) (function (b) {
      if (b.length === 1) return void API.panggil(b[0].a, b[0].p, { diam: b[0].diam }).then(b[0].ok, b[0].no);
      API.panggil('batch', { calls: b.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: b.every(function (j) { return j.diam; }) }).then(function (r) { b.forEach(function (j, i) { var x = r[i] || {}; if (x.tokenBaru) { API.token = x.tokenBaru; Simpan.taruh('token', x.tokenBaru); } if (x.ok) j.ok(x.data); else { var e = x.error || {}; if (e.code === 'AUTH_REQUIRED') Sesi.berakhir(e.message); j.no(new ApiError(e.code, e.message, e.fields)); } }); }, function (e) { b.forEach(function (j) { j.no(e); }); });
    })(q.splice(0, 10));
  },
  /* Setelah menulis: data yang terdampak wajib diambil baru; sisanya cukup disegarkan di latar */
  setelahTulis: function (minta, hasil, aksi) {
    this.epoch++; var c = this.c, self = this, log = /^(simpanLog|simpanChecklist|hapusLog)$/.test(aksi || '');
    Object.keys(c).forEach(function (k) { var a = k.split('|')[0]; if (a === 'getMini' || a === 'getFoto' || (a === 'getKonten' && aksi !== 'simpanKonten')) return; if (log && !/^(getHariIni|getLog|getLaporan)$/.test(a)) c[k].basi = true; else c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.k(q[0], q[1])] = { d: r.data, t: Date.now(), h: hash(r.data) }; });
    this.simpan(); clearTimeout(this.ts); this.ts = setTimeout(function () { if (API.token && Sesi.sisa && Sesi.boot && !Sesi.langkah() && !Tunda.q.length && !Foto.antre.length) Sesi.sisa(); }, 400);
  },
  taruh: function (a, p, d) { this.c[this.k(a, p)] = { d: d, t: Date.now(), h: hash(d) }; this.simpan(); },
  prefetch: function (l) { var self = this; l.forEach(function (x) { var k = self.k(x[0], x[1]), e = self.c[k]; if (!e || e.tulis) self._net(x[0], x[1] || {}, k, true); }); },
  simpan: debounce(function () { if (!API.token) return; var o = {}; Object.keys(Data.c).filter(function (k) { return !TAK_SIMPAN[k.split('|')[0]]; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 24).forEach(function (k) { o[k] = Data.c[k]; }); Simpan.taruh('data', o); }, 500),
  pulihkan: function () { var o = Simpan.ambil('data', {}); Object.keys(o).forEach(function (k) { o[k].basi = true; delete o[k].tulis; Data.c[k] = o[k]; }); },
  kosong: function () { this.c = {}; this.jalan = {}; this.epoch++; }
};
function Q(a, p, o) { return Data.ambil(a, p, o).then(function (d) { return Tunda.tindih(a, p, d); }); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------- antrean lokal: log & checklist tersimpan seketika, dikirim di latar, aman saat offline (JL-6) ---------- */
var Tunda = {
  q: [], sibuk: false,
  muat: function () { this.q = Simpan.ambil('tunda', []); },
  tambah: function (a, p) { if (a === 'simpanChecklist') this.q = this.q.filter(function (x, i) { return !(x.a === a && x.p.item === p.item && x.p.tanggal === p.tanggal && !(i === 0 && Tunda.sibuk)); }); this.q.push({ a: a, p: p }); Simpan.taruh('tunda', this.q); if (window.Router) Router.segarkanDiam(true); this.kirim(); },
  kirim: function () {
    var self = this; if (this.sibuk || !this.q.length || !API.token) return; this.sibuk = true; var x = this.q[0], akhir = this.q.length === 1;
    T(x.a, x.p, { diam: true, ulang: true, sesudah: akhir ? [['getHariIni', { tanggal: Tgl.kini() }], ['getLog', { mulai: Tgl.senin(x.p.mulai ? x.p.mulai.slice(0, 10) : Tgl.kini()) }]] : undefined }).then(function () { self.q.shift(); lanjut(0); }, function (e) {
      if (e.code === 'JARINGAN' || e.code === 'SERVER_BUSY' || e.code === 'SERVER') { x.n = (x.n || 0) + (e.code === 'SERVER' ? 1 : 0); if (x.n < 5) { self.sibuk = false; Rangka.strip(); setTimeout(function () { self.kirim(); }, 20000); return; } }
      if (e.code === 'AUTH_REQUIRED') { self.sibuk = false; return; }
      self.q.shift(); toast('Catatan tidak tersimpan: ' + e.message, 'galat'); lanjut(0);
    });
    function lanjut() { Simpan.taruh('tunda', self.q); self.sibuk = false; Rangka.strip(); if (self.q.length) self.kirim(); else Router.segarkanDiam(); }
  },
  tindih: function (a, p, d) {
    if (!this.q.length || !d || (a !== 'getHariIni' && a !== 'getLog')) return d; d = JSON.parse(JSON.stringify(d)); var g = Konten.peta(), kini = a === 'getHariIni', senin = kini ? Tgl.senin(d.tanggal) : d.senin, hari = kini ? d.minggu : d.hari;
    this.q.forEach(function (x) {
      if (x.a === 'simpanLog') {
        var l = x.p, t = l.mulai.slice(0, 10), n = Tgl.selisih(senin, t), m = g[l.gerakan_id] || {}; if (n < 0 || n > 6 || d.sesi.some(function (s) { return s.log_id === l.log_id; })) return; hari[n].sesi++; if (m.kategori === 'tummy') { hari[n].menit += Math.round(l.durasi_detik / 60); if (!kini) d.total += Math.round(l.durasi_detik / 60); }
        if (!kini || t === d.tanggal) { d.sesi.push({ log_id: l.log_id, gerakan_id: l.gerakan_id, judul: m.judul || 'Latihan', kategori: m.kategori, mulai: l.mulai, durasi_detik: l.durasi_detik, respons: l.respons, catatan: l.catatan, oleh: Sesi.me.nama, oleh_id: Sesi.me.user_id, tunda: true }); d.sesi.sort(function (q, w) { return q.mulai < w.mulai ? 1 : -1; }); }
        if (kini && t === d.tanggal) { d.pernah = true; if (m.kategori === 'tummy') { d.detik += l.durasi_detik; d.menit = Math.round(d.detik / 60); var it = l.mulai.slice(11, 13) < '12' ? 'tengkurap_pagi' : 'tengkurap_sore'; d.checklist.forEach(function (c) { if (c.item === it) c.selesai = c.oto = true; }); } }
      } else if (x.a === 'simpanChecklist' && kini && x.p.tanggal === d.tanggal) d.checklist.forEach(function (c) { if (c.item === x.p.item) c.selesai = c.oto || x.p.selesai; });
    }); d.hari_aktif = hari.filter(function (h) { return h.sesi > 0; }).length; return d;
  }
};
var Konten = { d: function () { var e = Data.c[Data.k('getKonten')]; return e ? e.d : { gerakan: [], audio: [], artikel: [] }; }, peta: function () { var m = {}; this.d().gerakan.forEach(function (g) { m[g.gerakan_id] = g; }); return m; }, audio: function (id) { return this.d().audio.filter(function (a) { return a.audio_id === id; })[0]; } };

/* ---------- sesi ---------- */
var Sesi = {
  boot: null, me: {},
  daftarAwal: function () { var h = Tgl.kini(); return [['getBoot', { tanggal: h }], ['getHariIni', { tanggal: h }], ['getKonten', {}], ['getLog', { mulai: Tgl.senin(h) }], ['getJadwal', {}]]; },
  masuk: function (aksi, p, ingat) {
    this.bersih(); var minta = this.daftarAwal(), self = this; return T(aksi, p, { lengkap: true, sesudah: minta }).then(function (r) { pref('ingat', ingat ? '1' : '0'); API.token = r.data.token; Simpan.taruh('token', API.token); var b = r.sesudah && r.sesudah[0]; if (b && b.ok) { self.pasang(b.data); return; } return self.segarkan(); });
  },
  pasang: function (b) { this.boot = b; this.me = b.me; Simpan.taruh('boot', b); },
  segarkan: function (diam) { var self = this; return API.panggil('getBoot', { tanggal: Tgl.kini() }, { diam: diam }).then(function (b) { var beda = hash(b) !== hash(self.boot || 0); self.pasang(b); return beda; }); },
  pulih: function () { API.token = Simpan.ambil('token', ''); var b = Simpan.ambil('boot', null); if (!API.token) return false; Tunda.muat(); if (b) { this.pasang(b); Data.pulihkan(); } return true; },
  bersih: function () { API.token = ''; this.boot = null; this.me = {}; Data.kosong(); Tunda.q = []; Simpan.bersih(); if (window.Suara) Suara.henti(true); if (window.Latihan) Latihan.s = null; },
  berakhir: function (m) { if (!API.token) return; this.bersih(); toast(m || 'Sesi berakhir. Silakan masuk kembali.', 'info'); Lembar.tutup(true); location.hash = '#/masuk'; Router.tampil(); },
  langkah: function () { var b = this.boot; if (!b) return ''; if (!b.setuju) return 'setuju'; if (!b.bayi) return b.me.peran === 'pemilik' ? 'profil' : 'tunggu'; if (!b.cek || !b.cek.ada) return b.me.peran === 'pemilik' ? 'cek' : ''; return ''; }
};
