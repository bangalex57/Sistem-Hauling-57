const { buatHandler } = require('../api/pengguna.js');
let ok = 0, gagal = 0; const cek = (n, k, i) => { if (k) ok++; else gagal++; console.log((k ? 'OK    ' : 'GAGAL ') + n + (!k && i ? '  -> ' + JSON.stringify(i).slice(0, 200) : '')); };
const ADMIN = '11111111-1111-4111-8111-111111111111', LAIN = '22222222-2222-4222-8222-222222222222';
function dunia(opsi) {
  opsi = opsi || {}; const log = [], profil = { [ADMIN]: { peran: 'admin', aktif: true }, [LAIN]: { peran: 'operator', aktif: true } };
  const aal = opsi.aal || 'aal1', token = 't.' + Buffer.from(JSON.stringify({ aal: aal })).toString('base64url') + '.s';
  const fetchTiruan = async (url, o) => {
    o = o || {}; const hdr = o.headers || {}; log.push({ url: url.replace('https://x.supabase.co', ''), method: o.method || 'GET', auth: hdr.Authorization, apikey: hdr.apikey, body: o.body });
    const j = (s, d) => ({ ok: s < 300, status: s, json: async () => d });
    if (url.endsWith('/auth/v1/user')) return /Bearer t\./.test(hdr.Authorization) ? j(200, { id: opsi.sebagai || ADMIN }) : j(401, {});
    if (url.includes('/rest/v1/profil_pengguna?id=eq.') && !o.method) { const id = url.match(/eq\.([0-9a-f-]{36})/)[1]; return j(200, profil[id] ? [profil[id]] : []); }
    if (url.includes('/rest/v1/pengaturan')) return j(200, [{ nilai: opsi.wajibMfa ? '1' : '0' }]);
    if (url.endsWith('/auth/v1/admin/users') && o.method === 'POST') { const b = JSON.parse(o.body); if (b.email === 'ada@x.id') return j(422, { msg: 'User already registered' }); return j(200, { id: '33333333-3333-4333-8333-333333333333', email: b.email }); }
    if (url.includes('/auth/v1/admin/users/') && o.method === 'PUT') return j(200, {});
    if (url.includes('/rest/v1/profil_pengguna?id=eq.') && o.method === 'PATCH') return j(204, {});
    if (url.endsWith('/rest/v1/log_audit')) return j(201, {});
    return j(404, {});
  };
  const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'RAHASIA-SERVICE-KEY' };
  return { log, token, h: buatHandler({ fetch: fetchTiruan, env: opsi.tanpaEnv ? {} : env }) };
}
async function panggil(w, body, o) { o = o || {}; const res = { sk: 0, body: '', headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } }; await w.h({ method: o.method || 'POST', headers: o.tanpaAuth ? {} : { authorization: 'Bearer ' + (o.token || w.token) }, body: body }, res); return { status: res.statusCode, json: JSON.parse(res.body || '{}'), mentah: res.body, headers: res.headers }; }
(async () => {
  let w = dunia(), r = await panggil(w, { aksi: 'buat', email: ' Baru@X.id ', password: 'SandiKuat123', nama: 'Baru', peran: 'operator', karyawan_id: 5 });
  cek('Admin membuat akun: email dinormalkan, sudah terkonfirmasi', r.status === 200 && r.json.ok && w.log.some(l => l.url === '/auth/v1/admin/users' && JSON.parse(l.body).email === 'baru@x.id' && JSON.parse(l.body).email_confirm === true), r);
  cek('Profil diatur: peran, aktif, tautan karyawan', w.log.some(l => l.method === 'PATCH' && JSON.parse(l.body).peran === 'operator' && JSON.parse(l.body).aktif === true && JSON.parse(l.body).karyawan_id === 5));
  cek('Kunci service tidak bocor di respons', !r.mentah.includes('RAHASIA') && !JSON.stringify(r.headers).includes('RAHASIA'));
  cek('Aktivitas dicatat ke log audit', w.log.some(l => l.url === '/rest/v1/log_audit' && JSON.parse(l.body).aksi === 'admin_pengguna'));
  r = await panggil(dunia(), { aksi: 'buat', email: 'ada@x.id', password: 'SandiKuat123', peran: 'operator' }); cek('Email sudah terdaftar dilaporkan (409)', r.status === 409, r);
  r = await panggil(dunia(), { aksi: 'buat', email: 'a@x.id', password: 'pendek', peran: 'operator' }); cek('Kata sandi lemah ditolak', r.status === 400 && /minimal 10/.test(r.json.galat), r);
  r = await panggil(dunia(), { aksi: 'buat', email: 'bukan-email', password: 'SandiKuat123', peran: 'operator' }); cek('Email tidak valid ditolak', r.status === 400, r);
  r = await panggil(dunia(), { aksi: 'buat', email: 'a@x.id', password: 'SandiKuat123', peran: 'superuser' }); cek('Peran tidak dikenal ditolak', r.status === 400, r);
  r = await panggil(dunia({ sebagai: LAIN }), { aksi: 'buat', email: 'a@x.id', password: 'SandiKuat123', peran: 'operator' }); cek('Non-Admin ditolak (403)', r.status === 403, r);
  r = await panggil(dunia(), { aksi: 'buat' }, { tanpaAuth: true }); cek('Tanpa token ditolak (401)', r.status === 401, r);
  r = await panggil(dunia(), { aksi: 'buat' }, { token: 'bukan.jwt' }); cek('Token tidak valid ditolak (401)', r.status === 401, r);
  r = await panggil(dunia(), {}, { method: 'GET' }); cek('Metode selain POST ditolak (405)', r.status === 405, r);
  r = await panggil(dunia({ tanpaEnv: true }), { aksi: 'buat' }); cek('Tanpa konfigurasi server memberi galat jelas (500)', r.status === 500, r);
  r = await panggil(dunia({ wajibMfa: true, aal: 'aal1' }), { aksi: 'buat', email: 'a@x.id', password: 'SandiKuat123', peran: 'operator' }); cek('MFA wajib: token AAL1 ditolak', r.status === 403 && /dua langkah/.test(r.json.galat), r);
  r = await panggil(dunia({ wajibMfa: true, aal: 'aal2' }), { aksi: 'buat', email: 'a@x.id', password: 'SandiKuat123', peran: 'operator' }); cek('MFA wajib: token AAL2 diterima', r.status === 200, r);
  w = dunia(); r = await panggil(w, { aksi: 'reset_sandi', id: LAIN, password: 'SandiBaru12345' }); cek('Reset kata sandi', r.status === 200 && w.log.some(l => l.method === 'PUT' && JSON.parse(l.body).password === 'SandiBaru12345'), r);
  r = await panggil(dunia(), { aksi: 'reset_sandi', id: "1'; drop table x;--", password: 'SandiBaru12345' }); cek('ID bukan UUID ditolak (anti injeksi)', r.status === 400, r);
  r = await panggil(dunia(), { aksi: 'aktif', id: ADMIN, aktif: false }); cek('Admin tidak bisa menonaktifkan dirinya', r.status === 400, r);
  w = dunia(); r = await panggil(w, { aksi: 'aktif', id: LAIN, aktif: false }); cek('Nonaktifkan: profil nonaktif dan akun diblokir login', r.status === 200 && w.log.some(l => l.method === 'PUT' && JSON.parse(l.body).ban_duration === '876000h') && w.log.some(l => l.method === 'PATCH' && JSON.parse(l.body).aktif === false), r);
  w = dunia(); r = await panggil(w, { aksi: 'aktif', id: LAIN, aktif: true }); cek('Aktifkan: blokir dicabut', w.log.some(l => l.method === 'PUT' && JSON.parse(l.body).ban_duration === 'none'));
  r = await panggil(dunia(), { aksi: 'hapus_semua' }); cek('Aksi tidak dikenal ditolak', r.status === 400, r);
  console.log('\nRINGKAS: ' + ok + ' OK, ' + gagal + ' GAGAL'); process.exit(gagal ? 1 : 0);
})();
