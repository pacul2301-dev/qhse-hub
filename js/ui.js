/* ui.js — ikon SVG inline, util DOM, format, toast, modal, badge, tabel/paginasi, kompres gambar. */
(function () {
  'use strict';
  const P = {
    home: '<path d="M3 11.500 12 4l9 7.500"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    report: '<path d="M12 3 2.500 20h19z"/><path d="M12 10v4"/><path d="M12 17.500v.01"/>',
    inspect: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="m9 14 2 2 4-4"/>',
    dash: '<rect x="3" y="3" width="7" height="7" rx="1.500"/><rect x="14" y="3" width="7" height="7" rx="1.500"/><rect x="3" y="14" width="7" height="7" rx="1.500"/><rect x="14" y="14" width="7" height="7" rx="1.500"/>',
    ncr: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M12 8v5"/><path d="M12 16v.01"/>',
    trace: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/>',
    ptw: '<path d="M12 3 4.500 6v5.500c0 4.700 3.200 8 7.500 9.500 4.300-1.500 7.500-4.800 7.500-9.500V6z"/><path d="m9 12 2.200 2.200L15.500 10"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4"/>',
    data: '<ellipse cx="12" cy="5.500" rx="8" ry="3"/><path d="M4 5.500v13c0 1.700 3.600 3 8 3s8-1.300 8-3v-13"/><path d="M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
    audit: '<path d="M3 12a9 9 0 1 0 3-6.700L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900 7 7M17 17l2.100 2.100M4.900 19.100 7 17M17 7l2.100-2.100"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M10 21h4"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>', bad: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    warn: '<path d="M12 3 2.500 20h19z"/><path d="M12 10v4M12 17.500v.01"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m6 15 6-6 6 6"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="14" r="3.500"/>', filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.500-6 8-6s8 2 8 6"/>', users: '<circle cx="9" cy="8" r="3.500"/><path d="M2 20c0-3.500 3-5.500 7-5.500s7 2 7 5.500M16 4.500a3.500 3.500 0 0 1 0 7M18 14.500c2.200.7 4 2.300 4 5.500"/>',
    logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>', refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>', more: '<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>',
    pin: '<path d="M12 21s7-6.200 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>', send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', eye: '<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', building: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>',
    cart: '<circle cx="9" cy="20" r="1.500"/><circle cx="18" cy="20" r="1.500"/><path d="M3 4h3l2.500 11h10l2-8H7"/>', act: '<path d="M3 12h4l3-8 4 16 3-8h4"/>', flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>', cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.500 4.500 0 0 1-.5 9z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', wrench: '<path d="M14.500 6.500a4 4 0 0 0 5 5L10 21a2.800 2.800 0 0 1-4-4z"/>', scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
    shield: '<path d="M12 3 4.500 6v5.500c0 4.700 3.200 8 7.500 9.500 4.300-1.500 7.500-4.800 7.500-9.500V6z"/>', file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>', grid: '<path d="M4 6h16M4 12h16M4 18h16"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500 19 19M5 19l1.500-1.500M17.500 6.500 19 5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', drop: '<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>', box: '<path d="M3 7.500 12 3l9 4.500v9L12 21l-9-4.500z"/><path d="m3 7.500 9 4.500 9-4.500M12 12v9"/>'
  };
  const ic = function (n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.info) + '</svg>'; };
  const esc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const debounce = function (fn, ms) { let t; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; };
  const initials = function (n) { return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); };
  const uid = function () { return (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2)); };

  /* ---------- Format ---------- */
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fmtDate = function (s) { s = String(s || ''); if (s.length < 10) return s || '-'; return Number(s.slice(8, 10)) + ' ' + BLN[Number(s.slice(5, 7)) - 1] + ' ' + s.slice(0, 4); };
  const fmtTime = function (s) { return String(s || '').length >= 16 ? String(s).slice(11, 16) : ''; };
  const fmtDT = function (s) { return fmtDate(s) + (fmtTime(s) ? ', ' + fmtTime(s) : ''); };
  const wib = function () { return new Date(Date.now() + 7 * 3600e3).toISOString(); };
  const today = function () { return wib().slice(0, 10); };
  const nowLocal = function () { return wib().slice(0, 16); };
  const addDays = function (s, n) { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const diffDays = function (a, b) { return Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 86400000); };
  const num = function (v) { const n = Number(String(v).replace(',', '.')); return isNaN(n) || String(v).trim() === '' ? NaN : n; };
  const fmtNum = function (n, d) { return Number(n).toLocaleString('id-ID', { maximumFractionDigits: d === undefined ? 1 : d }); };
  const due = function (tgl, selesai) {
    if (!tgl) return { t: '-', c: 'gray' };
    const d = diffDays(tgl, today());
    if (selesai) return { t: 'Tenggat ' + fmtDate(tgl), c: 'gray' };
    if (d < 0) return { t: 'Terlambat ' + (-d) + ' hr', c: 'bad', late: true };
    if (d === 0) return { t: 'Jatuh tempo hari ini', c: 'warn' };
    if (d <= 3) return { t: 'Sisa ' + d + ' hari', c: 'warn' };
    return { t: 'Tenggat ' + fmtDate(tgl), c: 'info' };
  };

  /* ---------- Badge status ---------- */
  const OK = ['Pass', 'Aman', 'Disetujui', 'Closed', 'Efektif', 'Terkirim', 'Sesuai', 'Valid', 'Aktif', 'Selesai', 'Release', 'Terdaftar', 'Rendah', 'Berjalan_', 'YA'];
  const WARN = ['Hold', 'Perlu Perhatian', 'Diajukan', 'Verification', 'Menunggu', 'Segera Jatuh Tempo', 'Sedang', 'Diedit', 'Antri', 'Digest', 'Ditinjau', 'Pending', 'Belum Dicek', 'Perlu Tindak Lanjut', 'Berjalan'];
  const BAD = ['Fail', 'Ada Temuan Terbuka', 'Ditolak', 'Kedaluwarsa', 'Tinggi', 'Reject', 'Gagal', 'Obsolete', 'Rusak', 'Tidak Efektif', 'Tidak Terdaftar', 'Nonaktif', 'TIDAK_'];
  const badge = function (s, label) {
    s = String(s || ''); const k = OK.indexOf(s) > -1 ? ['ok', 'ok'] : WARN.indexOf(s) > -1 ? ['warn', s === 'Hold' || s === 'Diajukan' || s === 'Verification' || s === 'Menunggu' ? 'clock' : 'warn'] : BAD.indexOf(s) > -1 ? ['bad', 'bad'] : ['info', null];
    if (s === 'Hold') k[1] = 'warn'; if (s === 'Tinggi') k[1] = 'warn';
    return '<span class="badge ' + k[0] + '">' + (k[1] ? ic(k[1]) : '') + esc(label || s) + '</span>';
  };

  /* ---------- Toast / modal ---------- */
  const toast = function (msg, type, ms) {
    let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast ' + (type || 'ok'); t.innerHTML = ic(type === 'bad' ? 'bad' : type === 'warn' ? 'warn' : 'ok') + '<div>' + esc(msg) + '</div>';
    box.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, ms || (type === 'bad' ? 5500 : 3200));
  };
  const modal = function (o) {
    const sc = document.createElement('div'); sc.className = 'scrim';
    sc.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true"><header><h2>' + esc(o.title || '') + '</h2><button class="iconbtn" data-x aria-label="Tutup">' + ic('x') + '</button></header><div class="bd">' + (o.body || '') + '</div>' + (o.footer === false ? '' : '<footer></footer>') + '</div>';
    document.body.appendChild(sc); document.body.style.overflow = 'hidden';
    const box = $('.modal', sc), ft = $('footer', sc), api = { el: box, close: close, setBusy: function (b) { $$('button', ft || box).forEach(function (x) { x.disabled = !!b; }); } };
    function close() { sc.remove(); if (!$('.scrim')) document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); if (o.onClose) o.onClose(); }
    function onKey(e) { if (e.key === 'Escape' && sc === $$('.scrim').pop()) close(); }
    document.addEventListener('keydown', onKey);
    sc.addEventListener('mousedown', function (e) { if (e.target === sc && !o.persist) close(); });
    $('[data-x]', sc).onclick = close;
    (o.buttons || []).forEach(function (b) {
      const el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.innerHTML = (b.icon ? ic(b.icon) : '') + esc(b.label);
      el.onclick = async function () { if (b.onClick) { el.disabled = true; try { const r = await b.onClick(api, el); if (r === false) { el.disabled = false; return; } } catch (e) { toast(e.message, 'bad'); el.disabled = false; return; } el.disabled = false; } if (b.close !== false) close(); };
      ft.appendChild(el);
    });
    if (o.onMount) o.onMount(box, api);
    const f = $('input:not([type=hidden]),textarea,select', box); if (f && !o.noFocus && window.innerWidth > 800) f.focus();
    return api;
  };
  const confirmDlg = function (msg, label, cls) { return new Promise(function (res) { let done = false; modal({ title: 'Konfirmasi', size: 'sm', body: '<p>' + esc(msg) + '</p>', buttons: [{ label: 'Batal', onClick: function () { done = true; res(false); } }, { label: label || 'Ya, lanjutkan', cls: cls || 'teal', onClick: function () { done = true; res(true); } }], onClose: function () { if (!done) res(false); } }); }); };
  const promptDlg = function (title, label, opt) { opt = opt || {}; return new Promise(function (res) { let done = false; modal({ title: title, size: 'sm', body: '<div class="field"><label>' + esc(label) + '</label><textarea class="textarea" id="pdv" placeholder="' + esc(opt.ph || '') + '"></textarea></div>', buttons: [{ label: 'Batal', onClick: function () { done = true; res(null); } }, { label: opt.ok || 'Kirim', cls: opt.cls || 'teal', onClick: function (api) { const v = $('#pdv', api.el).value.trim(); if (opt.req !== false && !v) { toast('Kolom ini wajib diisi.', 'warn'); return false; } done = true; res(v); } }], onClose: function () { if (!done) res(null); } }); }); };

  /* ---------- Komponen kecil ---------- */
  const skeleton = function (n, h) { let s = ''; for (let i = 0; i < (n || 3); i++) s += '<div class="skel" style="height:' + (h || 18) + 'px;margin:12px 0;width:' + (60 + (i * 17) % 40) + '%"></div>'; return s; };
  const empty = function (icon, t, sub) { return '<div class="empty">' + ic(icon || 'info', 'xl') + '<b>' + esc(t) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>'; };
  const pager = function (page, pages, total, limit) {
    if (total === undefined) return '';
    const from = total ? (page - 1) * limit + 1 : 0, to = Math.min(page * limit, total);
    let b = '', s = Math.max(1, page - 2), e = Math.min(pages, s + 4); s = Math.max(1, e - 4);
    b += '<button data-pg="' + Math.max(1, page - 1) + '" aria-label="Sebelumnya">' + ic('left', 'sm') + '</button>';
    for (let i = s; i <= e; i++) b += '<button data-pg="' + i + '" class="' + (i === page ? 'on' : '') + '">' + i + '</button>';
    b += '<button data-pg="' + Math.min(pages, page + 1) + '" aria-label="Berikutnya">' + ic('right', 'sm') + '</button>';
    return '<div class="pager"><span class="small muted">Menampilkan ' + from + '–' + to + ' dari ' + fmtNum(total, 0) + ' data</span><div class="pg">' + b + '</div></div>';
  };
  const field = function (label, input, hint, cls) { return '<div class="field ' + (cls || '') + '"><label>' + esc(label) + '</label>' + input + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</div>'; };
  const opts = function (arr, sel, ph) { return (ph !== undefined ? '<option value="">' + esc(ph) + '</option>' : '') + arr.map(function (o) { const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); };
  const seg = function (id, items, sel) { return '<div class="seg" id="' + id + '">' + items.map(function (i) { const v = typeof i === 'object' ? i.v : i, l = typeof i === 'object' ? i.l : i; return '<button type="button" data-v="' + esc(v) + '" class="' + (v === sel ? 'on' : '') + '">' + esc(l) + '</button>'; }).join('') + '</div>'; };
  const bindSeg = function (root, id, fn) { const el = typeof id === 'string' ? $('#' + id, root) : id; if (!el) return; el.addEventListener('click', function (e) { const b = e.target.closest('button[data-v]'); if (!b) return; $$('button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); fn(b.dataset.v, b); }); };
  const segVal = function (root, id) { const b = $('#' + id + ' .on', root); return b ? b.dataset.v : ''; };
  const val = function (root, id) { const e = $('#' + id, root); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; };
  const userName = function (S, email) { const u = (S.users || []).filter(function (x) { return x.email === String(email).toLowerCase(); })[0]; return u ? u.nama : email; };

  /* ---------- Berkas ---------- */
  const downloadBlob = function (blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); };
  const readFileB64 = function (file) { return new Promise(function (res, rej) { const r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(file); }); };
  const compressImage = function (file, max, q) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type)) return rej(new Error('Berkas bukan gambar.'));
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () { const k = Math.min(1, (max || 1280) / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (b) { res(b); }, 'image/jpeg', q || 0.72); };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('Gambar tidak dapat dibaca.')); };
      img.src = u;
    });
  };
  const lazy = {}; const loadScript = function (src) { return lazy[src] || (lazy[src] = new Promise(function (res, rej) { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { delete lazy[src]; rej(new Error('Gagal memuat pustaka: ' + src)); }; document.head.appendChild(s); })); };

  window.Pages = window.Pages || {};
  window.UI = { ic: ic, esc: esc, $: $, $$: $$, debounce: debounce, initials: initials, uid: uid, fmtDate: fmtDate, fmtTime: fmtTime, fmtDT: fmtDT, today: today, nowLocal: nowLocal, addDays: addDays, diffDays: diffDays, num: num, fmtNum: fmtNum, due: due, badge: badge, toast: toast, modal: modal, confirm: confirmDlg, prompt: promptDlg, skeleton: skeleton, empty: empty, pager: pager, field: field, opts: opts, seg: seg, bindSeg: bindSeg, segVal: segVal, val: val, userName: userName, downloadBlob: downloadBlob, readFileB64: readFileB64, compressImage: compressImage, loadScript: loadScript, BLN: BLN };
})();
