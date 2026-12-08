/* home.js — Beranda: sapaan, aksi cepat per peran, Tugas Saya. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, ic = U.ic, esc = U.esc, S = function () { return window.App.S; };
  const greet = function () { const h = new Date(Date.now() + 7 * 3600e3).getUTCHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
  const TIPE = { CAPA: ['CAPA', 'ncr'], NCR: ['NCR', 'ncr'], PTW: ['PTW', 'ptw'], PRODUK: ['QC', 'approvals'], CAPA_VERIF: ['CAPA', 'approvals'], CAPA_TUTUP: ['CAPA', 'approvals'], INSIDEN: ['HSE', 'approvals'] };
  function actions() {
    const A = window.App, r = S().user.role, out = [];
    if (r === 'PELAPOR') return [['report', { jenis: 'Hazard' }, 'Lapor Hazard', 'Catat kondisi tidak aman', 'report', 'var(--orange-l)', 'var(--orange-d)'], ['report', { jenis: 'Near-Miss' }, 'Lapor Near-Miss', 'Nyaris celaka', 'warn', 'var(--warn-bg)', 'var(--warn-tx)'], ['report', { jenis: 'Insiden' }, 'Lapor Insiden', 'Kejadian yang terjadi', 'flame', 'var(--bad-bg)', 'var(--bad-tx)']];
    if (A.allowed('report')) out.push(['report', {}, 'Lapor Hazard', 'Catat kondisi tidak aman', 'report', 'var(--orange-l)', 'var(--orange-d)']);
    if (r === 'INSPEKTOR') out.push(['inspect', { baru: 1 }, 'Inspeksi Baru', 'Mulai daftar periksa QC', 'inspect', 'var(--teal-l)', 'var(--teal)']);
    if (['ADMIN', 'STAF_QA', 'INSPEKTOR'].indexOf(r) > -1) out.push(['sn', {}, 'Buat SN & QR', 'Hasilkan label batch', 'qr', 'var(--info-bg)', 'var(--info-tx)']);
    if (r === 'INSPEKTOR') out.push(['ptw', { baru: 1 }, 'Izin Kerja', 'Hot & confined work', 'ptw', 'var(--warn-bg)', 'var(--warn-tx)']);
    if (A.allowed('approvals')) out.push(['approvals', {}, 'Persetujuan', S().badges.antrean + ' menunggu keputusan', 'check', 'var(--ok-bg)', 'var(--ok-tx)']);
    if (A.allowed('dashboard') && r !== 'INSPEKTOR') out.push(['dashboard', {}, 'Dasbor QHSE', 'KPI & tren operasional', 'dash', 'var(--teal-l)', 'var(--teal)']);
    if (A.allowed('ncr') && out.length < 4) out.push(['ncr', {}, 'NCR & CAPA', 'Pantau tindakan perbaikan', 'ncr', 'var(--bad-bg)', 'var(--bad-tx)']);
    return out.slice(0, 4);
  }
  function task(t) {
    const m = TIPE[t.tipe] || [t.tipe, 'home'], d = U.due(t.due, false), cls = t.terlambat ? 'late' : t.aksi ? 'act' : '';
    const go = t.tipe === 'CAPA' || t.tipe === 'NCR' ? 'data-go="ncr" data-id="' + esc(t.id) + '"' : t.tipe === 'PTW' ? 'data-go="ptw" data-id="' + esc(t.id) + '"' : 'data-go="' + m[1] + '"';
    return '<a href="#" class="task ' + cls + '" ' + go + '><div class="l1"><span class="mono small muted">' + esc(t.id) + '</span>' + (t.terlambat ? '<span class="badge bad">' + ic('warn') + 'Terlambat</span>' : U.badge(t.status === 'Perlu keputusan' ? 'Menunggu' : t.status, t.status)) + '</div><div class="l2">' + esc(t.judul) + '</div><div class="l3"><span class="row gap-s ' + (t.terlambat ? '' : 'muted') + '" style="' + (t.terlambat ? 'color:var(--bad)' : '') + '">' + ic('cal', 'sm') + esc(d.t) + '</span><b style="color:var(--teal)">' + (t.aksi ? 'Putuskan' : t.tipe === 'PTW' ? 'Lihat' : 'Tinjau') + '</b></div></a>';
  }
  window.Pages.home = {
    mount: function (el) {
      const render = function () {
        const u = S().user, tugas = S().tugas || [];
        el.innerHTML = '<div class="pagehead"><div><h1>' + greet() + ', ' + esc(u.nama.split(' ')[0]) + ' <span class="badge teal" style="font-size:12px;vertical-align:middle">' + esc(u.roleLabel) + '</span></h1><p>' + esc(S().perusahaan || 'QHSE Hub') + ' — siap untuk pemeriksaan & pelaporan hari ini.</p></div></div>' +
          '<div class="qa">' + actions().map(function (a) { return '<a href="#" data-go="' + a[0] + '" data-p=\'' + JSON.stringify(a[1]) + '\'><span class="ico" style="background:' + a[5] + ';color:' + a[6] + '">' + ic(a[4], 'lg') + '</span><span><b>' + a[2] + '</b><small>' + esc(a[3]) + '</small></span></a>'; }).join('') +
          (window.App.allowed('trace') ? '<a href="#" data-go="trace" class="wide"><span class="ico" style="background:var(--orange-l);color:var(--orange-d)">' + ic('trace', 'lg') + '</span><span class="grow"><b>Telusuri Produk</b><small>Cari SN, batch, PN, atau operator</small></span>' + ic('right') + '</a>' : '') + '</div>' +
          (u.role === 'PELAPOR' ? '<div class="mt" id="mine"></div>' : '<div class="row between mt" style="margin-top:26px"><h2>Tugas Saya <span class="badge info">' + tugas.length + '</span></h2></div><div class="col mt-s" id="tasks">' + (tugas.length ? tugas.map(task).join('') : U.empty('ok', 'Tidak ada tugas tertunda', 'Semua pekerjaan Anda sudah beres.')) + '</div>');
        if (u.role === 'PELAPOR') API.swr('ent.list', { ent: 'hse', limit: 6 }, function (r) { const b = U.$('#mine', el); if (b) b.innerHTML = '<h2 class="mb">Laporan Saya</h2><div class="col">' + (r.rows.length ? r.rows.map(function (x) { return '<div class="task"><div class="l1"><span class="mono small muted">' + esc(x.ID_HSE) + '</span>' + U.badge(x.Status) + '</div><div class="l2">' + esc(x.Jenis + ' • ' + x.Area) + '</div><div class="l3 muted"><span>' + esc(U.fmtDT(x.Tanggal)) + '</span>' + U.badge(x.Tingkat_Risiko, 'Risiko ' + x.Tingkat_Risiko) + '</div></div>'; }).join('') : U.empty('report', 'Belum ada laporan', 'Laporan hazard Anda akan tampil di sini.')) + '</div>'; }, { ttl: 20000 });
      };
      el.addEventListener('click', function (e) {
        const a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault();
        const p = a.dataset.p ? JSON.parse(a.dataset.p) : {}; if (a.dataset.id) p.id = a.dataset.id; window.App.go(a.dataset.go, p);
      });
      render();
      return { render: render, refresh: function () { return API.swr('tasks.mine', {}, function (r) { S().tugas = r.tugas.slice(0, 12); S().badges = { antrean: r.antrean, tugas: r.tugas.length }; window.App.updateBadges(); render(); }, { ttl: 0 }); }, onShow: function () { this.refresh().catch(function () { }); } };
    }
  };
})();
