
/* ===================== TAHAP A (1): pembantu murni, berkas masuk, tema, tombol hidup, tabel interaktif ===================== */
const kunciKolom = s => String(s === null || s === undefined ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
// cegah injeksi rumus saat berkas dibuka di Excel: sel teks berawalan = + - @ diberi tanda petik
const amanSel = v => { const s = v === null || v === undefined ? '' : String(v); return /^[=+\-@\t\r]/.test(s) && isNaN(Number(s)) ? "'" + s : s; };
const bersihTeks = v => String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, 500);
function parseCsv(teks) {
  const baris = teks.split(/\r\n|\n|\r/).filter((x, i, a) => !(x === '' && i === a.length - 1)), contoh = baris.slice(0, 5).join('\n');
  const pemisah = (contoh.match(/;/g) || []).length > (contoh.match(/,/g) || []).length ? ';' : ',';
  const out = []; let sel = '', row = [], q = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (q) { if (c === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else q = false; } else sel += c; }
    else if (c === '"') q = true;
    else if (c === pemisah) { row.push(sel); sel = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(sel); sel = ''; out.push(row); row = []; }
    else sel += c;
  }
  if (sel !== '' || row.length) { row.push(sel); out.push(row); }
  return out;
}
function tglIso(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && v > 20000 && v < 90000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000); return d.toISOString().slice(0, 10); }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + p2(m[2]) + '-' + p2(m[3]);
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); if (m) return m[3] + '-' + p2(m[2]) + '-' + p2(m[1]);
  if (/^\d{5}$/.test(s)) return tglIso(Number(s));
  return null;
}
function jamIso(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && v >= 0 && v < 1) { const mnt = Math.round(v * 1440); return p2(Math.floor(mnt / 60)) + ':' + p2(mnt % 60); }
  const m = String(v).trim().match(/^(\d{1,2})[:.](\d{2})/); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? p2(m[1]) + ':' + m[2] : null;
}
// t: tabel 2 dimensi, baris pertama = judul kolom. cfg: [{k, t:'t'|'n'|'d'|'h', wajib, alias}]
function normalisasiBaris(t, cfg) {
  const galat = [], baris = [];
  if (!t.length) return { baris: [], galat: ['Berkas kosong.'] };
  const kepala = t[0].map(kunciKolom), idx = {};
  cfg.forEach(c => { const al = [c.k].concat(c.alias || []).map(kunciKolom); const i = kepala.findIndex(h => al.indexOf(h) >= 0); idx[c.k] = i; if (i < 0 && c.wajib) galat.push('Kolom "' + c.k + '" tidak ditemukan pada baris judul.'); });
  if (galat.length) return { baris: [], galat: galat };
  for (let r = 1; r < t.length; r++) {
    const sumber = t[r]; if (!sumber || sumber.every(x => x === '' || x === null || x === undefined || String(x).trim() === '')) continue;
    const o = { _baris: baris.length + 1, _salah: [] };
    cfg.forEach(c => {
      const mentah = idx[c.k] >= 0 ? sumber[idx[c.k]] : '', kosong = mentah === '' || mentah === null || mentah === undefined || String(mentah).trim() === '';
      let v = null;
      if (!kosong) {
        if (c.t === 'n') { v = typeof mentah === 'number' ? mentah : angka(mentah); if (v === null) o._salah.push(c.k + ': angka tidak valid ("' + bersihTeks(mentah).slice(0, 30) + '")'); }
        else if (c.t === 'd') { v = tglIso(mentah); if (v === null) o._salah.push(c.k + ': tanggal tidak valid ("' + bersihTeks(mentah).slice(0, 30) + '")'); }
        else if (c.t === 'h') { v = jamIso(mentah); if (v === null) o._salah.push(c.k + ': jam tidak valid'); }
        else v = bersihTeks(mentah);
      }
      if (c.wajib && (v === null || v === '')) o._salah.push(c.k + ': wajib diisi');
      o[c.k] = v === '' ? null : v;
    });
    if (!o._salah.length) delete o._salah; else o._salah = o._salah.slice(0, 4);
    baris.push(o);
  }
  return { baris: baris, galat: galat };
}
function _u16(b, o) { return b[o] | (b[o + 1] << 8); }
function _u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
async function _inflate(data) { return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
async function bacaZip(buf, batasTotal) {
  const b = new Uint8Array(buf); let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (_u32(b, i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Berkas Excel tidak valid (bukan paket zip).');
  const n = _u16(b, eocd + 10); let p = _u32(b, eocd + 16), total = 0; const out = {};
  if (n > 500) throw new Error('Paket terlalu banyak berkas.');
  for (let i = 0; i < n; i++) {
    if (_u32(b, p) !== 0x02014b50) throw new Error('Direktori zip rusak.');
    const metode = _u16(b, p + 10), cs = _u32(b, p + 20), us = _u32(b, p + 24), nl = _u16(b, p + 28), el = _u16(b, p + 30), cl = _u16(b, p + 32), lo = _u32(b, p + 42);
    const nama = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl)); p += 46 + nl + el + cl;
    total += us; if (us > 40e6 || total > (batasTotal || 80e6)) throw new Error('Isi paket terlalu besar (kemungkinan bukan Excel biasa).');
    if (!/^xl\/(workbook\.xml|sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(nama)) continue;
    const ls = lo + 30 + _u16(b, lo + 26) + _u16(b, lo + 28), data = b.subarray(ls, ls + cs);
    out[nama] = new TextDecoder().decode(metode === 0 ? data : metode === 8 ? await _inflate(data) : (() => { throw new Error('Metode kompresi zip tidak didukung.'); })());
  }
  return out;
}
const _kolDariRef = ref => { const m = /^([A-Z]+)/.exec(ref || ''); let n = 0; if (m) for (const c of m[1]) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
async function bacaXlsx(buf) {
  const f = await bacaZip(buf), lembar = Object.keys(f).filter(k => /worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  if (!lembar.length) throw new Error('Tidak ada lembar kerja pada berkas Excel.');
  const strs = [];
  if (f['xl/sharedStrings.xml']) { const d = new DOMParser().parseFromString(f['xl/sharedStrings.xml'], 'application/xml'); Array.from(d.getElementsByTagName('si')).forEach(si => strs.push(Array.from(si.getElementsByTagName('t')).map(t => t.textContent).join(''))); }
  const doc = new DOMParser().parseFromString(f[lembar[0]], 'application/xml'), out = [];
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Isi lembar kerja tidak dapat dibaca.');
  Array.from(doc.getElementsByTagName('row')).forEach(r => {
    if (out.length > 20000) return; const rn = Number(r.getAttribute('r')) - 1, row = [];
    Array.from(r.getElementsByTagName('c')).forEach(c => {
      const i = _kolDariRef(c.getAttribute('r')), t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0]; let val = '';
      if (t === 's' && v) val = strs[Number(v.textContent)] || ''; else if (t === 'inlineStr' && is) val = Array.from(is.getElementsByTagName('t')).map(x => x.textContent).join('');
      else if (v) val = (t === 'str' || t === 'e') ? v.textContent : (t === 'b' ? (v.textContent === '1' ? 'ya' : 'tidak') : (isNaN(Number(v.textContent)) ? v.textContent : Number(v.textContent)));
      if (i >= 0) row[i] = val;
    });
    for (let k = 0; k < row.length; k++) if (row[k] === undefined) row[k] = '';
    out[isNaN(rn) ? out.length : rn] = row;
  });
  for (let k = 0; k < out.length; k++) if (!out[k]) out[k] = [];
  return out;
}

/* ---------- tema terang / gelap / otomatis ---------- */
const modeTema = () => { const t = localStorage.getItem('tema'); return t === 'gelap' || t === 'terang' ? t : 'otomatis'; };
function terapkanTema() {
  const m = modeTema(), gelap = m === 'gelap' || (m === 'otomatis' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', gelap);
}
function setTema(m) { localStorage.setItem('tema', m); terapkanTema(); }

/* ---------- tombol terasa hidup: riak sentuhan, putar saat proses, centang saat berhasil, getar ---------- */
const kurangiGerak = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
document.addEventListener('pointerdown', ev => {
  const b = ev.target.closest && ev.target.closest('.btn'); if (!b || b.disabled || kurangiGerak()) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement('span');
  s.className = 'rip'; s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (ev.clientX - r.left - d / 2) + 'px;top:' + (ev.clientY - r.top - d / 2) + 'px';
  b.appendChild(s); setTimeout(() => s.remove(), 600);
}, { passive: true });
function getar(ms) { try { if (navigator.vibrate && !kurangiGerak()) navigator.vibrate(ms || 12); } catch (e) { /* tidak didukung */ } }
async function hidupkan(btn, fn) {
  if (btn.classList.contains('is-loading')) return;
  btn.classList.add('is-loading'); btn.disabled = true;
  try { const r = await fn(); btn.classList.add('sukses'); getar(14); setTimeout(() => btn.classList.remove('sukses'), 900); return r; }
  catch (e) { getar([30, 40, 30]); throw e; }
  finally { btn.classList.remove('is-loading'); btn.disabled = false; }
}

/* ---------- tabel interaktif: cari, filter per kolom, urut, halaman, pilih baris ---------- */
function tabelInteraktif(host, model, o) {
  o = o || {};
  if ((model.baris || []).some(r => r._g)) { host.innerHTML = tabelHtml(model, o.aksi ? { aksi: o.aksi } : null); return { ambilTerpilih: () => [], refresh: () => { } }; }   // laporan berbaris subtotal tidak diurut
  const S_ = { cari: '', f: {}, urut: null, arah: 1, hal: 0, dipilih: new Set() }, ukuran = o.ukuran || 50, kol = model.kolom, sem = model.baris.map((r, i) => Object.assign({ __i: i }, r));
  const teks = (c, v) => v === null || v === undefined ? '' : c.t === 'd' ? tglId(v) + ' ' + v : String(v);
  function terfilter() {
    let d = sem.filter(r => { const gabung = kol.map(c => teks(c, r[c.k])).join(' ').toLowerCase(); if (S_.cari && gabung.indexOf(S_.cari) < 0) return false;
      return kol.every(c => !S_.f[c.k] || teks(c, r[c.k]).toLowerCase().indexOf(S_.f[c.k]) >= 0); });
    if (S_.urut) { const c = kol.find(x => x.k === S_.urut), n = c.t === 'n'; d = d.slice().sort((a, b) => { const x = a[c.k], y = b[c.k]; if (x === y) return a.__i - b.__i; if (x === null || x === undefined || x === '') return 1; if (y === null || y === undefined || y === '') return -1; return (n ? Number(x) - Number(y) : String(x).localeCompare(String(y), 'id', { numeric: true })) * S_.arah; }); }
    return d;
  }
  function gambar() {
    const d = terfilter(), hal = Math.min(S_.hal, Math.max(0, Math.ceil(d.length / ukuran) - 1)), tampil = d.slice(hal * ukuran, hal * ukuran + ukuran); S_.hal = hal;
    host.innerHTML = '<div class="ti-bar"><input class="inp ti-cari" type="search" placeholder="Cari di tabel..." aria-label="Cari di tabel" value="' + esc(S_.cari) + '"><span class="kecil mut ti-info">' + d.length + ' dari ' + sem.length + ' baris</span></div>' +
      '<div class="tabel-wrap"><table class="tbl"><thead><tr>' + (o.pilih ? '<th><input type="checkbox" data-semua aria-label="Pilih semua hasil"></th>' : '') + kol.map(c => '<th class="' + (c.t === 'n' ? 'n ' : '') + 'urut" data-u="' + esc(c.k) + '" tabindex="0">' + esc(c.l) + (S_.urut === c.k ? (S_.arah > 0 ? ' ▲' : ' ▼') : '') + '</th>').join('') + (o.aksi ? '<th></th>' : '') + '</tr>' +
      '<tr class="ti-filter-baris">' + (o.pilih ? '<th></th>' : '') + kol.map(c => '<th><input class="inp ti-f" data-f="' + esc(c.k) + '" aria-label="Filter ' + esc(c.l) + '" placeholder="filter" value="' + esc(S_.f[c.k] || '') + '"></th>').join('') + (o.aksi ? '<th></th>' : '') + '</tr></thead><tbody>' +
      (tampil.length ? tampil.map(r => '<tr>' + (o.pilih ? '<td><input type="checkbox" data-p="' + r.__i + '"' + (S_.dipilih.has(r.__i) ? ' checked' : '') + ' aria-label="Pilih baris"></td>' : '') + kol.map(c => '<td class="' + (c.t === 'n' ? 'n' : '') + (c.t === 'n' && Number(r[c.k]) < 0 ? ' neg' : '') + '">' + selHtml(c, r[c.k]) + '</td>').join('') + (o.aksi ? '<td class="aksi-sel">' + o.aksi(r, r.__i) + '</td>' : '') + '</tr>').join('') : '<tr><td colspan="' + (kol.length + (o.pilih ? 1 : 0) + (o.aksi ? 1 : 0)) + '" class="mut">Tidak ada data yang cocok.</td></tr>') + '</tbody></table></div>' +
      '<div class="ti-hal"><button class="btn btn-alt btn-kecil" data-h="-1" type="button"' + (hal === 0 ? ' disabled' : '') + '>‹ Sebelumnya</button><span class="kecil mut">Halaman ' + (hal + 1) + ' dari ' + Math.max(1, Math.ceil(d.length / ukuran)) + (o.pilih ? ' · ' + S_.dipilih.size + ' dipilih' : '') + '</span><button class="btn btn-alt btn-kecil" data-h="1" type="button"' + ((hal + 1) * ukuran >= d.length ? ' disabled' : '') + '>Berikutnya ›</button></div>';
    const ci = $('.ti-cari', host); ci.oninput = () => { S_.cari = ci.value.toLowerCase(); S_.hal = 0; const p = ci.selectionStart; gambar(); const n = $('.ti-cari', host); n.focus(); try { n.setSelectionRange(p, p); } catch (e) { /* abaikan */ } };
    $$('.ti-f', host).forEach(i => i.oninput = () => { S_.f[i.dataset.f] = i.value.toLowerCase(); S_.hal = 0; const k = i.dataset.f, p = i.selectionStart; gambar(); const n = $('.ti-f[data-f="' + k + '"]', host); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (e) { /* abaikan */ } } });
    const urutkan = th => { const k = th.dataset.u; if (S_.urut === k) { if (S_.arah > 0) S_.arah = -1; else { S_.urut = null; S_.arah = 1; } } else { S_.urut = k; S_.arah = 1; } gambar(); };
    $$('th.urut', host).forEach(th => { th.onclick = () => urutkan(th); th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); urutkan(th); } }; });
    $$('[data-h]', host).forEach(b => b.onclick = () => { S_.hal += Number(b.dataset.h); gambar(); });
    $$('[data-p]', host).forEach(c => c.onchange = () => { const i = Number(c.dataset.p); if (c.checked) S_.dipilih.add(i); else S_.dipilih.delete(i); const inf = $('.ti-hal .mut', host); if (inf) inf.textContent = 'Halaman ' + (S_.hal + 1) + ' dari ' + Math.max(1, Math.ceil(terfilter().length / ukuran)) + ' · ' + S_.dipilih.size + ' dipilih'; });
    const sm = $('[data-semua]', host); if (sm) sm.onchange = () => { terfilter().forEach(r => { if (sm.checked) S_.dipilih.add(r.__i); else S_.dipilih.delete(r.__i); }); gambar(); };
  }
  gambar();
  return { ambilTerpilih: () => sem.filter(r => S_.dipilih.has(r.__i)), refresh: gambar };
}
