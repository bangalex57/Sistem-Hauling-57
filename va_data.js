
/* ===================== TAHAP A (4): impor, riwayat impor, ekspor mentah, backup, kelola transaksi ===================== */
const T = 't', N = 'n', D = 'd', H = 'h';
const JENIS_IMPOR = {
  unit: { n: 'Unit', g: 'Master', kolom: [{ k: 'kode', wajib: 1 }, { k: 'nama' }, { k: 'kategori' }, { k: 'merek' }, { k: 'model' }, { k: 'tahun', t: N }, { k: 'plat' }, { k: 'status' }, { k: 'site' }, { k: 'hm_awal', t: N }], contoh: ['DT-01', 'Dump Truck 1', 'Dump Truck', 'Hino', '500', '2020', 'KT1234AB', 'aktif', 'Site A', '0'] },
  karyawan: { n: 'Karyawan', g: 'Master', kolom: [{ k: 'kode' }, { k: 'nama', wajib: 1 }, { k: 'jabatan' }, { k: 'site' }, { k: 'tgl_masuk', t: D }, { k: 'no_hp' }, { k: 'bank' }, { k: 'no_rekening' }], contoh: ['K001', 'Budi Santoso', 'Driver', 'Site A', '01/02/2024', '08123456789', 'BCA', '1234567890'] },
  gaji: { n: 'Gaji karyawan', g: 'Master', kolom: [{ k: 'karyawan', wajib: 1 }, { k: 'gaji_pokok', t: N, wajib: 1 }, { k: 'tarif_makan_per_hari', t: N }], contoh: ['K001', '3000000', '25000'] },
  pelanggan: { n: 'Pelanggan', g: 'Master', kolom: [{ k: 'kode', wajib: 1 }, { k: 'nama', wajib: 1 }, { k: 'npwp' }, { k: 'alamat' }, { k: 'termin_hari', t: N }, { k: 'dasar_tonase' }], contoh: ['P01', 'PT Maju Jaya', '', 'Jl. Contoh 1', '30', 'timbangan'] },
  pemasok: { n: 'Pemasok', g: 'Master', kolom: [{ k: 'kode', wajib: 1 }, { k: 'nama', wajib: 1 }, { k: 'termin_hari', t: N }], contoh: ['S01', 'CV Solar Makmur', '0'] },
  barang: { n: 'Barang gudang', g: 'Master', kolom: [{ k: 'kode', wajib: 1 }, { k: 'nama', wajib: 1 }, { k: 'kategori' }, { k: 'satuan' }, { k: 'stok_min', t: N }], contoh: ['BRG-0001', 'Filter Oli', 'Filter', 'Pcs', '2'] },
  tarif_rute: { n: 'Tarif rute', g: 'Master', kolom: [{ k: 'pelanggan', wajib: 1 }, { k: 'site', wajib: 1 }, { k: 'loading', wajib: 1 }, { k: 'dumping', wajib: 1 }, { k: 'jarak_km', t: N, wajib: 1 }, { k: 'metode' }, { k: 'tarif', t: N, wajib: 1 }, { k: 'premi_jenis' }, { k: 'premi_nilai', t: N }, { k: 'berlaku_mulai', t: D, wajib: 1 }], contoh: ['P01', 'Site A', 'L1', 'D1', '12', 'TON_KM', '1000', 'ritase', '50000', '01/01/2026'] },
  dokumen: { n: 'Dokumen unit/karyawan', g: 'Master', kolom: [{ k: 'tipe', wajib: 1 }, { k: 'pemilik', wajib: 1 }, { k: 'jenis', wajib: 1 }, { k: 'nomor' }, { k: 'berlaku_sampai', t: D, wajib: 1 }, { k: 'keterangan' }], contoh: ['unit', 'DT-01', 'STNK', 'B 1234 XX', '31/12/2026', ''] },
  akun: { n: 'Daftar akun (CoA)', g: 'Master', kolom: [{ k: 'kode', wajib: 1 }, { k: 'nama', wajib: 1 }, { k: 'kelompok', wajib: 1 }, { k: 'sub_kelompok' }, { k: 'saldo_normal', wajib: 1 }], contoh: ['5-1990', 'Beban Contoh', 'Beban', 'Beban Lain', 'debit'] },
  aset: { n: 'Aset tetap', g: 'Master', kolom: [{ k: 'kode', wajib: 1 }, { k: 'nama', wajib: 1 }, { k: 'kategori' }, { k: 'unit' }, { k: 'tgl_perolehan', t: D, wajib: 1 }, { k: 'mulai_susut', t: D }, { k: 'harga', t: N, wajib: 1 }, { k: 'nilai_residu', t: N }, { k: 'umur_bulan', t: N, wajib: 1 }, { k: 'metode' }], contoh: ['AS-001', 'Dump Truck 1', 'Kendaraan', 'DT-01', '01/01/2024', '01/01/2024', '800000000', '100000000', '96', 'garis_lurus'] },
  saldo_kas: { n: 'Saldo awal kas/bank', g: 'Saldo awal', kolom: [{ k: 'tanggal', t: D, wajib: 1 }, { k: 'rekening' }, { k: 'jumlah', t: N, wajib: 1 }], contoh: ['01/01/2026', 'kas', '10000000'] },
  stok_awal: { n: 'Saldo awal stok barang', g: 'Saldo awal', kolom: [{ k: 'tanggal', t: D, wajib: 1 }, { k: 'barang', wajib: 1 }, { k: 'qty', t: N, wajib: 1 }, { k: 'harga', t: N, wajib: 1 }], contoh: ['01/01/2026', 'BRG-0001', '10', '85000'] },
  stok_bbm_awal: { n: 'Saldo awal BBM tangki', g: 'Saldo awal', kolom: [{ k: 'tanggal', t: D, wajib: 1 }, { k: 'liter', t: N, wajib: 1 }, { k: 'harga', t: N, wajib: 1 }], contoh: ['01/01/2026', '2000', '12000'] },
  kasbon_awal: { n: 'Saldo awal kasbon', g: 'Saldo awal', kolom: [{ k: 'tanggal', t: D, wajib: 1 }, { k: 'karyawan', wajib: 1 }, { k: 'nominal', t: N, wajib: 1 }], contoh: ['01/01/2026', 'K001', '500000'] },
  produksi: { n: 'Produksi (historis)', g: 'Transaksi historis', kolom: [{ k: 'tanggal', t: D, wajib: 1 }, { k: 'shift' }, { k: 'tanggal_timbangan', t: D }, { k: 'shift_timbangan' }, { k: 'unit', wajib: 1 }, { k: 'driver', wajib: 1 }, { k: 'site', wajib: 1 }, { k: 'loading', wajib: 1 }, { k: 'dumping', wajib: 1 }, { k: 'no_spb' }, { k: 'ritase', t: N }, { k: 'tonase', t: N, wajib: 1 }, { k: 'tonase_terima', t: N }], contoh: ['15/01/2026', '1', '15/01/2026', '1', 'DT-01', 'K001', 'Site A', 'L1', 'D1', 'SPB-0001', '1', '32.5', ''] },
  bbm_pakai: { n: 'Pengisian BBM (historis)', g: 'Transaksi historis', kolom: [{ k: 'tanggal', t: D, wajib: 1 }, { k: 'shift' }, { k: 'unit' }, { k: 'operator' }, { k: 'alokasi' }, { k: 'hm_awal', t: N }, { k: 'hm_akhir', t: N }, { k: 'liter', t: N, wajib: 1 }, { k: 'keterangan' }], contoh: ['15/01/2026', '1', 'DT-01', 'K001', 'unit', '100', '110', '120', ''] },
  pembelian: { n: 'Pembelian BBM/barang (historis)', g: 'Transaksi historis', kolom: [{ k: 'tipe', wajib: 1 }, { k: 'tanggal', t: D, wajib: 1 }, { k: 'supplier' }, { k: 'no_ref' }, { k: 'barang' }, { k: 'qty', t: N, wajib: 1 }, { k: 'harga', t: N, wajib: 1 }, { k: 'cara_bayar' }, { k: 'rekening' }], contoh: ['stok', '10/01/2026', 'CV Bengkel', 'PO-1', 'BRG-0001', '10', '85000', 'kredit', 'kas'] },
  buku_kas: { n: 'Buku kas (historis)', g: 'Transaksi historis', kolom: [{ k: 'tanggal', t: D, wajib: 1 }, { k: 'arah', wajib: 1 }, { k: 'sub_kategori', wajib: 1 }, { k: 'rekening' }, { k: 'jumlah', t: N, wajib: 1 }, { k: 'uraian', wajib: 1 }, { k: 'referensi' }], contoh: ['20/01/2026', 'keluar', 'Operasional', 'kas', '250000', 'Konsumsi site', ''] },
  absensi: { n: 'Absensi (historis)', g: 'Transaksi historis', kolom: [{ k: 'karyawan', wajib: 1 }, { k: 'tanggal', t: D, wajib: 1 }, { k: 'status' }, { k: 'shift' }, { k: 'jam_masuk', t: H }, { k: 'jam_pulang', t: H }], contoh: ['K001', '15/01/2026', 'hadir', '1', '06:00', '18:00'] }
};
function cariKepala(t, cfg) {
  let terbaik = 0, skor = -1;
  const kunci = cfg.map(c => [c.k].concat(c.alias || []).map(kunciKolom));
  for (let i = 0; i < Math.min(20, t.length); i++) { const h = (t[i] || []).map(kunciKolom), s = kunci.filter(al => h.some(x => al.indexOf(x) >= 0)).length; if (s > skor) { skor = s; terbaik = i; } }
  return t.slice(terbaik);
}
async function bacaBerkas(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.');
  const buf = await file.arrayBuffer(), sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf))).map(b => b.toString(16).padStart(2, '0')).join('');
  if (/\.xlsx$/i.test(file.name)) return { tabel: await bacaXlsx(buf), hash: sha };
  if (/\.(csv|txt)$/i.test(file.name)) return { tabel: parseCsv(new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, '')), hash: sha };
  throw new Error('Format berkas harus .xlsx atau .csv.');
}
const bersih = o => { const x = {}; Object.keys(o).forEach(k => { if (k[0] !== '_') x[k] = o[k]; }); return x; };
const csvTanpaKop = m => '\uFEFF' + csvIsi(Object.assign({}, m, { sub: [] })).split('\r\n').slice(1).join('\r\n');
HALAMAN['data/impor'] = async el => {
  const kel = {}; Object.keys(JENIS_IMPOR).forEach(k => { (kel[JENIS_IMPOR[k].g] = kel[JENIS_IMPOR[k].g] || []).push(k); });
  let rows = [], hash = null, nama = '', lolos = false;
  el.innerHTML = card('Impor data', '<p class="mut">Pilih jenis data, unduh templat, isi, lalu unggah (.xlsx atau .csv, maks. 5 MB dan 5000 baris). Seluruh berkas diperiksa dulu tanpa menyimpan. Bila ada satu baris bermasalah, tidak ada data yang disimpan.</p><div class="grid-form">' +
    '<div class="f"><label class="lbl" for="imJenis">Jenis data</label><select id="imJenis" class="inp"><option value="">-- pilih --</option>' + Object.keys(kel).map(g => '<optgroup label="' + esc(g) + '">' + kel[g].map(k => '<option value="' + k + '">' + esc(JENIS_IMPOR[k].n) + '</option>').join('') + '</optgroup>').join('') + '</select></div>' +
    '<div class="f"><label class="lbl" for="imMode">Jika data sudah ada</label><select id="imMode" class="inp"><option value="tambah">Tolak (hanya tambah baru)</option><option value="perbarui">Perbarui yang sudah ada</option><option value="lewati">Lewati yang sudah ada</option></select></div>' +
    '<div class="f f-penuh"><label class="lbl" for="imFile">Berkas</label><input id="imFile" class="inp" type="file" accept=".xlsx,.csv,.txt"></div></div>' +
    '<div class="aksi"><button class="btn btn-alt btn-kecil" id="imTplCsv" type="button">Unduh templat CSV</button> <button class="btn btn-alt btn-kecil" id="imTplXlsx" type="button">Unduh templat Excel</button></div><div id="imInfo"></div><div id="imPra"></div><div class="aksi"><button class="btn" id="imPeriksa" type="button" disabled>Periksa di server</button> <button class="btn btn-ok" id="imSimpan" type="button" disabled>Simpan impor</button></div><div id="imHasil"></div>');
  const jenis = () => $('#imJenis', el).value, cfg = () => JENIS_IMPOR[jenis()].kolom;
  const tpl = () => ({ judul: 'Templat ' + JENIS_IMPOR[jenis()].n, sub: [], kolom: cfg().map(c => ({ k: c.k, l: c.k, t: 't' })), baris: [Object.fromEntries(cfg().map((c, i) => [c.k, JENIS_IMPOR[jenis()].contoh[i]]))] });
  $('#imTplCsv', el).onclick = () => { if (!jenis()) return toast('Pilih jenis data dulu.', false); const m = tpl(); unduh(csvTanpaKop(m), namaBerkas(m.judul, 'csv'), 'text/csv;charset=utf-8'); };
  $('#imTplXlsx', el).onclick = () => { if (!jenis()) return toast('Pilih jenis data dulu.', false); const m = tpl(); unduh(xlsxBytes(m), namaBerkas(m.judul, 'xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); };
  async function proses() {
    $('#imInfo', el).innerHTML = ''; $('#imPra', el).innerHTML = ''; $('#imHasil', el).innerHTML = ''; $('#imSimpan', el).disabled = true; lolos = false; rows = [];
    const f = $('#imFile', el).files[0]; if (!f || !jenis()) { $('#imPeriksa', el).disabled = true; return; }
    try {
      const b = await bacaBerkas(f); hash = b.hash; nama = f.name;
      const t = cariKepala(b.tabel, cfg()), n = normalisasiBaris(t, cfg());
      if (n.baris.length > 5000) throw new Error('Maksimal 5000 baris per berkas.');
      rows = n.baris; const salah = rows.filter(r => r._salah);
      $('#imInfo', el).innerHTML = '<div class="msg ' + (n.galat.length || salah.length ? 'msg-er' : 'msg-ok') + '">' + rows.length + ' baris terbaca. ' + (n.galat.length ? esc(n.galat.join(' ')) : '') + (salah.length ? salah.length + ' baris bermasalah (ditandai).' : '') + '</div>';
      const kol = [{ k: '_baris', l: 'Baris', t: 'n' }].concat(cfg().map(c => ({ k: c.k, l: c.k, t: 't' }))).concat([{ k: '_salah', l: 'Masalah', t: 't' }]);
      $('#imPra', el).innerHTML = '<h3 class="h3">Pratinjau (50 baris pertama)</h3>' + tabelHtml({ kolom: kol, baris: rows.slice(0, 50).map(r => Object.assign({}, r, { _salah: r._salah ? r._salah.join('; ') : '' })) });
      $('#imPeriksa', el).disabled = !!(n.galat.length || salah.length || !rows.length);
    } catch (e) { $('#imInfo', el).innerHTML = pesanGalat(e); $('#imPeriksa', el).disabled = true; }
  }
  $('#imFile', el).onchange = proses; $('#imJenis', el).onchange = () => { $('#imFile', el).value = ''; proses(); };
  $('#imPeriksa', el).onclick = async () => {
    try {
      const r = await hidupkan($('#imPeriksa', el), () => rpc('impor_data', { p_jenis: jenis(), p_baris: rows.map(bersih), p_mode: $('#imMode', el).value, p_nama: nama, p_hash: hash, p_uji: true }));
      lolos = !r.galat.length;
      $('#imHasil', el).innerHTML = '<div class="msg ' + (lolos ? 'msg-ok' : 'msg-er') + '">Hasil pemeriksaan: ' + r.ditambah + ' akan ditambah, ' + r.diperbarui + ' diperbarui, ' + r.dilewati + ' dilewati, ' + r.galat.length + ' bermasalah.</div>' +
        (r.galat.length ? '<div class="tabel-wrap"><table class="tbl"><tr><th>Baris</th><th>Masalah</th></tr>' + r.galat.slice(0, 100).map(x => '<tr><td>' + x.baris + '</td><td>' + esc(x.galat) + '</td></tr>').join('') + '</table></div><p class="kecil mut">Nomor baris = urutan data (tanpa judul kolom).</p>' : '');
      $('#imSimpan', el).disabled = !lolos;
    } catch (e) { $('#imHasil', el).innerHTML = pesanGalat(e); }
  };
  $('#imSimpan', el).onclick = async () => {
    if (!lolos) return;
    if (!(await konfirmasi('Simpan impor ' + rows.length + ' baris untuk "' + JENIS_IMPOR[jenis()].n + '"? Impor bisa dibatalkan dari Riwayat Impor.'))) return;
    try {
      const r = await hidupkan($('#imSimpan', el), () => rpc('impor_data', { p_jenis: jenis(), p_baris: rows.map(bersih), p_mode: $('#imMode', el).value, p_nama: nama, p_hash: hash, p_uji: false }));
      $('#imHasil', el).innerHTML = '<div class="msg msg-ok">Impor #' + r.impor_id + ' selesai: ' + r.ditambah + ' ditambah, ' + r.diperbarui + ' diperbarui, ' + r.dilewati + ' dilewati.</div>';
      $('#imSimpan', el).disabled = true; $('#imPeriksa', el).disabled = true; lolos = false; toast('Impor berhasil.', true); try { await muatOpsi(); } catch (e) { /* offline */ }
    } catch (e) { $('#imHasil', el).innerHTML = pesanGalat(e); }
  };
};
HALAMAN['data/riwayat'] = async el => {
  const isi = document.createElement('div'); el.appendChild(isi);
  async function muat() {
    const l = await db(sb.from('impor_log').select('*').order('id', { ascending: false }).limit(200));
    isi.innerHTML = card('Riwayat impor', l.length ? '<div class="tabel-wrap"><table class="tbl"><thead><tr><th>No</th><th>Waktu</th><th>Jenis</th><th>Berkas</th><th class="n">Baris</th><th class="n">Tambah</th><th class="n">Perbarui</th><th class="n">Lewati</th><th>Status</th><th></th></tr></thead><tbody>' +
      l.map(x => '<tr><td>' + x.id + '</td><td>' + new Date(x.waktu).toLocaleString('id-ID') + '</td><td>' + esc((JENIS_IMPOR[x.jenis] || {}).n || x.jenis) + '</td><td>' + esc(x.nama_berkas || '') + '</td><td class="n">' + x.jumlah + '</td><td class="n">' + x.ditambah + '</td><td class="n">' + x.diperbarui + '</td><td class="n">' + x.dilewati + '</td><td>' + esc(x.status) + '</td><td>' + (x.status === 'selesai' ? '<button class="btn btn-kecil btn-bahaya" data-b="' + x.id + '" type="button">Batalkan impor</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="mut">Belum ada impor.</p>');
    $$('[data-b]', isi).forEach(b => b.onclick = async () => {
      if (!(await konfirmasi('Batalkan seluruh impor #' + b.dataset.b + '? Transaksi dibatalkan dan master yang belum dipakai dihapus.', { bahaya: true, ya: 'Batalkan impor' }))) return;
      try { const r = await hidupkan(b, () => rpc('batalkan_impor', { p_id: Number(b.dataset.b) })); toast(r.berhasil + ' dibatalkan, ' + r.gagal.length + ' gagal.', r.gagal.length ? 2 : true); if (r.gagal.length) modal('<h3 class="h3">Tidak semua bisa dibatalkan</h3><div class="tabel-wrap"><table class="tbl"><tr><th>Tabel</th><th>ID</th><th>Alasan</th></tr>' + r.gagal.map(x => '<tr><td>' + esc(x.tabel) + '</td><td>' + x.id + '</td><td>' + esc(x.galat) + '</td></tr>').join('') + '</table></div><div class="rata-kanan"><button class="btn" data-tutup type="button">Tutup</button></div>', { lebar: 'lebar' }); muat(); }
      catch (e) { toast(e.message, false); }
    });
  }
  await muat();
};
const JENIS_MENTAH = ['unit', 'karyawan', 'gaji', 'pelanggan', 'pemasok', 'barang', 'tarif_rute', 'dokumen', 'akun', 'aset', 'produksi', 'bbm_pakai', 'buku_kas', 'absensi'];
HALAMAN['data/ekspor'] = async el => {
  el.innerHTML = card('Ekspor data mentah', '<p class="mut">Kolomnya sama dengan templat impor, jadi bisa diekspor, diedit di Excel, lalu diimpor ulang (mode "Perbarui"). Setiap ekspor dicatat di log audit. Perlu hak "Ekspor data mentah".</p><div class="grid-form"><div class="f"><label class="lbl" for="exJenis">Data</label><select id="exJenis" class="inp">' +
    JENIS_MENTAH.map(k => '<option value="' + k + '">' + esc((JENIS_IMPOR[k] || {}).n || k) + '</option>').join('') + '</select></div><div class="f"><label class="lbl" for="exD1">Dari (transaksi)</label><input id="exD1" type="date" class="inp"></div><div class="f"><label class="lbl" for="exD2">Sampai</label><input id="exD2" type="date" class="inp"></div></div>' +
    '<div class="aksi"><button class="btn" id="exXlsx" type="button">Unduh Excel</button> <button class="btn btn-alt" id="exCsv" type="button">Unduh CSV</button></div><div id="exHasil"></div>');
  const ambil = async () => { const h = await rpc('ekspor_mentah', { p_jenis: $('#exJenis', el).value, p_d1: $('#exD1', el).value || null, p_d2: $('#exD2', el).value || null }); return { judul: h.judul, sub: [], kolom: h.kolom, baris: h.baris }; };
  $('#exXlsx', el).onclick = async () => { try { const m = await hidupkan($('#exXlsx', el), ambil); unduh(xlsxBytes(m), namaBerkas(m.judul, 'xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); $('#exHasil', el).innerHTML = '<div class="msg msg-ok">' + m.baris.length + ' baris diekspor.</div>'; } catch (e) { $('#exHasil', el).innerHTML = pesanGalat(e); } };
  $('#exCsv', el).onclick = async () => { try { const m = await hidupkan($('#exCsv', el), ambil); unduh(csvTanpaKop(m), namaBerkas(m.judul, 'csv'), 'text/csv;charset=utf-8'); $('#exHasil', el).innerHTML = '<div class="msg msg-ok">' + m.baris.length + ' baris diekspor.</div>'; } catch (e) { $('#exHasil', el).innerHTML = pesanGalat(e); } };
};

/* ---------- backup data: semua tabel penting, paket zip, sidik SHA-256, opsi sandi AES-GCM ---------- */
const TABEL_BACKUP = ['pengaturan', 'site', 'karyawan', 'karyawan_gaji', 'unit', 'dokumen', 'pelanggan', 'pemasok', 'metode_tagihan', 'tarif_rute', 'barang', 'komponen_perawatan', 'interval_perawatan', 'aturan_absensi', 'aturan_persetujuan', 'kategori_kas', 'akun', 'pemetaan_akun', 'aset', 'satuan', 'hak_fitur',
  'produksi', 'bbm_masuk', 'bbm_pakai', 'barang_masuk', 'barang_keluar', 'perbaikan', 'perbaikan_item', 'pembelian_langsung', 'servis', 'servis_item', 'absensi', 'lembur', 'kasbon', 'penyesuaian_gaji', 'payroll', 'buku_kas', 'jurnal', 'jurnal_baris', 'faktur', 'faktur_baris', 'kontra_bon', 'tagihan_pemasok', 'persetujuan', 'periode_kunci', 'impor_log', 'lampiran', 'profil_pengguna'];
const KUNCI_URUT = { pengaturan: 'kunci', akun: 'kode', pemetaan_akun: 'kode', satuan: 'kode', karyawan_gaji: 'karyawan_id', hak_fitur: 'peran', aturan_persetujuan: 'jenis', profil_pengguna: 'id' };
async function tarikSemua(tabel) {
  const out = []; let dari = 0;
  for (;;) { const r = await sb.from(tabel).select('*').order(KUNCI_URUT[tabel] || 'id').range(dari, dari + 999); if (r.error) throw galat(r.error); out.push(...r.data); if (r.data.length < 1000) break; dari += 1000; }
  return out;
}
const hex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
async function enkripsi(bytes, sandi) {
  const garam = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), km = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveKey']);
  const kunci = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: garam, iterations: 250000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, kunci, bytes)), out = new Uint8Array(32 + ct.length);
  out.set([72, 66, 75, 49], 0); out.set(garam, 4); out.set(iv, 20); out.set(ct, 32); return out;           // "HBK1" + garam + iv + data
}
HALAMAN['data/backup'] = async el => {
  const terakhir = localStorage.getItem('backup_terakhir'), hari = terakhir ? Math.floor((Date.now() - new Date(terakhir).getTime()) / 86400000) : null;
  el.innerHTML = card('Backup data', (hari === null || hari > 7 ? '<div class="msg msg-wn">' + (hari === null ? 'Belum pernah ada backup dari perangkat ini.' : 'Backup terakhir ' + hari + ' hari lalu.') + ' Lakukan backup rutin.</div>' : '<p class="mut">Backup terakhir dari perangkat ini: ' + new Date(terakhir).toLocaleString('id-ID') + '.</p>') +
    '<p class="mut">Mengunduh seluruh data penting sebagai paket ZIP berisi satu CSV per tabel, manifest, dan sidik SHA-256. Isi sandi untuk mengenkripsi paket di perangkat ini (AES-256; sandi tidak bisa dipulihkan bila hilang). Ini cadangan tambahan milik Anda; backup otomatis berkala bergantung paket Supabase Anda.</p>' +
    '<div class="grid-form"><div class="f"><label class="lbl" for="bkSandi">Sandi enkripsi (opsional, min. 10 karakter)</label><input id="bkSandi" type="password" class="inp" autocomplete="new-password"></div></div><div class="aksi"><button class="btn btn-besar" id="bkMulai" type="button">Buat backup sekarang</button></div><div id="bkInfo"></div>');
  $('#bkMulai', el).onclick = async () => {
    const sandi = $('#bkSandi', el).value; if (sandi && sandi.length < 10) { toast('Sandi minimal 10 karakter.', false); return; }
    const info = $('#bkInfo', el);
    try {
      await hidupkan($('#bkMulai', el), async () => {
        const berkas = [], manifest = { dibuat: new Date().toISOString(), oleh: S.profil.email, tabel: {} };
        for (let i = 0; i < TABEL_BACKUP.length; i++) {
          const t = TABEL_BACKUP[i]; info.innerHTML = '<div class="msg">Mengambil ' + esc(t) + ' (' + (i + 1) + '/' + TABEL_BACKUP.length + ')...</div>';
          const rows = await tarikSemua(t), kol = rows.length ? Object.keys(rows[0]) : [];
          const csv = '\uFEFF' + [kol.join(',')].concat(rows.map(r => kol.map(k => csvSel(amanSel(r[k] !== null && typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k]))).join(','))).join('\r\n');
          const bytes = new TextEncoder().encode(csv); berkas.push({ name: t + '.csv', data: bytes }); manifest.tabel[t] = { baris: rows.length, sha256: hex(await crypto.subtle.digest('SHA-256', bytes)) };
        }
        berkas.push({ name: 'manifest.json', data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)) });
        let zip = zipStore(berkas), ekst = 'zip';
        if (sandi) { zip = await enkripsi(zip, sandi); ekst = 'zip.enc'; }
        unduh(zip, 'backup_hauling_' + hariIni().replace(/-/g, '') + '.' + ekst, 'application/octet-stream');
        localStorage.setItem('backup_terakhir', new Date().toISOString());
        rpc('catat_aktivitas', { p_aksi: 'backup', p_ket: TABEL_BACKUP.length + ' tabel' + (sandi ? ', terenkripsi' : '') }).catch(() => { });
        info.innerHTML = '<div class="msg msg-ok">Backup selesai: ' + TABEL_BACKUP.length + ' tabel, ' + Object.values(manifest.tabel).reduce((s, x) => s + x.baris, 0) + ' baris.' + (sandi ? ' Paket terenkripsi (HBK1/AES-GCM).' : '') + '</div>';
      });
    } catch (e) { info.innerHTML = pesanGalat(e); }
  };
};
