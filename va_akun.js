
/* ===================== TAHAP A (3): akun saya, hak akses fitur, keamanan, pengguna lewat API server, tabel laporan interaktif ===================== */
const kuatSandi = p => String(p || '').length >= 10 && /[A-Za-z]/.test(p) && /\d/.test(p);
async function urlPengguna(body) {
  const s = await sb.auth.getSession(); if (!s.data.session) throw new Error('Sesi berakhir. Masuk lagi.');
  const r = await fetch('/api/pengguna', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.data.session.access_token }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.galat || 'Permintaan ditolak (' + r.status + ').');
  return j;
}
HALAMAN['akun/saya'] = async el => {
  const sa = S.opsi.saya || {}, fk = await sb.auth.mfa.listFactors(), aktifMfa = !!(fk.data && fk.data.totp && fk.data.totp.length);
  el.innerHTML = '<div class="grid-2"><div id="kProfil"></div><div id="kSandi"></div><div id="kMfa"></div><div id="kSesi"></div></div>';
  buatForm($('#kProfil', el), {
    judul: 'Profil saya', tombol: 'Simpan profil',
    fields: [{ k: 'nama', l: 'Nama', t: 'text', req: 1, def: sa.nama || S.profil.nama }, { k: 'no_hp', l: 'Nomor HP', t: 'text', def: sa.no_hp || '' }, { k: 'tema', l: 'Tampilan', t: 'sel', o: [['otomatis', 'Otomatis (ikut perangkat)'], ['terang', 'Terang'], ['gelap', 'Gelap']], def: modeTema() }],
    atas: '<p class="mut kecil">Email: <b>' + esc(S.profil.email) + '</b> · Peran: <b>' + esc(S.profil.peran) + '</b></p>',
    onSubmit: async v => { await rpc('ubah_profil_saya', { p_nama: v.nama, p_no_hp: v.no_hp, p_tema: v.tema }); setTema(v.tema); S.profil.nama = v.nama; $('#penggunaNama').textContent = v.nama + ' (' + S.profil.peran + ')'; return 'Profil tersimpan.'; },
    setelah: host => { $('#f_nama', host).value = S.profil.nama || ''; $('#f_no_hp', host).value = sa.no_hp || ''; $('#f_tema', host).value = modeTema(); }
  });
  buatForm($('#kSandi', el), {
    judul: 'Ganti kata sandi', tombol: 'Ganti kata sandi', atas: '<p class="mut kecil">Minimal 10 karakter, mengandung huruf dan angka.</p>',
    fields: [{ k: 'lama', l: 'Kata sandi sekarang', t: 'password', req: 1 }, { k: 'baru', l: 'Kata sandi baru', t: 'password', req: 1 }, { k: 'ulang', l: 'Ulangi kata sandi baru', t: 'password', req: 1 }],
    onSubmit: async v => {
      if (v.baru !== v.ulang) throw new Error('Kata sandi baru tidak sama.');
      if (!kuatSandi(v.baru)) throw new Error('Kata sandi baru terlalu lemah: minimal 10 karakter, harus ada huruf dan angka.');
      const cek = await sb.auth.signInWithPassword({ email: S.profil.email, password: v.lama });
      if (cek.error) throw new Error('Kata sandi sekarang salah.');
      const u = await sb.auth.updateUser({ password: v.baru }); if (u.error) throw new Error(ramahGalat(u.error.message));
      rpc('catat_aktivitas', { p_aksi: 'ganti_sandi', p_ket: 'Kata sandi diganti' }).catch(() => { });
      return 'Kata sandi diganti.';
    }
  });
  $('#kMfa', el).innerHTML = card('Verifikasi dua langkah (TOTP)', '<p class="mut">Status: <b>' + (aktifMfa ? 'Aktif' : 'Belum aktif') + '</b>. ' + ((S.keamanan || {}).wajib_mfa ? 'Kebijakan perusahaan mewajibkannya untuk Admin dan Keuangan.' : 'Disarankan untuk Admin dan Keuangan.') + '</p><div class="aksi">' +
    (aktifMfa ? '<button class="btn btn-bahaya btn-kecil" id="mfMati" type="button">Matikan</button>' : '<button class="btn" id="mfHidup" type="button">Aktifkan</button>') + '</div>');
  const h = $('#mfHidup', el); if (h) h.onclick = () => daftarkanMfa(() => HALAMAN['akun/saya'](el));
  const mm = $('#mfMati', el);
  if (mm) mm.onclick = async () => {
    if (!(await konfirmasi('Matikan verifikasi dua langkah? Akun Anda menjadi kurang aman.', { bahaya: true, ya: 'Matikan' }))) return;
    const r = await sb.auth.mfa.unenroll({ factorId: fk.data.totp[0].id }); if (r.error) { toast(r.error.message, false); return; }
    toast('Verifikasi dua langkah dimatikan.', true); HALAMAN['akun/saya'](el);
  };
  $('#kSesi', el).innerHTML = card('Sesi', '<p class="mut kecil">Masuk terakhir: ' + (S.user && S.user.last_sign_in_at ? new Date(S.user.last_sign_in_at).toLocaleString('id-ID') : '-') + '<br>Keluar otomatis setelah ' + ((S.keamanan || {}).batas_diam_menit || 20) + ' menit tidak aktif.</p><div class="aksi"><button class="btn btn-bahaya btn-besar" id="akKeluar" type="button">Keluar</button></div>');
  $('#akKeluar', el).onclick = keluar;
};

