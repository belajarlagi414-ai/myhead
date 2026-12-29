/* OTOMATIS dari backend/Konten.gs — jangan diubah di sini */
/* Konten.gs — materi awal MyHead. Semua disarikan dari sumber resmi, BELUM ditinjau dokter (K-9, K-10).
   Tidak memuat peregangan pasif, pijat, atau tekanan pada kepala (K-4). */
var SUMBER = {
  aap: ['American Academy of Pediatrics (HealthyChildren.org)', 'https://www.healthychildren.org/ENGLISH/AGES-STAGES/BABY/SLEEP/PAGES/BACK-TO-SLEEP-TUMMY-TO-PLAY.ASPX'],
  nhs: ['NHS (Inggris): Flat head syndrome', 'https://www.nhs.uk/conditions/plagiocephaly-brachycephaly/'],
  scot: ['Pemerintah Skotlandia: Protect your baby\'s natural headshape', 'https://gov.scot/publications/protect-babys-natural-headshape-tummy-time-play-back-sleep/pages/2'],
  cmn: ['Children\'s Minnesota: Back to Sleep, Tummy to Play', 'https://www.childrensmn.org/educationmaterials/childrensmn/article/15886/back-to-sleep-tummy-to-play/'],
  fda: ['Peringatan FDA (AS), dilaporkan NBC News', 'https://www.nbcnews.com/news/amp/rcna55652']
};
var RED_FLAG = [
  { kode: 'ubun_menonjol', tingkat: 'segera', teks: 'Ubun-ubun menonjol' },
  { kode: 'muntah', tingkat: 'segera', teks: 'Muntah berulang atau hijau' },
  { kode: 'kejang', tingkat: 'segera', teks: 'Kejang' },
  { kode: 'lemas', tingkat: 'segera', teks: 'Lemas atau sulit dibangunkan' },
  { kode: 'cedera', tingkat: 'segera', teks: 'Cedera kepala' },
  { kode: 'datar_lahir', tingkat: 'janji', teks: 'Belakang kepala datar sejak lahir' },
  { kode: 'tonjolan', tingkat: 'janji', teks: 'Tonjolan di sambungan tulang kepala' },
  { kode: 'telinga', tingkat: 'janji', teks: 'Telinga di sisi datar lebih ke belakang' },
  { kode: 'menoleh', tingkat: 'bicara', teks: 'Sulit menoleh ke satu sisi, atau otot leher terasa kencang' },
  { kode: 'khawatir', tingkat: 'bicara', teks: 'Khawatir dengan bentuk atau ukuran kepala' },
  { kode: 'perkembangan', tingkat: 'bicara', teks: 'Perkembangan terasa terlambat' },
  { kode: 'tambah_datar', tingkat: 'bicara', teks: 'Bentuk tampak bertambah datar' }
];
var KONTEN_AWAL = {
  tgl_cek: '2026-12-27',
  Audio: [
    ['lullaby', 'Lullaby Lembut', 'lullaby', 'synth:lullaby', 0.8],
    ['hujan', 'Hujan Halus', 'white noise', 'synth:hujan', 0.7],
    ['ombak', 'Ombak Pelan', 'tempo lambat', 'synth:ombak', 0.7],
    ['desau', 'Desau Lembut', 'white noise', 'synth:desau', 0.7]
  ],
  Gerakan: [
    { id: 'dada', judul: 'Tummy time di dada', kategori: 'tummy', usia: [0, 26], durasi: 180, audio: 'lullaby', sumber: 'aap',
      langkah: ['Berbaring telentang di tempat yang nyaman, dan pastikan Anda sendiri tidak mengantuk.', 'Letakkan bayi tengkurap di dada Anda, wajahnya mengarah ke wajah Anda. Pegang badannya dengan mantap.', 'Ajak bicara atau bernyanyi pelan supaya bayi tertarik mengangkat kepala.', 'Berhenti saat bayi lelah atau rewel, lalu gendong dan tenangkan.'],
      larangan: ['Menekan atau mendorong kepala dan leher bayi.', 'Melakukannya saat Anda mengantuk, karena Anda bisa tertidur bersama bayi.', 'Membiarkan bayi tertidur dalam posisi tengkurap.'] },
    { id: 'pangkuan', judul: 'Tummy time di pangkuan', kategori: 'tummy', usia: [0, 17], durasi: 180, audio: 'ombak', sumber: 'cmn',
      langkah: ['Duduk dengan kedua kaki menapak lantai.', 'Baringkan bayi tengkurap melintang di atas kedua paha Anda. Satu tangan menjaga badannya.', 'Pastikan hidung dan mulut bayi bebas, tidak tertutup baju atau paha Anda.', 'Ajak bicara dengan suara lembut, lalu angkat perlahan saat selesai.'],
      larangan: ['Melepas tangan dari badan bayi.', 'Menekan kepala bayi ke bawah.', 'Membiarkan bayi tertidur dalam posisi tengkurap.'] },
    { id: 'matras', judul: 'Tummy time di matras', kategori: 'tummy', usia: [0, 52], durasi: 300, audio: 'hujan', sumber: 'aap',
      langkah: ['Pilih waktu saat bayi segar, misalnya setelah ganti popok atau bangun tidur siang.', 'Gelar matras bermain yang rata di lantai, tanpa bantal di sekitar wajah bayi.', 'Letakkan bayi tengkurap dan duduklah tepat di depannya.', 'Taruh mainan sedikit di luar jangkauan, atau melingkar di sekelilingnya, supaya bayi menjangkau ke berbagai arah.'],
      larangan: ['Melakukannya di kasur empuk, sofa, atau tempat tinggi.', 'Meninggalkan bayi walau sebentar.', 'Memaksa bayi bertahan saat sudah menangis.'] },
    { id: 'mainan', judul: 'Ikuti mainan kiri-kanan', kategori: 'main', usia: [4, 52], durasi: 120, audio: 'desau', sumber: 'nhs',
      langkah: ['Baringkan bayi telentang di matras saat ia terjaga.', 'Tunjukkan mainan atau wajah Anda di depan matanya.', 'Gerakkan pelan ke satu sisi, tunggu bayi menoleh sendiri, lalu pindah ke sisi lain.', 'Pada kesempatan berikutnya, mulai dari sisi yang berbeda.'],
      larangan: ['Memutar kepala bayi dengan tangan.', 'Menggantung mainan bertali di dalam boks tidur.', 'Meneruskan bila bayi tampak lelah atau memalingkan wajah.'] },
    { id: 'gendong', judul: 'Gendong tegak', kategori: 'gendong', usia: [0, 52], durasi: 300, audio: 'lullaby', sumber: 'nhs',
      langkah: ['Angkat bayi dan sandarkan tegak di dada atau bahu Anda.', 'Topang kepala dan lehernya, terutama bila ia belum kuat menegakkan kepala.', 'Berganti sisi bahu setiap kali menggendong.', 'Pastikan wajahnya terlihat dan jalan napasnya bebas.'],
      larangan: ['Membiarkan kepala terkulai tanpa topangan.', 'Menutup wajah bayi dengan kain gendongan.', 'Memakai kursi mobil atau ayunan sebagai pengganti gendongan dalam waktu lama.'] },
    { id: 'sisi', judul: 'Ganti sisi menyusu/menggendong', kategori: 'gendong', usia: [0, 52], durasi: 300, audio: '', sumber: 'nhs',
      langkah: ['Lihat kartu "Sisi gendong" di Beranda untuk sisi hari ini.', 'Mulai menyusui atau memberi botol dari sisi itu, lalu bergantian.', 'Gendong bayi di lengan yang berbeda dari biasanya, selama Anda tetap nyaman dan mantap.'],
      larangan: ['Memaksa posisi yang membuat bayi sulit menyusu.', 'Menahan kepala bayi agar menghadap satu arah.'] }
  ],
  Artikel: [
    { id: 'tidur-aman', judul: 'Tidur aman untuk bayi', menit: 2, sumber: 'aap', isi: [
      ['p', 'Bayi selalu tidur telentang, baik siang maupun malam. Kepala yang tampak datar bukan alasan untuk mengubah posisi ini, karena telentang menurunkan risiko kematian mendadak saat tidur (SIDS).'],
      ['do', ['Baringkan telentang setiap kali tidur.', 'Pakai alas yang keras, rata, dan tidak miring.', 'Kosongkan boks dari bantal, selimut longgar, dan boneka.', 'Jaga ruangan bebas asap rokok.', 'Beri pakaian paling banyak satu lapis lebih tebal dari yang dipakai orang dewasa.']],
      ['h', 'Mengganti arah tanpa mengubah posisi'],
      ['p', 'Bayi tetap telentang. Yang diganti hanya ujung boks tempat kakinya, supaya ia menoleh ke arah yang berbeda saat mencari cahaya atau wajah Anda.'],
      ['dont', ['Memiringkan atau menengkurapkan bayi saat tidur.', 'Memakai bantal penahan atau bantal peyang.', 'Memakai selimut atau pakaian berpemberat.']]] },
    { id: 'tummy-bertahap', judul: 'Tummy time bertahap', menit: 2, sumber: 'aap', isi: [
      ['p', 'Tummy time adalah waktu bermain tengkurap saat bayi terjaga dan diawasi. Kegiatan ini melatih otot dan mengurangi tekanan di bagian belakang kepala.'],
      ['h', 'Berapa lama?'],
      ['do', ['Mulai sejak pulang dari rumah sakit: 2–3 kali sehari, masing-masing 3–5 menit.', 'Tambah pelan-pelan saat bayi mulai menikmatinya.', 'Arahkan ke total 15–30 menit sehari pada usia 7 minggu.']],
      ['h', 'Kalau bayi tidak suka'],
      ['p', 'Wajar bila awalnya rewel. Coba sesi yang lebih singkat, di dada Anda, atau letakkan wajah Anda sejajar dengan matanya. Waktu yang baik adalah setelah ganti popok atau bangun tidur.'],
      ['dont', ['Meninggalkan bayi sendirian saat tengkurap.', 'Meneruskan bila bayi tertidur. Hentikan dan baringkan telentang.']]] },
    { id: 'mengenal-peyang', judul: 'Mengenal kepala peyang', menit: 3, sumber: 'nhs', isi: [
      ['p', 'Tulang kepala bayi masih lunak. Bila sering bersandar di titik yang sama, bagian itu bisa menjadi datar, di satu sisi atau di belakang.'],
      ['p', 'Sebagian besar kasus berkurang dalam 1–2 tahun, seiring kepala tumbuh dan bayi lebih jarang berbaring telentang saat terjaga. Perubahannya pelan, jadi foto mingguan lebih berguna daripada membandingkan setiap hari.'],
      ['do', ['Beri waktu tengkurap yang diawasi pada siang hari.', 'Pindah-pindahkan mainan agar bayi menoleh ke berbagai arah.', 'Ganti sisi saat menyusui dan menggendong.', 'Kurangi waktu di kereta dorong, ayunan, dan kursi mobil di luar perjalanan.']],
      ['h', 'Mengapa tetap perlu diperiksa?'],
      ['p', 'Otot leher yang kencang dapat membuat bayi selalu menoleh ke satu sisi dan mungkin perlu bantuan fisioterapis. Pada kasus yang jarang, bentuk kepala berubah karena sambungan tulang menutup terlalu dini, dan itu perlu penanganan khusus.']] },
    { id: 'bantal-peyang', judul: 'Bahaya bantal peyang', menit: 1, sumber: 'fda', isi: [
      ['p', 'Bantal pembentuk kepala sering dijual dengan janji mencegah atau mengatasi kepala peyang. Badan pengawas obat Amerika Serikat (FDA) menyatakan manfaatnya tidak terbukti dan pemakaiannya dapat meningkatkan risiko sesak napas.'],
      ['dont', ['Memakai bantal peyang, bantal donat, atau penahan kepala saat bayi tidur.', 'Menunda pemeriksaan karena sudah memakai bantal.']],
      ['do', ['Tidurkan bayi telentang di alas keras tanpa bantal.', 'Bicarakan pilihan lain dengan dokter anak.']]] }
  ]
};
function barisKontenAwal() {
  var c = KONTEN_AWAL.tgl_cek, s = function (k) { return SUMBER[k]; };
  return {
    Audio: KONTEN_AWAL.Audio.map(function (a, i) { return { audio_id: a[0], judul: a[1], jenis: a[2], url: a[3], volume_maks: a[4], lisensi: 'Dibuat oleh aplikasi MyHead (bebas dipakai)', status: 'Terbit', urutan: i + 1 }; }),
    Gerakan: KONTEN_AWAL.Gerakan.map(function (g, i) { return { gerakan_id: g.id, judul: g.judul, kategori: g.kategori, usia_min_minggu: g.usia[0], usia_max_minggu: g.usia[1], durasi_detik: g.durasi, langkah: JSON.stringify(g.langkah), larangan: JSON.stringify(g.larangan), url_media: '', audio_id: g.audio, url_sumber: s(g.sumber)[1], nama_sumber: s(g.sumber)[0], tgl_cek: c, status: 'Terbit', urutan: i + 1 }; }),
    Artikel: KONTEN_AWAL.Artikel.map(function (a, i) { return { artikel_id: a.id, judul: a.judul, menit_baca: a.menit, isi: JSON.stringify(a.isi), url_sumber: s(a.sumber)[1], nama_sumber: s(a.sumber)[0], tgl_cek: c, status: 'Terbit', urutan: i + 1 }; })
  };
}
