
/* ===================== TAHAP A (2): menu data/akun, login aman, MFA, keluar otomatis, keluar di HP ===================== */
(() => {
  const st = MENU.find(s => s.id === 'setting');
  st.v.push(['hak', 'Hak Akses Fitur', [A]], ['keamanan', 'Keamanan', [A]]);
  MENU.push({ id: 'data', n: 'Data', i: '⇅', v: [['kelola', 'Kelola Transaksi', [A, K, V]], ['impor', 'Impor Data', [A, K, V]], ['riwayat', 'Riwayat Impor', [A, K]], ['ekspor', 'Ekspor Data Mentah', [A, K]], ['backup', 'Backup Data', [A]]] });
  MENU.push({ id: 'akun', n: 'Akun Saya', i: '◉', v: [['saya', 'Profil dan Keamanan', SEMUA]] });
})();
function renderSidebar() {
  const m = menuUntukPeran(), aktif = (location.hash || '').split('/');
  const html = m.map(s => '<div class="grup"><button class="grup-judul" type="button" data-g="' + s.id + '"><span class="ikon">' + s.i + '</span>' + esc(s.n) + '<span class="panah">' + (aktif[1] === s.id ? '▾' : '▸') + '</span></button><div class="grup-isi" ' + (aktif[1] === s.id ? '' : 'hidden') + '>' +
    s.v.map(v => '<a href="#/' + s.id + '/' + v[0] + '" class="tautan ' + (aktif[1] === s.id && aktif[2] === v[0] ? 'aktif' : '') + '">' + esc(v[1]) + '</a>').join('') + '</div></div>').join('');
  ['#nav', '#navMobile'].forEach(sel => {
    const el = $(sel); el.innerHTML = html;
    $$('.grup-judul', el).forEach(b => b.onclick = () => { const isi = b.nextElementSibling; isi.hidden = !isi.hidden; $('.panah', b).textContent = isi.hidden ? '▸' : '▾'; });
  });
  $$('#navMobile a').forEach(a => a.onclick = () => $('#drawer').classList.remove('buka'));
  $('#navMobile').insertAdjacentHTML('beforeend', '<div class="side-foot"><button class="btn btn-alt btn-kecil" type="button" id="temaBtnM">Tema: ' + modeTema() + '</button><button class="btn btn-bahaya btn-kecil" type="button" id="keluarBtnM">Keluar</button></div>');
  $('#temaBtnM').onclick = () => { siklusTema(); $('#temaBtnM').textContent = 'Tema: ' + modeTema(); };
  $('#keluarBtnM').onclick = keluar;
  const cepat = boleh([A, K, M]) ? [['dashboard/keuangan', 'Beranda', '▦'], ['inputan/absensi', 'Absen', '◉'], ['laporan/lr', 'Laporan', '▤']] : [['inputan/absensi', 'Absen', '◉'], ['inputan/produksi', 'Produksi', '⛟'], ['inputan/bbm', 'BBM', '⛽']];
  $('#bottom').innerHTML = cepat.map(c => '<a href="#/' + c[0] + '" class="bn ' + (location.hash === '#/' + c[0] ? 'aktif' : '') + '"><span>' + c[2] + '</span>' + c[1] + '</a>').join('') +
    '<a href="#/akun/saya" class="bn ' + (location.hash === '#/akun/saya' ? 'aktif' : '') + '"><span>☺</span>Akun</a><button class="bn" id="bnMenu" type="button"><span>☰</span>Menu</button>';
  $('#bnMenu').onclick = () => $('#drawer').classList.add('buka');
}
async function render() {
  if (!S.profil) return;
  let h = (location.hash || '').replace(/^#\//, '');
  if (!h || !HALAMAN[h]) { h = halamanAwal(); history.replaceState(null, '', '#/' + h); }
  const [sek, sub] = h.split('/'), item = (MENU.find(s => s.id === sek) || { v: [] }).v.find(v => v[0] === sub);
  if (!item || !boleh(item[2])) { toast('Menu ini tidak tersedia untuk peran Anda.', false); history.replaceState(null, '', '#/' + halamanAwal()); return render(); }
  $('#modals').innerHTML = '';              // dialog yang terbuka ditutup saat pindah halaman
  renderSidebar(); $('#judul').textContent = item[1];
  const main = $('#main'); main.innerHTML = kerangka; window.scrollTo(0, 0);
  try { main.innerHTML = ''; await HALAMAN[h](main); } catch (e) { main.innerHTML = pesanGalat(e); }
}
function siklusTema() { const urut = ['otomatis', 'terang', 'gelap'], n = urut[(urut.indexOf(modeTema()) + 1) % 3]; setTema(n); if (S.profil) rpc('ubah_profil_saya', { p_nama: null, p_no_hp: null, p_tema: n }).catch(() => { }); toast('Tema: ' + n, true); }

function layarLogin(pesan) {
  $('#login').hidden = false; $('#app').hidden = true;
  $('#login').innerHTML = '<div class="login-box"><div class="logo-kotak">H</div><h1 class="h1">Sistem Hauling</h1><p class="mut">Masuk dengan akun yang dibuatkan Admin.</p>' + (pesan ? '<div class="msg msg-wn">' + esc(pesan) + '</div>' : '') +
    '<form id="lgForm" autocomplete="on"><label class="lbl" for="lgE">Email</label><input id="lgE" class="inp" type="email" autocomplete="username" required><label class="lbl" for="lgP">Kata sandi</label><input id="lgP" class="inp" type="password" autocomplete="current-password" required>' +
    '<div class="aksi"><button class="btn btn-besar" id="lgMasuk" type="submit">Masuk</button></div></form><div id="lgPesan"></div><p class="kecil mut">Lupa kata sandi atau belum punya akun? Hubungi Admin.</p></div>';
  $('#lgForm').onsubmit = async ev => {
    ev.preventDefault();
    try {
      await hidupkan($('#lgMasuk'), async () => {
        const r = await sb.auth.signInWithPassword({ email: $('#lgE').value.trim(), password: $('#lgP').value });
        if (r.error) throw new Error(/invalid login/i.test(r.error.message) ? 'Email atau kata sandi salah.' : ramahGalat(r.error.message));
      });
      await setelahMasuk();
    } catch (e) { $('#lgPesan').innerHTML = pesanGalat(e); }
  };
}
async function setelahMasuk() {
  const lv = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (lv.data && lv.data.nextLevel === 'aal2' && lv.data.currentLevel !== 'aal2') return layarMfa();
  await mulaiSesi();
}
function layarMfa() {
  $('#login').hidden = false; $('#app').hidden = true;
  $('#login').innerHTML = '<div class="login-box"><div class="logo-kotak">H</div><h1 class="h1">Verifikasi dua langkah</h1><p class="mut">Masukkan 6 angka dari aplikasi autentikator Anda.</p><form id="mfForm"><input id="mfKode" class="inp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required>' +
    '<div class="aksi"><button class="btn btn-besar" id="mfOk" type="submit">Verifikasi</button> <button class="btn btn-alt" id="mfKeluar" type="button">Batal</button></div></form><div id="mfPesan"></div></div>';
  $('#mfKeluar').onclick = keluar;
  $('#mfForm').onsubmit = async ev => {
    ev.preventDefault();
    try {
      await hidupkan($('#mfOk'), async () => {
        const f = await sb.auth.mfa.listFactors(), fa = f.data && f.data.totp && f.data.totp[0];
        if (!fa) throw new Error('Faktor verifikasi tidak ditemukan.');
        const ch = await sb.auth.mfa.challenge({ factorId: fa.id }); if (ch.error) throw new Error(ch.error.message);
        const v = await sb.auth.mfa.verify({ factorId: fa.id, challengeId: ch.data.id, code: $('#mfKode').value.trim() });
        if (v.error) throw new Error('Kode salah atau kedaluwarsa.');
      });
      await mulaiSesi();
    } catch (e) { $('#mfPesan').innerHTML = pesanGalat(e); }
  };
}
async function daftarkanMfa(selesai) {
  const e = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Autentikator ' + new Date().toISOString().slice(0, 10) });
  if (e.error) { toast(e.error.message, false); return; }
  const m = modal('<h3 class="h3">Aktifkan verifikasi dua langkah</h3><p class="mut">Pindai kode QR dengan aplikasi autentikator (Google Authenticator, Authy, dll.), lalu masukkan 6 angka yang tampil.</p><div class="qr-kotak"><img src="' + esc(e.data.totp.qr_code) + '" alt="Kode QR" width="180" height="180"></div><p class="kecil mut">Atau masukkan kunci manual: <b>' + esc(e.data.totp.secret) + '</b></p><input id="mfKode2" class="inp" inputmode="numeric" maxlength="6" placeholder="6 angka"><div class="rata-kanan"><button class="btn btn-alt" data-tutup type="button">Batal</button> <button class="btn" id="mfOk2" type="button">Aktifkan</button></div><div id="mfPesan2"></div>');
  $('[data-tutup]', m).addEventListener('click', () => { sb.auth.mfa.unenroll({ factorId: e.data.id }); });
  $('#mfOk2', m).onclick = async () => {
    try {
      await hidupkan($('#mfOk2', m), async () => {
        const ch = await sb.auth.mfa.challenge({ factorId: e.data.id }); if (ch.error) throw new Error(ch.error.message);
        const v = await sb.auth.mfa.verify({ factorId: e.data.id, challengeId: ch.data.id, code: $('#mfKode2', m).value.trim() });
        if (v.error) throw new Error('Kode salah. Coba lagi.');
        await sb.auth.refreshSession();
      });
      m.remove(); toast('Verifikasi dua langkah aktif.', true); if (selesai) selesai();
    } catch (er) { $('#mfPesan2', m).innerHTML = pesanGalat(er); }
  };
}
function layarWajibMfa() {
  $('#login').hidden = false; $('#app').hidden = true;
  $('#login').innerHTML = '<div class="login-box"><div class="logo-kotak">H</div><h1 class="h1">Wajib verifikasi dua langkah</h1><p class="mut">Kebijakan keamanan mewajibkan verifikasi dua langkah untuk peran Anda. Aktifkan sekarang untuk melanjutkan.</p><div class="aksi"><button class="btn btn-besar" id="mfDaftar" type="button">Aktifkan sekarang</button> <button class="btn btn-alt" id="mfKeluar2" type="button">Keluar</button></div></div>';
  $('#mfKeluar2').onclick = keluar; $('#mfDaftar').onclick = () => daftarkanMfa(() => mulaiSesi());
}
let idleTimer = null;
function mulaiIdle(menit) {
  const batas = Math.max(0.02, Number(menit) || 20) * 60000, reset = () => { clearTimeout(idleTimer); idleTimer = setTimeout(async () => { toast('Keluar otomatis karena tidak aktif.', 2); await keluar(); }, batas); };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev => window.addEventListener(ev, reset, { passive: true })); reset();
}
async function keluar() { clearTimeout(idleTimer); try { await sb.auth.signOut(); } catch (e) { /* abaikan */ } S.user = null; S.profil = null; S.opsi = null; location.hash = ''; layarLogin(); }
async function mulaiSesi() {
  const s = await sb.auth.getSession();
  if (!s.data.session) return layarLogin();
  S.user = s.data.session.user;
  const pr = await sb.from('profil_pengguna').select('*').eq('id', S.user.id).maybeSingle();
  if (pr.error || !pr.data) return layarLogin('Profil tidak ditemukan. Hubungi Admin.');
  S.profil = pr.data;
  if (!S.profil.aktif) {
    $('#login').hidden = false; $('#app').hidden = true;
    $('#login').innerHTML = '<div class="login-box"><h1 class="h1">Akun belum aktif</h1><p class="mut">Akun ' + esc(S.profil.email) + ' belum diaktifkan. Hubungi Admin, lalu muat ulang halaman ini.</p><div class="aksi"><button class="btn btn-alt" id="lgKeluar">Keluar</button></div></div>';
    $('#lgKeluar').onclick = keluar; return;
  }
  let ks = null; try { ks = await rpc('status_keamanan'); } catch (e) { /* offline */ }
  S.keamanan = ks || { wajib_mfa: false, batas_diam_menit: 20, aal: 'aal1' };
  if (S.keamanan.wajib_mfa && ['admin', 'keuangan'].indexOf(S.profil.peran) >= 0 && S.keamanan.aal !== 'aal2') {
    const f = await sb.auth.mfa.listFactors();
    return (f.data && f.data.totp && f.data.totp.length) ? layarMfa() : layarWajibMfa();
  }
  await muatOpsi();
  if (S.opsi && S.opsi.saya && S.opsi.saya.tema) { localStorage.setItem('tema', S.opsi.saya.tema); terapkanTema(); }
  $('#login').hidden = true; $('#app').hidden = false;
  $('#penggunaNama').textContent = (S.profil.nama || S.profil.email) + ' (' + S.profil.peran + ')';
  indikator(); sinkronAntrian(); mulaiIdle(S.keamanan.batas_diam_menit);
  rpc('catat_aktivitas', { p_aksi: 'masuk', p_ket: 'Login berhasil' }).catch(() => { });
  if (!location.hash) location.hash = '#/' + halamanAwal();
  render();
}
async function boot() {
  terapkanTema();
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', terapkanTema);
  $('#temaBtn').onclick = siklusTema; $('#keluarBtn').onclick = keluar;
  $('#hamburger').onclick = () => $('#drawer').classList.add('buka'); $('#drawerTutup').onclick = () => $('#drawer').classList.remove('buka');
  window.addEventListener('hashchange', render);
  window.addEventListener('online', () => { indikator(); sinkronAntrian(); }); window.addEventListener('offline', indikator);
  setInterval(() => { if (navigator.onLine) sinkronAntrian(); }, 60000);
  const c = konfigurasi();
  if (!c.ok) return layarKonfigurasi();
  sb = window.supabase.createClient(c.u, c.k, { auth: { persistSession: true, autoRefreshToken: true } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* PWA opsional */ });
  const s = await sb.auth.getSession();
  if (s.data.session) await setelahMasuk(); else layarLogin();
}