/* ---------- hak akses fitur (ditentukan Admin) ---------- */
const FITUR_HAK = [['impor', 'Impor data'], ['edit_massal', 'Edit massal'], ['batal_massal', 'Batalkan massal'], ['ekspor_mentah', 'Ekspor data mentah'], ['backup', 'Backup data'], ['koreksi', 'Koreksi / ubah angka transaksi'], ['hapus_master', 'Hapus permanen']];
HALAMAN['setting/hak'] = async el => {
  const rows = await db(sb.from('hak_fitur').select('*')), ada = {};
  rows.forEach(r => { ada[r.peran + '|' + r.fitur] = r.boleh; });
  const peran = ['keuangan', 'manajemen', 'supervisor', 'operator'];
  el.innerHTML = card('Hak akses fitur sensitif', '<p class="mut">Admin selalu memiliki semua hak. Centang untuk mengizinkan peran lain. Perubahan berlaku segera dan dicatat di log audit.</p><div class="tabel-wrap"><table class="tbl"><thead><tr><th>Fitur</th>' + peran.map(p => '<th>' + p + '</th>').join('') + '</tr></thead><tbody>' +
    FITUR_HAK.map(f => '<tr><td>' + esc(f[1]) + '</td>' + peran.map(p => '<td><input type="checkbox" data-p="' + p + '" data-f="' + f[0] + '"' + (ada[p + '|' + f[0]] ? ' checked' : '') + ' aria-label="' + esc(f[1] + ' untuk ' + p) + '"></td>').join('') + '</tr>').join('') + '</tbody></table></div>');
  $$('input[data-p]', el).forEach(c => c.onchange = async () => {
    try { await db(sb.from('hak_fitur').upsert({ peran: c.dataset.p, fitur: c.dataset.f, boleh: c.checked })); toast('Hak diperbarui.', true); }
    catch (e) { c.checked = !c.checked; toast(e.message, false); }
  });
};

