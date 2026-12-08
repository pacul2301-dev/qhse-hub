/* app.js — shell, router hash (view dipertahankan agar pindah menu instan), login, boot, sinkronisasi, PWA. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc;
  const ALL = ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR', 'AREA_OWNER', 'PELAPOR', 'AUDITOR'], NP = ALL.filter(function (r) { return r !== 'PELAPOR'; });
  const NAV = [
    { id: 'home', t: 'Beranda', i: 'home', roles: ALL },
    { id: 'report', t: 'Lapor', i: 'report', roles: ['INSPEKTOR', 'PELAPOR'] },
    { id: 'inspect', t: 'Inspeksi', i: 'inspect', roles: ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR', 'AREA_OWNER', 'AUDITOR'] },
    { id: 'approvals', t: 'Persetujuan', i: 'check', roles: ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR'], hse: true },
    { id: 'dashboard', t: 'Dasbor', i: 'dash', roles: NP },
    { id: 'ncr', t: 'NCR & CAPA', i: 'ncr', roles: ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR', 'AREA_OWNER', 'AUDITOR'] },
    { id: 'trace', t: 'Telusur', i: 'trace', roles: NP },
    { id: 'ptw', t: 'Izin Kerja', i: 'ptw', roles: ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR', 'AREA_OWNER', 'AUDITOR'] },
    { id: 'sn', t: 'SN & QR', i: 'qr', roles: ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR', 'AREA_OWNER', 'AUDITOR'] },
    { id: 'env', t: 'Lingkungan & Alat', i: 'drop', roles: NP },
    { id: 'data', t: 'Pusat Data', i: 'data', roles: NP },
    { id: 'audit', t: 'Jejak Audit', i: 'audit', roles: ['ADMIN', 'MANAJER', 'STAF_QA', 'AUDITOR'] },
    { id: 'settings', t: 'Pengaturan', i: 'settings', roles: ['ADMIN', 'MANAJER', 'STAF_QA'] }
  ];
  const S = { user: null, areas: [], produk: [], parameter: [], users: [], enums: { jenisInspeksi: ['IQC', 'IPQC', 'OQC'], jenisHse: [], risikoTinggi: [] }, config: {}, tugas: [], badges: { antrean: 0, tugas: 0 }, roles: {}, perusahaan: '' };
  const App = { S: S, NAV: NAV, ALL: ALL, NP: NP, views: {}, cur: null, params: {}, can: null };
  window.App = App; window.Pages = window.Pages || {};
  const can = function (n) { const r = S.user && S.user.role; if (!r) return false; return n.roles.indexOf(r) > -1 && (!n.hse || r !== 'INSPEKTOR' || S.user.sub === 'HSE'); };
  App.allowed = function (id) { const n = NAV.filter(function (x) { return x.id === id; })[0]; return !!n && can(n); };
  App.isRole = function () { return Array.prototype.slice.call(arguments).indexOf(S.user.role) > -1; };
  App.go = function (id, params) { const q = params ? '?' + Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') : ''; location.hash = '#/' + id + q; };
  const parseHash = function () { const h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), id = (i < 0 ? h : h.slice(0, i)) || 'home', params = {}; if (i > -1) h.slice(i + 1).split('&').forEach(function (p) { const kv = p.split('='); if (kv[0]) params[kv[0]] = decodeURIComponent(kv[1] || ''); }); return { id: id, params: params }; };

  /* ---------- Tema & PWA ---------- */
  const applyTheme = function () { const t = API.LS.get('qhse.theme', 'light'); document.documentElement.setAttribute('data-theme', t); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0b1220' : '#0f766e'; };
  applyTheme();
  let installEvt = null; window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').then(function (reg) { reg.addEventListener('updatefound', function () { const w = reg.installing; w && w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) U.toast('Versi baru tersedia — muat ulang untuk memperbarui.', 'warn', 8000); }); }); }).catch(function () { }); });
  }

  /* ---------- Shell ---------- */
  const mobileIds = function () { const pref = ['home', 'report', 'inspect', 'dashboard', 'approvals', 'ncr', 'ptw'], out = []; pref.forEach(function (id) { if (out.length < 4 && App.allowed(id)) out.push(id); }); return out; };
  function renderShell() {
    const items = NAV.filter(can), mob = mobileIds();
    $('#app').innerHTML =
      '<div class="shell"><aside class="side"><div class="brand"><div class="logo">' + ic('shield', 'lg') + '</div><div><b>QHSE Hub</b><small>Enterprise Compliance</small></div></div><nav class="nav" aria-label="Menu utama">' +
      items.map(function (n) { return '<a href="#/' + n.id + '" data-nav="' + n.id + '">' + ic(n.i) + '<span>' + esc(n.t) + '</span>' + (n.id === 'approvals' ? '<span class="cnt hide" id="cnt-appr"></span>' : '') + '</a>'; }).join('') +
      '</nav><div class="syncchip" id="sync"><span class="dot"></span><span>Sinkron • memuat…</span></div></aside>' +
      '<div class="main"><div id="offbar" class="offbar hide">Anda sedang offline — laporan akan dikirim otomatis saat tersambung.</div><header class="top"><h2 id="ptitle">Beranda</h2><div class="search">' + ic('search', 'sm') + '<input id="gsearch" placeholder="Cari SN, batch, PN, operator…" aria-label="Pencarian global"></div>' +
      '<button class="iconbtn" id="bell" aria-label="Notifikasi">' + ic('bell') + '<span class="pip hide" id="pip"></span></button><div style="position:relative"><button class="iconbtn" id="avbtn" aria-label="Menu akun"><span class="avatar">' + esc(U.initials(S.user.nama)) + '</span></button><div class="menu hide" id="umenu"></div></div></header>' +
      '<main class="content" id="views"></main></div>' +
      '<nav class="bottomnav" aria-label="Navigasi">' + mob.map(function (id) { const n = NAV.filter(function (x) { return x.id === id; })[0]; return '<a href="#/' + id + '" data-nav="' + id + '">' + ic(n.i) + '<span>' + esc(n.t) + '</span>' + (id === 'approvals' ? '<span class="cnt hide" id="cnt-appr-m"></span>' : '') + '</a>'; }).join('') + '<button id="morebtn">' + ic('more') + '<span>Lainnya</span></button></nav></div>';
    $('#gsearch').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.value.trim().length > 1) { App.go('trace', { q: e.target.value.trim() }); e.target.value = ''; } });
    $('#bell').onclick = function () { App.go(App.allowed('approvals') ? 'approvals' : 'home'); };
    $('#avbtn').onclick = function (e) { e.stopPropagation(); const m = $('#umenu'); m.classList.toggle('hide'); if (!m.classList.contains('hide')) fillUserMenu(); };
    document.addEventListener('click', function (e) { const m = $('#umenu'); if (m && !e.target.closest('#umenu')) m.classList.add('hide'); });
    $('#morebtn').onclick = function () {
      const rest = NAV.filter(function (n) { return can(n) && mob.indexOf(n.id) < 0; });
      U.modal({ title: 'Menu lainnya', size: 'sm', footer: false, body: '<div class="col" style="gap:4px">' + rest.map(function (n) { return '<a class="btn" style="justify-content:flex-start" href="#/' + n.id + '" data-closeme>' + ic(n.i) + esc(n.t) + '</a>'; }).join('') + '<button class="btn bad mt-s" id="lo">' + ic('logout') + 'Keluar</button></div>', onMount: function (el, api) { $$('[data-closeme]', el).forEach(function (a) { a.addEventListener('click', api.close); }); $('#lo', el).onclick = function () { api.close(); App.logout(); }; } });
    };
    $$('[data-nav]').forEach(function (a) {
      const id = a.dataset.nav, pre = function () { const p = window.Pages[id]; if (p && p.prefetch) p.prefetch(); };
      a.addEventListener('mouseenter', pre); a.addEventListener('touchstart', pre, { passive: true });
    });
    updateSync(); updateBadges();
  }
  function fillUserMenu() {
    const m = $('#umenu'), dark = API.LS.get('qhse.theme', 'light') === 'dark';
    m.innerHTML = '<div style="padding:10px 12px;border-bottom:1px solid var(--line);margin-bottom:4px"><b>' + esc(S.user.nama) + '</b><div class="small muted">' + esc(S.user.roleLabel) + '</div></div>' +
      '<button id="mdark">' + ic('sun') + (dark ? 'Mode terang' : 'Mode gelap') + '</button>' + (installEvt ? '<button id="minst">' + ic('download') + 'Pasang aplikasi</button>' : '') + '<a href="#/verify">' + ic('scan') + 'Verifikasi QR</a><button id="mlo">' + ic('logout') + 'Keluar</button>';
    $('#mdark').onclick = function () { API.LS.set('qhse.theme', dark ? 'light' : 'dark'); applyTheme(); m.classList.add('hide'); };
    if (installEvt) $('#minst').onclick = function () { installEvt.prompt(); m.classList.add('hide'); };
    $('#mlo').onclick = function () { m.classList.add('hide'); App.logout(); };
  }
  function updateSync() {
    const el = $('#sync'); if (!el) return; const q = API.pending(), on = API.online;
    el.innerHTML = '<span class="dot ' + (!on ? 'off' : q ? 'q' : '') + '"></span><span>' + (!on ? 'Offline' : q ? q + ' menunggu kirim' : 'Sinkron: Online' + (API.ms ? ' • ' + API.ms + ' ms' : '')) + ' • v' + (window.QHSE_CONFIG.VERSION || '') + '</span>';
    const ob = $('#offbar'); if (ob) ob.classList.toggle('hide', on);
  }
  function updateBadges() {
    const n = S.badges.antrean || 0;
    ['cnt-appr', 'cnt-appr-m'].forEach(function (id) { const e = $('#' + id); if (e) { e.textContent = n; e.classList.toggle('hide', !n); } });
    const pip = $('#pip'); if (pip) pip.classList.toggle('hide', !n && !S.badges.tugas);
  }
  App.updateBadges = function (a, t) { if (a !== undefined) S.badges.antrean = a; if (t !== undefined) S.badges.tugas = t; updateBadges(); };
  API.on('net', updateSync); API.on('outbox', updateSync);
  API.on('flushed', function (it) { U.toast('Data offline terkirim: ' + (it.label || it.action), 'ok'); Object.keys(App.views).forEach(function (k) { const c = App.views[k].ctrl; if (c && c.refresh) c.refresh(); }); });
  API.on('flushfail', function (o) { U.toast('Gagal mengirim data offline (' + (o.item.label || o.item.action) + '): ' + o.err.message, 'bad', 8000); });
  API.on('auth', function (m) { if (S.user) { App.forceLogin(m || 'Sesi berakhir, silakan masuk lagi.'); } });

  /* ---------- Router ---------- */
  function route() {
    const h = parseHash();
    if (h.id === 'verify') return showPublic('verify', h.params);
    if (!S.user) return;
    let id = h.id; if (!window.Pages[id] || !App.allowed(id)) { if (id !== 'home') { App.go('home'); return; } }
    const host = $('#views'); if (!host) return;
    const nav = NAV.filter(function (n) { return n.id === id; })[0];
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === id); });
    $('#ptitle').textContent = nav ? nav.t : '';
    document.title = (nav ? nav.t + ' — ' : '') + 'QHSE Hub';
    if (App.cur && App.views[App.cur]) App.views[App.cur].el.hidden = true;
    let v = App.views[id];
    if (!v) { const el = document.createElement('section'); el.className = 'view'; el.dataset.p = id; host.appendChild(el); v = App.views[id] = { el: el, ctrl: null }; v.ctrl = window.Pages[id].mount(el, h.params) || {}; }
    v.el.hidden = false; App.cur = id; App.params = h.params;
    if (v.ctrl.onShow) v.ctrl.onShow(h.params);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  function showPublic(id, params) {
    $('#app').innerHTML = '<div id="pubroot"></div>'; window.Pages[id].mount($('#pubroot'), params);
  }

  /* ---------- Login ---------- */
  const DEMO_ROLES = [['MANAJER', 'Manajer QHSE', 'Persetujuan penuh & dasbor', 'shield'], ['INSPEKTOR', 'Inspektor QC / HSE', 'Inspeksi lapangan & PTW', 'inspect'], ['STAF_QA', 'Staf QA & Kepatuhan', 'Standar, CAPA & SN/QR', 'list'], ['AREA_OWNER', 'Pemilik Area', 'Temuan area & CAPA', 'building'], ['PELAPOR', 'Pelapor Umum', 'Laporan cepat Hazard/Near-Miss', 'report'], ['AUDITOR', 'Auditor', 'Baca-saja & Jejak Audit', 'eye']];
  async function renderLogin(msg) {
    S.user = null; App.views = {}; App.cur = null;
    document.title = 'Masuk — QHSE Hub';
    $('#app').innerHTML = '<div class="login"><section class="hero"><div class="brand" style="padding:0"><div class="logo">' + ic('shield', 'lg') + '</div><div><b style="font-size:19px">QHSE Hub</b><small>Sistem Kepatuhan Perusahaan</small></div></div><div><span class="pill"><i></i>Operasional Lapangan Siap Audit</span><h1>Platform Mutu, Kesehatan, Keselamatan &amp; Lingkungan Terintegrasi</h1><p style="opacity:.88;font-size:17px;max-width:520px">Gantikan daftar periksa kertas dengan inspeksi lapangan real-time, penelusuran menyeluruh, tata kelola Izin Kerja (PTW), serta pelacakan CAPA otomatis di setiap lokasi.</p><p class="small" style="opacity:.75;margin-top:22px">Standar Kepatuhan Terkait</p><div class="std">' + ['ISO 9001', 'ISO 14001', 'ISO 45001', 'SMK3', 'GMP'].map(function (s) { return '<span>' + ic('ok', 'sm') + s + '</span>'; }).join('') + '</div></div><div class="row between small" style="opacity:.75"><span>Rilis Perusahaan v' + esc(window.QHSE_CONFIG.VERSION) + '</span><span>Jejak Audit Terenkripsi 24/7</span></div></section>' +
      '<section class="formside"><div class="box"><h2 style="font-size:24px">Masuk ke Ruang Kerja QHSE</h2><p class="muted" style="margin:4px 0 20px">Gunakan akun Google Workspace perusahaan Anda</p>' + (msg ? '<div class="banner warn mb">' + ic('warn') + '<div>' + esc(msg) + '</div></div>' : '') + '<div id="gwrap"><div class="skel" style="height:52px"></div></div><div id="demoarea"></div><div class="center mt small"><a href="#" id="darurat">Akses darurat Admin</a></div><div id="darform" class="hide mt"><div class="form"><div class="field"><label>Nama pengguna</label><input class="input" id="du" autocomplete="username"></div><div class="field"><label>Kata sandi</label><input class="input" id="dp" type="password" autocomplete="current-password"></div><button class="btn teal block" id="dgo">Masuk sebagai Admin</button></div></div><div class="center mt" style="border-top:1px solid var(--line);padding-top:16px"><a href="#/verify" class="row" style="justify-content:center;font-weight:600">' + ic('scan') + 'Verifikasi Sertifikat QR Publik →</a></div></div></section></div>';
    $('#darurat').onclick = function (e) { e.preventDefault(); $('#darform').classList.toggle('hide'); };
    const go = async function (action, data, btn) { if (btn) btn.disabled = true; try { const r = await API.call(action, data); await onLoggedIn(r); } catch (e) { U.toast(e.message, 'bad'); if (btn) btn.disabled = false; } };
    $('#dgo').onclick = function () { go('login.darurat', { user: $('#du').value, pass: $('#dp').value }, this); };
    $('#dp').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#dgo').click(); });
    if (!API.configured()) { $('#gwrap').innerHTML = '<div class="banner bad">' + ic('bad') + '<div><b>URL backend belum diatur.</b><br>Isi <code>GAS_URL</code> pada <code>js/config.js</code> dengan URL Web App (/exec).</div></div>'; return; }
    let cfg; try { cfg = await API.call('config', {}); } catch (e) { $('#gwrap').innerHTML = '<div class="banner bad">' + ic('bad') + '<div><b>Tidak dapat menghubungi server.</b><br>' + esc(e.message) + '<br><button class="btn sm mt-s" id="retry">Coba lagi</button></div></div>'; $('#retry').onclick = function () { renderLogin(msg); }; return; }
    if (!cfg.siap) { $('#gwrap').innerHTML = '<div class="banner warn">' + ic('warn') + '<div>Backend belum disiapkan. Jalankan <b>setupAppEnvironment</b> di Apps Script.</div></div>'; return; }
    if (cfg.googleClientId) {
      $('#gwrap').innerHTML = '<div id="gbtn" style="display:flex;justify-content:center;min-height:52px"></div>';
      try {
        await U.loadScript('https://accounts.google.com/gsi/client');
        google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: function (r) { go('login.google', { credential: r.credential }); } });
        google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large', width: Math.min(440, $('#gwrap').clientWidth || 400), text: 'signin_with', locale: 'id', shape: 'rectangular' });
      } catch (e) { $('#gwrap').innerHTML = '<div class="banner warn">' + ic('warn') + '<div>Layanan Google tidak dapat dimuat. Periksa koneksi, atau gunakan akses darurat.</div></div>'; }
    } else $('#gwrap').innerHTML = '<div class="banner info">' + ic('info') + '<div>Login Google belum dikonfigurasi. Admin dapat masuk lewat <b>Akses darurat</b>, lalu mengisi Client ID di Pengaturan.</div></div>';
    if (cfg.demo) {
      let sel = 'MANAJER';
      $('#demoarea').innerHTML = '<div class="or">Pilih Peran / Akses Demo</div><div class="roles">' + DEMO_ROLES.map(function (r) { return '<button class="rolecard ' + (r[0] === sel ? 'on' : '') + '" data-r="' + r[0] + '"><span class="ico">' + ic(r[3]) + '</span><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span><span class="tick">' + (r[0] === sel ? ic('ok') : '') + '</span></button>'; }).join('') + '</div><button class="btn pri lg block mt" id="dgo2">Lanjutkan sebagai Peran Terpilih ' + ic('arrow') + '</button>';
      $('#demoarea').addEventListener('click', function (e) { const b = e.target.closest('.rolecard'); if (!b) return; sel = b.dataset.r; $$('.rolecard').forEach(function (x) { x.classList.toggle('on', x === b); $('.tick', x).innerHTML = x === b ? ic('ok') : ''; }); });
      $('#dgo2').onclick = function () { go('login.demo', { role: sel }, this); };
    }
  }
  async function onLoggedIn(r) {
    API.setSession(r.token, r.user.email); S.user = r.user; Object.keys(App.views).forEach(function (k) { delete App.views[k]; });
    const boot = await API.call('boot', {}); applyBoot(boot); startApp();
  }
  function applyBoot(b) {
    S.user = b.user; ['areas', 'produk', 'parameter', 'users', 'enums', 'config', 'roles', 'tugas', 'badges', 'perusahaan'].forEach(function (k) { if (b[k] !== undefined) S[k] = b[k]; });
    S.tol = Number(S.config.TOLERANSI_HOLD_PERSEN || 1); S.kpi = (function () { try { return JSON.parse(S.config.KPI_AMBANG || '{}'); } catch (e) { return {}; } })();
    updateBadges();
  }
  App.applyBoot = applyBoot;
  App.refreshBoot = function () { return API.swr('boot', {}, function (b) { applyBoot(b); const home = App.views.home; if (home && home.ctrl && home.ctrl.render) home.ctrl.render(); }, { force: true }); };
  let pollT = null;
  function startApp() {
    App.views = {}; renderShell();
    if (!location.hash || /^#\/(login)?$/.test(location.hash)) location.hash = '#/home'; else route();
    if (!parseHash().id) location.hash = '#/home';
    route();
    API.flush();
    clearInterval(pollT); pollT = setInterval(function () { if (document.hidden || !S.user) return; API.swr('tasks.mine', {}, function (r) { S.tugas = r.tugas.slice(0, 12); S.badges = { antrean: r.antrean, tugas: r.tugas.length }; updateBadges(); const h = App.views.home; if (h && h.ctrl && h.ctrl.render && App.cur === 'home') h.ctrl.render(); }, { ttl: 0 }).catch(function () { }); }, 60000);
    // prefetch cerdas saat idle
    (window.requestIdleCallback || function (f) { setTimeout(f, 900); })(function () {
      const calls = []; if (App.allowed('dashboard')) calls.push(['dash.get', { periode: '7d', pn: '', area: '', shift: '' }]); if (App.allowed('approvals')) calls.push(['queue.list', {}]);
      if (calls.length) API.batch(calls).catch(function () { });
      Object.keys(window.Pages).forEach(function (id) { if (App.allowed(id) && window.Pages[id].prefetch) window.Pages[id].prefetch(); });
    });
  }
  App.logout = async function () { try { await API.call('logout', {}); } catch (e) { } API.clearSession(); Object.keys(localStorage).forEach(function (k) { if (k.indexOf('qhse.c.') === 0) localStorage.removeItem(k); }); API.LS.del('qhse.boot'); clearInterval(pollT); S.user = null; location.hash = ''; renderLogin(); };
  App.forceLogin = function (m) { API.clearSession(); clearInterval(pollT); S.user = null; renderLogin(m); };

  /* ---------- Mulai ---------- */
  async function init() {
    const h = parseHash();
    if (h.id === 'verify') return showPublic('verify', h.params);
    if (!API.token || !API.configured()) return renderLogin();
    const cached = API.LS.get('qhse.c.' + API.email + '.boot:{}', null);
    if (cached) { applyBoot(cached.d); startApp(); API.swr('boot', {}, function (b) { applyBoot(b); }, { force: true, onError: function (e) { if (e.res && e.res.code === 'AUTH') App.forceLogin(e.message); } }); return; }
    $('#app').innerHTML = '<div class="content" style="max-width:520px;margin-top:20vh">' + U.skeleton(4, 22) + '</div>';
    try { applyBoot(await API.call('boot', {})); startApp(); } catch (e) { if (e.net) { $('#app').innerHTML = '<div class="content" style="max-width:520px;margin-top:15vh">' + U.empty('cloud', 'Tidak dapat terhubung', e.message) + '<div class="center"><button class="btn teal" onclick="location.reload()">Muat ulang</button></div></div>'; } else renderLogin(e.message); }
  }
  App.start = init;
  window.addEventListener('DOMContentLoaded', init);
})();
