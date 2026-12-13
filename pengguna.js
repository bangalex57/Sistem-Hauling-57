// Fungsi server Vercel: manajemen pengguna oleh Admin. Kunci service_role hanya ada di variabel lingkungan server
// (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) dan tidak pernah dikirim ke browser.
const PERAN = ['admin', 'keuangan', 'manajemen', 'supervisor', 'operator'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const sandiKuat = p => typeof p === 'string' && p.length >= 10 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);

function buatHandler(dep) {
  const f = dep.fetch, env = dep.env;
  return async function handler(req, res) {
    const kirim = (kode, obj) => { res.statusCode = kode; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
    try {
      if (req.method !== 'POST') return kirim(405, { galat: 'Metode tidak diizinkan.' });
      const URL = env.SUPABASE_URL, KUNCI = env.SUPABASE_SERVICE_ROLE_KEY;
      if (!URL || !KUNCI) return kirim(500, { galat: 'Server belum dikonfigurasi (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).' });
      const auth = String(req.headers.authorization || ''), m = /^Bearer\s+([\w\-.]+)$/.exec(auth);
      if (!m) return kirim(401, { galat: 'Tidak ada sesi.' });
      const token = m[1], h = { apikey: KUNCI, Authorization: 'Bearer ' + KUNCI, 'Content-Type': 'application/json' };
      // 1. siapa pemanggil
      const u = await f(URL + '/auth/v1/user', { headers: { apikey: KUNCI, Authorization: 'Bearer ' + token } });
      if (!u.ok) return kirim(401, { galat: 'Sesi tidak valid.' });
      const user = await u.json(); if (!user || !UUID.test(user.id || '')) return kirim(401, { galat: 'Sesi tidak valid.' });
      // 2. harus Admin aktif
      const pr = await (await f(URL + '/rest/v1/profil_pengguna?id=eq.' + user.id + '&select=peran,aktif', { headers: h })).json();
      if (!Array.isArray(pr) || !pr[0] || pr[0].peran !== 'admin' || !pr[0].aktif) return kirim(403, { galat: 'Hanya Admin yang boleh mengelola pengguna.' });
      // 3. bila MFA diwajibkan, token harus AAL2
      const set = await (await f(URL + '/rest/v1/pengaturan?kunci=eq.wajib_mfa&select=nilai', { headers: h })).json();
      if (Array.isArray(set) && set[0] && set[0].nilai === '1') {
        let aal = 'aal1'; try { aal = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).aal || 'aal1'; } catch (e) { /* tetap aal1 */ }
        if (aal !== 'aal2') return kirim(403, { galat: 'Verifikasi dua langkah diperlukan.' });
      }
      const b = req.body && typeof req.body === 'object' ? req.body : {};
      const catat = (aksi, rinci) => f(URL + '/rest/v1/log_audit', { method: 'POST', headers: Object.assign({ Prefer: 'return=minimal' }, h), body: JSON.stringify({ user_id: user.id, tabel: 'aktivitas', aksi: 'admin_pengguna', baris_id: '', baru: Object.assign({ aksi: aksi }, rinci) }) });
      if (b.aksi === 'buat') {
        const email = String(b.email || '').trim().toLowerCase();
        if (!EMAIL.test(email) || email.length > 200) return kirim(400, { galat: 'Email tidak valid.' });
        if (!sandiKuat(b.password)) return kirim(400, { galat: 'Kata sandi minimal 10 karakter dan harus ada huruf dan angka.' });
        if (PERAN.indexOf(b.peran) < 0) return kirim(400, { galat: 'Peran tidak valid.' });
        const kar = b.karyawan_id === null || b.karyawan_id === undefined ? null : Number(b.karyawan_id);
        if (kar !== null && !Number.isInteger(kar)) return kirim(400, { galat: 'Tautan karyawan tidak valid.' });
        const nama = String(b.nama || email.split('@')[0]).trim().slice(0, 100);
        const c = await f(URL + '/auth/v1/admin/users', { method: 'POST', headers: h, body: JSON.stringify({ email: email, password: b.password, email_confirm: true, user_metadata: { nama: nama } }) });
        const cj = await c.json();
        if (!c.ok) return kirim(c.status === 422 || /already|registered/i.test(JSON.stringify(cj)) ? 409 : 400, { galat: /already|registered/i.test(JSON.stringify(cj)) ? 'Email sudah terdaftar.' : 'Gagal membuat akun.' });
        const p = await f(URL + '/rest/v1/profil_pengguna?id=eq.' + cj.id, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, h), body: JSON.stringify({ peran: b.peran, aktif: true, karyawan_id: kar, nama: nama }) });
        if (!p.ok) return kirim(500, { galat: 'Akun dibuat tetapi profil gagal diatur. Atur manual di Pengaturan > Pengguna.' });
        await catat('buat', { id: cj.id, email: email, peran: b.peran });
        return kirim(200, { ok: true, id: cj.id });
      }
      if (b.aksi === 'reset_sandi') {
        if (!UUID.test(b.id || '')) return kirim(400, { galat: 'ID pengguna tidak valid.' });
        if (!sandiKuat(b.password)) return kirim(400, { galat: 'Kata sandi minimal 10 karakter dan harus ada huruf dan angka.' });
        const r = await f(URL + '/auth/v1/admin/users/' + b.id, { method: 'PUT', headers: h, body: JSON.stringify({ password: b.password }) });
        if (!r.ok) return kirim(400, { galat: 'Gagal mereset kata sandi.' });
        await catat('reset_sandi', { id: b.id }); return kirim(200, { ok: true });
      }
      if (b.aksi === 'aktif') {
        if (!UUID.test(b.id || '')) return kirim(400, { galat: 'ID pengguna tidak valid.' });
        if (typeof b.aktif !== 'boolean') return kirim(400, { galat: 'Status tidak valid.' });
        if (b.id === user.id && !b.aktif) return kirim(400, { galat: 'Anda tidak bisa menonaktifkan akun sendiri.' });
        const p = await f(URL + '/rest/v1/profil_pengguna?id=eq.' + b.id, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, h), body: JSON.stringify({ aktif: b.aktif }) });
        const a = await f(URL + '/auth/v1/admin/users/' + b.id, { method: 'PUT', headers: h, body: JSON.stringify({ ban_duration: b.aktif ? 'none' : '876000h' }) });
        if (!p.ok || !a.ok) return kirim(400, { galat: 'Gagal mengubah status pengguna.' });
        await catat('aktif', { id: b.id, aktif: b.aktif }); return kirim(200, { ok: true });
      }
      return kirim(400, { galat: 'Aksi tidak dikenal.' });
    } catch (e) { return kirim(500, { galat: 'Terjadi kesalahan di server.' }); }
  };
}
module.exports = buatHandler({ fetch: (...a) => globalThis.fetch(...a), env: process.env });
module.exports.buatHandler = buatHandler;