/* ---------- keamanan: keluar otomatis dan kewajiban MFA ---------- */
HALAMAN['setting/keamanan'] = async el => {
  const ks = await rpc('status_keamanan'), fk = await sb.auth.mfa.listFactors(), sayaMfa = !!(fk.data && fk.data.totp && fk.data.totp.length) && ks.aal === 'aal2';
  buatForm(el, {
    judul: 'Pengaturan keamanan', tombol: 'Simpan',
    atas: '<div class="msg msg-wn">Sebelum mewajibkan verifikasi dua langkah, pastikan akun Anda sendiri sudah mengaktifkannya (menu Akun Saya). Tanpa itu Anda akan terkunci. ' + (sayaMfa ? 'Akun Anda sudah memakai verifikasi dua langkah.' : '<b>Akun Anda belum terverifikasi dua langkah pada sesi ini.</b>') + '</div>',
    fields: [{ k: 'idle', l: 'Keluar otomatis setelah tidak aktif (menit)', t: 'num', req: 1, def: String(ks.batas_diam_menit) }, { k: 'mfa', l: 'Wajibkan verifikasi dua langkah untuk Admin dan Keuangan', t: 'check', def: ks.wajib_mfa, w: 'penuh' }],
    onSubmit: async v => {
      if (v.idle < 1 || v.idle > 600) throw new Error('Batas diam harus antara 1 dan 600 menit.');
      if (v.mfa && !sayaMfa) throw new Error('Aktifkan dan verifikasi dua langkah di akun Anda sendiri terlebih dahulu.');
      await simpanPengaturan('batas_diam_menit', String(Math.round(v.idle))); await simpanPengaturan('wajib_mfa', v.mfa ? '1' : '0');
      rpc('catat_aktivitas', { p_aksi: 'ubah_keamanan', p_ket: 'wajib_mfa=' + (v.mfa ? 1 : 0) + ', idle=' + v.idle }).catch(() => { });
      return 'Pengaturan keamanan tersimpan.';
    }
  });
};

