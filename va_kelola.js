
/* ===================== TAHAP A (5): kelola transaksi (ubah, koreksi, batalkan, hapus, foto, massal) ===================== */
const punyaHak = f => !!S.profil && (S.profil.peran === 'admin' || ((S.opsi && S.opsi.hak) || []).indexOf(f) >= 0);
const selShift = { k: 'shift', l: 'Shift', t: 'sel', o: ['1', '2'] };
const selUnit = k => ({ k: k || 'unit_id', l: 'No. unit', t: 'sel', o: unitOpsi });
const selKar = (k, l) => ({ k: k, l: l || 'Karyawan', t: 'sel', o: karyawanOpsi });
const ROLE_KEU = 'keuangan';
const KELOLA = {
  produksi: { n: 'Produksi', tgl: 'tanggal_timbangan', foto: 'produksi', kol: [['tanggal_timbangan', 'Tgl timbangan', D], ['shift_timbangan', 'Shift'], ['unit_id', 'Unit', 'unit'], ['karyawan_id', 'Driver', 'karyawan'], ['no_spb', 'No SPB'], ['loading', 'Loading'], ['dumping', 'Dumping'], ['ritase', 'Rit', N], ['tonase', 'Tonase', N], ['tonase_terima', 'Terima', N], ['nominal', 'Nominal', N], ['status', 'Status']],
    edit: [{ k: 'no_spb', l: 'No SPB', t: 'text' }, { k: 'keterangan', l: 'Keterangan', t: 'text' }, { k: 'tonase_terima', l: 'Tonase terima pelanggan', t: 'num' }, { k: 'tonase', l: 'Tonase (ton)', t: 'num' }, { k: 'ritase', l: 'Ritase', t: 'num' }, { k: 'tanggal', l: 'Tanggal', t: 'date' }, { k: 'tanggal_timbangan', l: 'Tanggal timbangan', t: 'date' },
      Object.assign({}, selShift), { k: 'shift_timbangan', l: 'Shift timbangan', t: 'sel', o: ['1', '2'] }, selUnit(), selKar('karyawan_id', 'Driver'), { k: 'site_id', l: 'Site', t: 'sel', o: pilihan('site') }, { k: 'loading', l: 'Loading', t: 'text' }, { k: 'dumping', l: 'Dumping', t: 'text' }] },
  bbm_pakai: { n: 'Pengisian BBM', tgl: 'tanggal', foto: 'bbm_pakai', kol: [['tanggal', 'Tanggal', D], ['shift', 'Shift'], ['unit_id', 'Unit', 'unit'], ['karyawan_id', 'Operator', 'karyawan'], ['alokasi', 'Alokasi'], ['hm_awal', 'HM awal', N], ['hm_akhir', 'HM akhir', N], ['liter', 'Liter', N], ['nilai', 'Nilai', N], ['status', 'Status']],
    edit: [{ k: 'lokasi', l: 'Lokasi', t: 'text' }, { k: 'ket_alokasi', l: 'Keterangan alokasi', t: 'text' }, selKar('karyawan_id', 'Operator')],
    koreksi: { fields: () => [{ k: 'tanggal', l: 'Tanggal', t: 'date', req: 1 }, Object.assign({ req: 1 }, selShift), { k: 'alokasi', l: 'Alokasi', t: 'sel', o: ALOKASI, req: 1 }, Object.assign({}, selUnit(), { show: v => v.alokasi === 'unit' }), selKar('karyawan_id', 'Operator'), { k: 'hm_awal', l: 'HM awal', t: 'num', show: v => v.alokasi === 'unit' }, { k: 'hm_akhir', l: 'HM akhir', t: 'num', show: v => v.alokasi === 'unit' }, { k: 'liter', l: 'Liter', t: 'num', req: 1 }, { k: 'ket_alokasi', l: 'Keterangan alokasi', t: 'text' }, { k: 'lokasi', l: 'Lokasi', t: 'text' }], awal: r => r } },
  bbm_masuk: { n: 'BBM masuk (pembelian)', tgl: 'tanggal', foto: 'bbm_masuk', kol: [['tanggal', 'Tanggal', D], ['no_po', 'No PO'], ['supplier', 'Supplier'], ['liter', 'Liter', N], ['harga_per_liter', 'Harga/L', N], ['nilai', 'Nilai', N], ['cara_bayar', 'Bayar'], ['sisa', 'Sisa L', N], ['status', 'Status']],
    edit: [{ k: 'no_po', l: 'No PO', t: 'text' }, { k: 'supplier', l: 'Supplier', t: 'text' }],
    koreksi: { fields: () => [{ k: 'tanggal', l: 'Tanggal', t: 'date', req: 1 }, { k: 'no_ref', l: 'No PO', t: 'text' }, { k: 'supplier', l: 'Supplier', t: 'text' }, { k: 'qty', l: 'Liter', t: 'num', req: 1 }, { k: 'harga', l: 'Harga per liter', t: 'num', req: 1 }, { k: 'cara_bayar', l: 'Cara bayar', t: 'sel', o: [['tunai', 'Tunai'], ['kredit', 'Kredit']], req: 1 }, { k: 'rekening', l: 'Rekening', t: 'sel', o: [['kas', 'Kas'], ['bank', 'Bank']] }],
      awal: r => ({ tanggal: r.tanggal, no_ref: r.no_po, supplier: r.supplier, qty: r.liter, harga: r.harga_per_liter, cara_bayar: r.cara_bayar, rekening: r.rekening }) } },
  barang_masuk: { n: 'Barang masuk (pembelian)', tgl: 'tanggal', foto: 'barang_masuk', kol: [['tanggal', 'Tanggal', D], ['no_ref', 'No ref'], ['supplier', 'Supplier'], ['barang_id', 'Barang', 'barang'], ['qty', 'Qty', N], ['harga', 'Harga', N], ['nilai', 'Nilai', N], ['sisa', 'Sisa', N], ['status', 'Status']],
    edit: [{ k: 'no_ref', l: 'No ref', t: 'text' }, { k: 'supplier', l: 'Supplier', t: 'text' }],
    koreksi: { fields: () => [{ k: 'tanggal', l: 'Tanggal', t: 'date', req: 1 }, { k: 'no_ref', l: 'No ref', t: 'text' }, { k: 'supplier', l: 'Supplier', t: 'text' }, { k: 'barang_id', l: 'Barang', t: 'sel', o: barangOpsi, req: 1 }, { k: 'qty', l: 'Jumlah', t: 'num', req: 1 }, { k: 'harga', l: 'Harga satuan', t: 'num', req: 1 }, { k: 'cara_bayar', l: 'Cara bayar', t: 'sel', o: [['tunai', 'Tunai'], ['kredit', 'Kredit']], req: 1 }, { k: 'rekening', l: 'Rekening', t: 'sel', o: [['kas', 'Kas'], ['bank', 'Bank']] }],
      awal: r => ({ tanggal: r.tanggal, no_ref: r.no_ref, supplier: r.supplier, barang_id: r.barang_id, qty: r.qty, harga: r.harga, cara_bayar: r.cara_bayar, rekening: r.rekening }) } },
  barang_keluar: { n: 'Pengeluaran barang', tgl: 'tanggal', foto: 'barang_keluar', kol: [['tanggal', 'Tanggal', D], ['barang_id', 'Barang', 'barang'], ['qty', 'Qty', N], ['alokasi', 'Alokasi'], ['unit_id', 'Unit', 'unit'], ['nilai', 'Nilai', N], ['keterangan', 'Keterangan'], ['status', 'Status']],
    edit: [{ k: 'keterangan', l: 'Keterangan', t: 'text' }, selKar('penerima_id', 'Penerima')],
    koreksi: { fields: () => [{ k: 'tanggal', l: 'Tanggal', t: 'date', req: 1 }, Object.assign({}, selShift), { k: 'barang_id', l: 'Barang', t: 'sel', o: barangOpsi, req: 1 }, { k: 'qty', l: 'Jumlah', t: 'num', req: 1 }, { k: 'alokasi', l: 'Alokasi', t: 'sel', o: ALOKASI.filter(a => a[0] !== 'unit'), req: 1 }, selKar('penerima_id', 'Penerima'), { k: 'keterangan', l: 'Keterangan', t: 'text' }], awal: r => r } },
  perbaikan: { n: 'Perbaikan', tgl: 'tanggal', foto: 'perbaikan', kol: [['tanggal', 'Tanggal', D], ['unit_id', 'Unit', 'unit'], ['asal', 'Asal'], ['kategori', 'Kategori'], ['hm', 'HM', N], ['deskripsi', 'Deskripsi'], ['total', 'Total', N], ['status', 'Status']],
    edit: [{ k: 'deskripsi', l: 'Deskripsi', t: 'text' }, { k: 'kategori', l: 'Kategori', t: 'sel', o: KAT_RUSAK }, { k: 'hm', l: 'HM', t: 'num' }, selKar('mekanik_id', 'Mekanik'), selKar('pelapor_id', 'Pelapor')],
    koreksi: { items: true, fields: () => [{ k: 'tanggal', l: 'Tanggal', t: 'date', req: 1 }, Object.assign({}, selShift), Object.assign({ req: 1 }, selUnit()), selKar('pelapor_id', 'Pelapor'), selKar('mekanik_id', 'Mekanik'), { k: 'kategori', l: 'Kategori', t: 'sel', o: KAT_RUSAK }, { k: 'hm', l: 'HM', t: 'num' }, { k: 'deskripsi', l: 'Deskripsi', t: 'area', w: 'penuh', req: 1 }], awal: r => r } },
  pembelian_langsung: { n: 'Beban langsung', tgl: 'tanggal', foto: 'pembelian_langsung', kol: [['tanggal', 'Tanggal', D], ['uraian', 'Uraian'], ['supplier', 'Supplier'], ['alokasi', 'Alokasi'], ['unit_id', 'Unit', 'unit'], ['nominal', 'Nominal', N], ['cara_bayar', 'Bayar'], ['status', 'Status']],
    edit: [{ k: 'uraian', l: 'Uraian', t: 'text' }, { k: 'supplier', l: 'Supplier', t: 'text' }, { k: 'keterangan', l: 'Keterangan', t: 'text' }],
    koreksi: { fields: () => [{ k: 'tanggal', l: 'Tanggal', t: 'date', req: 1 }, { k: 'uraian', l: 'Uraian', t: 'text', req: 1 }, { k: 'supplier', l: 'Supplier', t: 'text' }, { k: 'alokasi', l: 'Alokasi', t: 'sel', o: ALOKASI, req: 1 }, Object.assign({}, selUnit(), { show: v => v.alokasi === 'unit' }), { k: 'kategori', l: 'Kategori kerusakan', t: 'sel', o: KAT_RUSAK }, { k: 'nominal', l: 'Nominal', t: 'num', req: 1 }, { k: 'cara_bayar', l: 'Cara bayar', t: 'sel', o: [['tunai', 'Tunai'], ['kredit', 'Kredit']], req: 1 }, { k: 'rekening', l: 'Rekening', t: 'sel', o: [['kas', 'Kas'], ['bank', 'Bank']] }, { k: 'keterangan', l: 'Keterangan', t: 'text' }],
      awal: r => Object.assign({}, r, { kategori: r.kategori_kerusakan }) } },
  buku_kas: { n: 'Buku kas', tgl: 'tanggal', kol: [['tanggal', 'Tanggal', D], ['arah', 'Arah'], ['sub_kategori', 'Sub kategori'], ['rekening', 'Rek'], ['jumlah', 'Jumlah', N], ['uraian', 'Uraian'], ['referensi', 'Referensi'], ['status', 'Status']],
    edit: [{ k: 'uraian', l: 'Uraian', t: 'text' }, { k: 'referensi', l: 'Referensi', t: 'text' }, { k: 'penanggung_jawab', l: 'Penanggung jawab', t: 'text' }, { k: 'tanggal', l: 'Tanggal', t: 'date' }, { k: 'jumlah', l: 'Jumlah (Rp)', t: 'num' }, { k: 'rekening', l: 'Rekening', t: 'sel', o: [['kas', 'Kas'], ['bank', 'Bank']] }] },
  kasbon: { n: 'Kasbon', tgl: 'tanggal', kol: [['tanggal', 'Tanggal', D], ['karyawan_id', 'Karyawan', 'karyawan'], ['jenis', 'Jenis'], ['nominal', 'Nominal', N], ['keterangan', 'Keterangan'], ['status', 'Status']], edit: [{ k: 'keterangan', l: 'Keterangan', t: 'text' }, { k: 'tanggal', l: 'Tanggal', t: 'date' }, { k: 'nominal', l: 'Nominal', t: 'num' }] },
  penyesuaian_gaji: { n: 'Penyesuaian gaji', tgl: 'tanggal', kol: [['tanggal', 'Tanggal', D], ['karyawan_id', 'Karyawan', 'karyawan'], ['jenis', 'Jenis'], ['kategori', 'Kategori'], ['nominal', 'Nominal', N], ['sumber', 'Sumber'], ['keterangan', 'Keterangan'], ['status', 'Status']], edit: [{ k: 'keterangan', l: 'Keterangan', t: 'text' }, { k: 'tanggal', l: 'Tanggal', t: 'date' }, { k: 'nominal', l: 'Nominal', t: 'num' }] },
  tagihan_pemasok: { n: 'Tagihan pemasok', tgl: 'tanggal', kol: [['tanggal', 'Tanggal', D], ['nomor', 'Nomor'], ['pemasok_id', 'Pemasok', 'pemasok'], ['uraian', 'Uraian'], ['jumlah', 'Jumlah', N], ['status', 'Status']], edit: [{ k: 'uraian', l: 'Uraian', t: 'text' }, { k: 'jumlah', l: 'Jumlah (Rp)', t: 'num' }] }
};
function lihatFoto(tabel, id) {
  const m = modal('<h3 class="h3">Foto lampiran</h3><div id="fotoIsi"><div class="sk"></div></div><div class="rata-kanan"><button class="btn" data-tutup type="button">Tutup</button></div>', { lebar: 'lebar' });
  (async () => {
    try {
      const l = await db(sb.from('lampiran').select('*').eq('tabel', tabel).eq('baris_id', id)), isi = $('#fotoIsi', m);
      if (!l.length) { isi.innerHTML = '<p class="mut">Tidak ada foto untuk transaksi ini.</p>'; return; }
      const u = await sb.storage.from('lampiran').createSignedUrls(l.map(x => x.path), 300);
      isi.innerHTML = '<div class="foto-pra">' + (u.data || []).filter(x => x.signedUrl).map(x => '<a href="' + esc(x.signedUrl) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(x.signedUrl) + '" alt="Foto lampiran" style="height:160px;border-radius:10px;border:1px solid var(--line)"></a>').join('') + '</div>';
    } catch (e) { $('#fotoIsi', m).innerHTML = pesanGalat(e); }
  })();
}
function dialogUbah(tabel, row, selesai) {
  const K_ = KELOLA[tabel], fields = K_.edit.map(f => Object.assign({}, f, { def: row[f.k] === null || row[f.k] === undefined ? '' : row[f.k] }));
  const m = modal('<h3 class="h3">Ubah ' + esc(K_.n) + ' #' + row.id + '</h3><p class="kecil mut">Perubahan angka dihitung ulang otomatis. Kolom yang memengaruhi stok atau jurnal memakai Koreksi.</p><div class="grid-form">' + fields.map(fieldHtml).join('') + '</div><div id="ubPesan"></div><div class="rata-kanan"><button class="btn btn-alt" data-tutup type="button">Batal</button> <button class="btn" id="ubCek" type="button">Lihat dampak</button></div>', { lebar: 'lebar' });
  terapkanTampil(fields, m);
  $('#ubCek', m).onclick = async () => {
    const v = bacaFields(fields, m), beda = {};
    fields.forEach(f => { const a = row[f.k] === undefined || row[f.k] === null ? null : row[f.k], b = v[f.k]; if (String(a === null ? '' : a) !== String(b === null ? '' : b)) beda[f.k] = b; });
    if (!Object.keys(beda).length) { $('#ubPesan', m).innerHTML = '<div class="msg msg-wn">Tidak ada perubahan.</div>'; return; }
    try {
      const pr = await hidupkan($('#ubCek', m), () => rpc('pratinjau_ubah', { p_tabel: tabel, p_id: row.id, p_nilai: beda }));
      const rincian = Object.keys(beda).map(k => '<tr><td>' + esc((fields.find(f => f.k === k) || {}).l || k) + '</td><td>' + esc(pr.lama[k] === null ? '-' : pr.lama[k]) + '</td><td><b>' + esc(pr.baru[k] === null ? '-' : pr.baru[k]) + '</b></td></tr>').join('');
      const turunan = ['nominal', 'premi', 'nilai', 'total'].filter(k => pr.lama[k] !== undefined && String(pr.lama[k]) !== String(pr.baru[k])).map(k => '<tr><td>' + esc(k) + ' (otomatis)</td><td>' + esc(pr.lama[k]) + '</td><td><b>' + esc(pr.baru[k]) + '</b></td></tr>').join('');
      const per = (pr.hasil && pr.hasil.peringatan || []).map(x => '<div class="msg msg-wn">' + esc(x) + '</div>').join('');
      $('#ubPesan', m).innerHTML = '<h3 class="h3">Dampak perubahan</h3><div class="tabel-wrap"><table class="tbl"><tr><th>Kolom</th><th>Sebelum</th><th>Sesudah</th></tr>' + rincian + turunan + '</table></div>' + per + '<div class="rata-kanan"><button class="btn btn-ok" id="ubSimpan" type="button">Simpan perubahan</button></div>';
      $('#ubSimpan', m).onclick = async () => {
        const kirim = konf => rpc('ubah_baris', { p_tabel: tabel, p_id: row.id, p_nilai: beda, p_konfirmasi: konf });
        try {
          await hidupkan($('#ubSimpan', m), async () => { try { await kirim(false); } catch (e) { if (/^KONFIRMASI/.test(e.message)) { if (await konfirmasi(e.message.replace(/^KONFIRMASI:\s*/, ''), { judul: 'Perubahan besar' })) await kirim(true); else throw new Error('Dibatalkan.'); } else throw e; } });
          m.remove(); toast('Perubahan tersimpan.', true); selesai();
        } catch (e) { $('#ubPesan', m).insertAdjacentHTML('beforeend', pesanGalat(e)); }
      };
    } catch (e) { $('#ubPesan', m).innerHTML = pesanGalat(e); }
  };
}
async function dialogKoreksi(tabel, row, selesai) {
  const K_ = KELOLA[tabel], kor = K_.koreksi, awal = kor.awal(row), fields = kor.fields().map(f => Object.assign({}, f, { def: awal[f.k] === null || awal[f.k] === undefined ? '' : awal[f.k] }));
  let items = []; if (kor.items) items = await db(sb.from('perbaikan_item').select('*').eq('perbaikan_id', row.id).order('id'));
  const m = modal('<h3 class="h3">Koreksi ' + esc(K_.n) + ' #' + row.id + '</h3><div class="msg msg-wn">Transaksi lama dibatalkan dan transaksi baru dibuat dalam satu proses. Stok FIFO dihitung ulang. Ditolak bila stok dari transaksi ini sudah terpakai.</div><div class="grid-form">' + fields.map(fieldHtml).join('') + '</div>' +
    (kor.items ? '<div class="blok"><b>Item perbaikan</b><div id="korItems"></div></div>' : '') + '<div class="f f-penuh"><label class="lbl" for="korAlasan">Alasan koreksi <span class="wajib">*</span></label><input id="korAlasan" class="inp"></div><div id="korPesan"></div><div class="rata-kanan"><button class="btn btn-alt" data-tutup type="button">Batal</button> <button class="btn" id="korOk" type="button">Simpan koreksi</button></div>', { lebar: 'lebar' });
  terapkanTampil(fields, m); $$('input,select,textarea', m).forEach(e => { e.addEventListener('input', () => terapkanTampil(fields, m)); e.addEventListener('change', () => terapkanTampil(fields, m)); });
  let br = null;
  if (kor.items) { br = barisDinamis($('#korItems', m), kolItem(), { min: 0, tambahTeks: '+ Tambah item' }); items.forEach(it => br.tambah(it.sumber === 'stok' ? { jenis_item: it.jenis_item, sumber: 'stok', barang_id: it.barang_id, qty: it.qty } : { jenis_item: it.jenis_item, sumber: 'langsung', nama: it.nama, qty: it.qty, satuan: it.satuan, harga: it.harga })); }
  $('#korOk', m).onclick = async () => {
    const v = bacaFields(fields, m), v0 = Object.assign({}, v); fields.forEach(f => { if (f.show && !f.show(v0)) v[f.k] = null; });
    const kosong = fields.filter(f => f.req && (!f.show || f.show(v0)) && (v[f.k] === null || v[f.k] === '')), alasan = $('#korAlasan', m).value.trim();
    if (kosong.length) { $('#korPesan', m).innerHTML = '<div class="msg msg-er">Isian wajib: ' + esc(kosong.map(f => f.l).join(', ')) + '.</div>'; return; }
    if (!alasan) { $('#korPesan', m).innerHTML = '<div class="msg msg-er">Alasan koreksi wajib diisi.</div>'; return; }
    try {
      if (br) v.items = br.ambil().map((it, i) => itemKePayload(it, i));
      await hidupkan($('#korOk', m), () => rpc('koreksi_transaksi', { p_tabel: tabel, p_id: row.id, p_alasan: alasan, p_payload: v }));
      m.remove(); toast('Koreksi tersimpan.', true); try { await muatOpsi(); } catch (e) { /* offline */ } selesai();
    } catch (e) { $('#korPesan', m).innerHTML = pesanGalat(e); }
  };
}
HALAMAN['data/kelola'] = async el => {
  const tab = document.createElement('div'), isi = document.createElement('div'), penampung = document.createElement('div'); tab.className = 'tab-bar';
  const daftarTab = Object.keys(KELOLA).filter(k => !(S.profil.peran === 'supervisor' && ['bbm_masuk', 'barang_masuk', 'pembelian_langsung', 'buku_kas', 'kasbon', 'penyesuaian_gaji', 'tagihan_pemasok'].indexOf(k) >= 0));
  tab.innerHTML = daftarTab.map(k => '<button class="btn btn-alt btn-kecil" data-t="' + k + '" type="button">' + esc(KELOLA[k].n) + '</button>').join('');
  el.appendChild(tab); el.appendChild(penampung); el.appendChild(isi); let aktif = daftarTab[0];
  async function muat() {
    const K_ = KELOLA[aktif]; isi.innerHTML = kerangka;
    try {
      const st = $('#klStatus', penampung) ? $('#klStatus', penampung).value : '';
      let q = sb.from(aktif).select('*').gte(K_.tgl, S.rentang.d1).lte(K_.tgl, S.rentang.d2).order('id', { ascending: false }).limit(500);
      if (st) q = q.eq('status', st);
      const rows = await db(q), peta = {}; rows.forEach(r => { peta[r.id] = r; });
      const model = { kolom: K_.kol.map(c => ({ k: c[0], l: c[1], t: c[2] === N ? 'n' : c[2] === D ? 'd' : 't' })), baris: rows.map(r => { const o = { id: r.id }; K_.kol.forEach(c => { o[c[0]] = c[3] ? namaDari(c[3], r[c[0]]) : r[c[0]]; }); return o; }) };
      isi.innerHTML = '<div class="card"><div class="card-kepala"><h2 class="h2">' + esc(K_.n) + ' (' + rows.length + ' baris, maks. 500)</h2></div><div class="aksi" id="klMassal"></div><div class="ti-host"></div></div>';
      const aksi = r => {
        const raw = peta[r.id]; if (!raw) return ''; const hidup = raw.status === 'aktif' || raw.status === 'menunggu';
        return (hidup && K_.edit.length ? '<button class="btn btn-kecil btn-alt" data-a="ubah" data-id="' + r.id + '" type="button">Ubah</button> ' : '') + (hidup && K_.koreksi && !(aktif === 'barang_keluar' && raw.perbaikan_id) && punyaHak('koreksi') ? '<button class="btn btn-kecil btn-alt" data-a="koreksi" data-id="' + r.id + '" type="button">Koreksi</button> ' : '') +
          (K_.foto ? '<button class="btn btn-kecil btn-alt" data-a="foto" data-id="' + r.id + '" type="button">Foto</button> ' : '') + (hidup && boleh([A, ROLE_KEU, V]) ? '<button class="btn btn-kecil btn-bahaya" data-a="batal" data-id="' + r.id + '" type="button">Batalkan</button> ' : '') +
          (raw.status === 'batal' && punyaHak('hapus_master') && S.profil.peran === 'admin' ? '<button class="btn btn-kecil btn-bahaya" data-a="hapus" data-id="' + r.id + '" type="button">Hapus permanen</button>' : '');
      };
      const ti = tabelInteraktif($('.ti-host', isi), model, { aksi: aksi, pilih: true, ukuran: 50 }), massal = $('#klMassal', isi);
      massal.innerHTML = '<span class="kecil mut">Aksi untuk baris yang dicentang:</span> ' + (punyaHak('batal_massal') ? '<button class="btn btn-kecil btn-bahaya" id="mBatal" type="button">Batalkan terpilih</button> ' : '') + (punyaHak('edit_massal') && K_.edit.length ? '<button class="btn btn-kecil btn-alt" id="mUbah" type="button">Edit massal</button> ' : '') + (punyaHak('hapus_master') && S.profil.peran === 'admin' ? '<button class="btn btn-kecil btn-bahaya" id="mHapus" type="button">Hapus permanen terpilih (status batal)</button>' : '');
      const hasilMassal = (judul, r) => modal('<h3 class="h3">' + esc(judul) + '</h3><p>' + r.berhasil + ' berhasil, ' + r.gagal.length + ' gagal.</p>' + (r.gagal.length ? '<div class="tabel-wrap"><table class="tbl"><tr><th>ID</th><th>Alasan</th></tr>' + r.gagal.map(x => '<tr><td>' + x.id + '</td><td>' + esc(x.galat) + '</td></tr>').join('') + '</table></div>' : '') + '<div class="rata-kanan"><button class="btn" data-tutup type="button">Tutup</button></div>', { lebar: 'lebar' });
      const ids = () => ti.ambilTerpilih().map(r => r.id);
      const b1 = $('#mBatal', isi); if (b1) b1.onclick = async () => { const d = ids(); if (!d.length) return toast('Pilih baris dulu.', false); const a = await konfirmasi('Batalkan ' + d.length + ' baris terpilih?', { alasan: 'Alasan pembatalan', bahaya: true, ya: 'Batalkan' }); if (!a) return; try { const r = await rpc('batalkan_massal', { p_tabel: aktif, p_ids: d, p_alasan: a }); hasilMassal('Hasil pembatalan massal', r); muat(); } catch (e) { toast(e.message, false); } };
      const b2 = $('#mHapus', isi); if (b2) b2.onclick = async () => { const d = ids(); if (!d.length) return toast('Pilih baris dulu.', false); if (!(await konfirmasi('Hapus permanen ' + d.length + ' baris? Hanya yang berstatus batal yang bisa dihapus. Tidak bisa dikembalikan.', { bahaya: true, ya: 'Hapus permanen' }))) return; try { const r = await rpc('hapus_transaksi_batal', { p_tabel: aktif, p_ids: d }); hasilMassal('Hasil hapus permanen', r); muat(); } catch (e) { toast(e.message, false); } };
      const b3 = $('#mUbah', isi); if (b3) b3.onclick = () => {
        const d = ids(); if (!d.length) return toast('Pilih baris dulu.', false);
        const m2 = modal('<h3 class="h3">Edit massal ' + d.length + ' baris</h3><div class="f"><label class="lbl" for="emK">Kolom</label><select id="emK" class="inp">' + K_.edit.map(f => '<option value="' + f.k + '">' + esc(f.l) + '</option>').join('') + '</select></div><div class="f" id="emIsi"></div><div id="emP"></div><div class="rata-kanan"><button class="btn btn-alt" data-tutup type="button">Batal</button> <button class="btn" id="emOk" type="button">Terapkan</button></div>');
        const gambar = () => { const f = K_.edit.find(x => x.k === $('#emK', m2).value); $('#emIsi', m2).innerHTML = fieldHtml(Object.assign({}, f, { k: 'em', def: '' })); };
        $('#emK', m2).onchange = gambar; gambar();
        $('#emOk', m2).onclick = async () => { const f = K_.edit.find(x => x.k === $('#emK', m2).value), v = bacaFields([Object.assign({}, f, { k: 'em' })], m2); if (v.em === null || v.em === '') { $('#emP', m2).innerHTML = '<div class="msg msg-er">Isi nilai baru.</div>'; return; } try { const r = await hidupkan($('#emOk', m2), () => rpc('ubah_massal', { p_tabel: aktif, p_ids: d, p_kolom: f.k, p_nilai: v.em, p_konfirmasi: true })); m2.remove(); hasilMassal('Hasil edit massal', r); muat(); } catch (e) { $('#emP', m2).innerHTML = pesanGalat(e); } };
      };
      isi.onclick = async ev => {
        const b = ev.target.closest('[data-a]'); if (!b) return; const id = Number(b.dataset.id), raw = peta[id], a = b.dataset.a;
        try {
          if (a === 'ubah') dialogUbah(aktif, raw, muat);
          else if (a === 'koreksi') await dialogKoreksi(aktif, raw, muat);
          else if (a === 'foto') lihatFoto(K_.foto, id);
          else if (a === 'batal') { const al = await konfirmasi('Batalkan ' + K_.n + ' #' + id + '? Stok dan jurnal menyesuaikan. Data tetap tercatat di log audit.', { alasan: 'Alasan pembatalan', bahaya: true, ya: 'Batalkan' }); if (al) { await rpc('batalkan_transaksi', { p_tabel: aktif, p_id: id, p_alasan: al }); toast('Dibatalkan.', true); try { await muatOpsi(); } catch (e) { /* offline */ } muat(); } }
          else if (a === 'hapus') { if (await konfirmasi('Hapus permanen baris ini? Tidak bisa dikembalikan.', { bahaya: true, ya: 'Hapus permanen' })) { const r = await rpc('hapus_transaksi_batal', { p_tabel: aktif, p_ids: [id] }); if (r.gagal.length) toast(r.gagal[0].galat, false); else { toast('Dihapus.', true); muat(); } } }
        } catch (e) { toast(e.message, false); }
      };
    } catch (e) { isi.innerHTML = pesanGalat(e); }
  }
  filterRentang(penampung, muat, { extra: '<label class="lbl-kecil">Status<select id="klStatus" class="inp"><option value="">Semua</option><option value="aktif">Aktif</option><option value="menunggu">Menunggu</option><option value="batal">Batal</option></select></label>' });
  $('#klStatus', penampung).onchange = muat;
  const pilihTab = k => { aktif = k; $$('button', tab).forEach(b => b.classList.toggle('on', b.dataset.t === k)); muat(); };
  $$('button', tab).forEach(b => b.onclick = () => pilihTab(b.dataset.t)); pilihTab(aktif);
};