/* ---------- manajemen pengguna lewat fungsi server (kunci service hanya di server) ---------- */
HALAMAN['setting/pengguna'] = async el => {
  const isi = document.createElement('div'); el.appendChild(isi);
  async function muat() {
    const rows = await db(sb.from('profil_pengguna').select('*').order('dibuat', { ascending: false }));
    isi.innerHTML = card('Pengguna', '<p class="mut kecil">Akun dibuat oleh Admin (pendaftaran mandiri dimatikan). Tautkan pengguna ke karyawan agar bisa absen dan melihat laporan pribadinya.</p><div class="aksi"><button class="btn" id="usBaru" type="button">+ Buat pengguna</button></div>' +
      '<div class="tabel-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Karyawan</th><th>Status</th><th></th></tr></thead><tbody>' + rows.map(r => '<tr><td>' + esc(r.nama) + '</td><td>' + esc(r.email) + '</td><td>' + esc(r.peran) + '</td><td>' + esc(r.karyawan_id ? namaDari('karyawan', r.karyawan_id) : '') + '</td><td>' + (r.aktif ? 'Aktif' : 'Nonaktif') + '</td><td class="aksi-sel"><button class="btn btn-kecil btn-alt" data-ubah="' + r.id + '" type="button">Ubah</button> <button class="btn btn-kecil btn-alt" data-sandi="' + r.id + '" type="button">Reset sandi</button>' + (r.id === S.user.id ? '' : ' <button class="btn btn-kecil ' + (r.aktif ? 'btn-bahaya' : '') + '" data-aktif="' + r.id + '" data-ke="' + (r.aktif ? 0 : 1) + '" type="button">' + (r.aktif ? 'Nonaktifkan' : 'Aktifkan') + '</button>') + '</td></tr>').join('') + '</tbody></table></div>');
    const form = r => {
      const baru = !r, m = modal('<h3 class="h3">' + (baru ? 'Buat pengguna' : 'Ubah pengguna') + '</h3><div class="grid-form">' + [
        { k: 'email', l: 'Email', t: 'text', req: 1, def: r ? r.email : '' }, { k: 'nama', l: 'Nama', t: 'text', def: r ? r.nama : '' },
        { k: 'peran', l: 'Peran', t: 'sel', o: ['admin', 'keuangan', 'manajemen', 'supervisor', 'operator'], req: 1, def: r ? r.peran : 'operator' }, { k: 'karyawan_id', l: 'Tautan karyawan', t: 'sel', o: karyawanOpsi, def: r ? r.karyawan_id : '' }]
        .concat(baru ? [{ k: 'password', l: 'Kata sandi awal (min. 10, huruf dan angka)', t: 'password', req: 1 }] : []).map(fieldHtml).join('') + '</div><div id="usPesan"></div><div class="rata-kanan"><button class="btn btn-alt" data-tutup type="button">Batal</button> <button class="btn" id="usSimpan" type="button">Simpan</button></div>');
      if (!baru) $('#f_email', m).disabled = true;
      $('#usSimpan', m).onclick = async () => {
        const v = { email: $('#f_email', m).value.trim(), nama: $('#f_nama', m).value.trim(), peran: $('#f_peran', m).value, karyawan_id: $('#f_karyawan_id', m).value || null };
        try {
          await hidupkan($('#usSimpan', m), async () => {
            if (baru) { const p = $('#f_password', m).value; if (!kuatSandi(p)) throw new Error('Kata sandi minimal 10 karakter dan harus ada huruf dan angka.'); await urlPengguna({ aksi: 'buat', email: v.email, password: p, nama: v.nama, peran: v.peran, karyawan_id: v.karyawan_id ? Number(v.karyawan_id) : null }); }
            else await db(sb.from('profil_pengguna').update({ nama: v.nama, peran: v.peran, karyawan_id: v.karyawan_id }).eq('id', r.id));
          });
          m.remove(); toast('Tersimpan.', true); muat();
        } catch (e) { $('#usPesan', m).innerHTML = pesanGalat(e); }
      };
    };
    $('#usBaru', isi).onclick = () => form(null);
    $$('[data-ubah]', isi).forEach(b => b.onclick = () => form(rows.find(x => x.id === b.dataset.ubah)));
    $$('[data-sandi]', isi).forEach(b => b.onclick = () => {
      const m = modal('<h3 class="h3">Reset kata sandi</h3><input id="rsP" type="password" class="inp" placeholder="Kata sandi baru (min. 10, huruf dan angka)"><div id="rsH"></div><div class="rata-kanan"><button class="btn btn-alt" data-tutup type="button">Batal</button> <button class="btn" id="rsOk" type="button">Reset</button></div>');
      $('#rsOk', m).onclick = async () => { try { const p = $('#rsP', m).value; if (!kuatSandi(p)) throw new Error('Kata sandi terlalu lemah.'); await hidupkan($('#rsOk', m), () => urlPengguna({ aksi: 'reset_sandi', id: b.dataset.sandi, password: p })); m.remove(); toast('Kata sandi direset.', true); } catch (e) { $('#rsH', m).innerHTML = pesanGalat(e); } };
    });
    $$('[data-aktif]', isi).forEach(b => b.onclick = async () => { try { await urlPengguna({ aksi: 'aktif', id: b.dataset.aktif, aktif: b.dataset.ke === '1' }); toast('Status diperbarui.', true); muat(); } catch (e) { toast(e.message, false); } });
  }
  await muat();
};

/* ---------- laporan tabel dengan cari, filter kolom, urut, halaman ---------- */
function laporanTabel(kunci, o) {
  HALAMAN['laporan/' + kunci] = async el => {
    const isi = document.createElement('div');
    const muat = async () => {
      isi.innerHTML = kerangka;
      try {
        const h = await rpc(o.rpc, o.args()), m = modelDari(h, o.sub ? o.sub() : []);
        isi.innerHTML = ''; isi.appendChild(barEkspor(async () => m));
        const tb = document.createElement('div'); tb.className = 'card'; tb.innerHTML = '<div class="card-kepala"><h2 class="h2">' + esc(h.judul) + '</h2></div><div class="ti-host"></div>'; isi.appendChild(tb);
        tabelInteraktif($('.ti-host', tb), m, { ukuran: 100 });
      } catch (e) { isi.innerHTML = pesanGalat(e); }
    };
    if (o.mode !== 'none') filterRentang(el, muat, { satu: o.mode === 'tgl' });
    el.appendChild(isi); await muat();
  };
}
