/* ncr.js — NCR & CAPA: papan kanban, panel detail, alur status berperan (PJ → Staf QA verifikasi → Manajer tutup), ekspor PDF ber-QR. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, C = window.Common, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc, P = window.Pages, S = function () { return window.App.S; };
  const COLS = [['Open', 'var(--bad)'], ['In Progress', 'var(--info)'], ['Verification', 'var(--warn)'], ['Closed', 'var(--ok)']];
  const REVIEW = ['ADMIN', 'MANAJER', 'STAF_QA'];
  const mine = function (r) { const u = S().user; return REVIEW.indexOf(u.role) > -1 || String(r.Penanggung_Jawab).toLowerCase() === u.email || (u.role === 'AREA_OWNER' && String(u.area).split(';').indexOf(r.Area) > -1) || (u.role === 'INSPEKTOR' && r.Pembuat === u.email); };
  const pj = function (e) { return U.userName(S(), e); };
  let cache = { ncr: [], capa: [] };

  /* ----- Formulir buat ----- */
  const formNcr = function (pre, cb) {
    pre = pre || {};
    U.modal({ title: 'NCR Baru', body: '<div class="form two">' + U.field('Judul temuan *', '<input class="input" id="j" maxlength="150" value="' + esc(pre.Judul || '') + '">', '', 'full') + U.field('Deskripsi', '<textarea class="textarea" id="d" maxlength="800">' + esc(pre.Deskripsi || '') + '</textarea>', '', 'full') + U.field('Area *', C.areaSel('a', pre.Area || '')) + U.field('Penanggung jawab *', C.userSel('p', '')) + U.field('Tenggat *', '<input class="input" type="date" id="t" value="' + U.addDays(U.today(), 7) + '" min="' + U.today() + '">') + U.field('ID sumber (opsional)', '<input class="input" id="s" placeholder="INS-… / HSE-…" value="' + esc(pre.ID_Sumber || '') + '">', 'Tautkan ke inspeksi atau laporan HSE.') + '</div>',
      buttons: [{ label: 'Batal' }, { label: 'Buat NCR', cls: 'teal', icon: 'save', onClick: async function (m) { const r = await API.call('ent.save', { ent: 'ncr', row: { Judul: U.val(m.el, 'j'), Deskripsi: U.val(m.el, 'd'), Area: U.val(m.el, 'a'), Penanggung_Jawab: U.val(m.el, 'p'), Tenggat: U.val(m.el, 't'), ID_Sumber: U.val(m.el, 's') }, idem: U.uid() }); U.toast('NCR ' + r.row.ID_NCR + ' dibuat. PJ diberi tahu.'); refresh(); if (cb) cb(r.row); else window.App.go('ncr', { id: r.row.ID_NCR }); } }] });
  };
  const formCapa = function (ncrId, cb) {
    U.modal({ title: 'CAPA Baru', body: '<div class="form two">' + U.field('Rujukan NCR/HSE *', '<input class="input" id="r" value="' + esc(ncrId || '') + '" placeholder="NCR-2026-0001">') + U.field('Jenis *', '<select class="select" id="j">' + U.opts(['Korektif', 'Preventif'], 'Korektif') + '</select>') + U.field('Uraian tindakan *', '<textarea class="textarea" id="u" maxlength="800"></textarea>', '', 'full') + U.field('Penanggung jawab *', C.userSel('p', '')) + U.field('Tenggat *', '<input class="input" type="date" id="t" value="' + U.addDays(U.today(), 14) + '" min="' + U.today() + '">') + U.field('Rencana verifikasi efektivitas', '<input class="input" id="v" maxlength="200" placeholder="mis. uji tekan 30 hari pasca-perbaikan">', '', 'full') + '</div>',
      buttons: [{ label: 'Batal' }, { label: 'Buat CAPA', cls: 'teal', icon: 'save', onClick: async function (m) { const r = await API.call('ent.save', { ent: 'capa', row: { ID_Rujukan: U.val(m.el, 'r'), Jenis: U.val(m.el, 'j'), Uraian: U.val(m.el, 'u'), Penanggung_Jawab: U.val(m.el, 'p'), Tenggat: U.val(m.el, 't'), Rencana_Verifikasi: U.val(m.el, 'v') }, idem: U.uid() }); U.toast('CAPA ' + r.row.ID_CAPA + ' dibuat.'); refresh(); if (cb) cb(r.row); } }] });
  };
  const refresh = function () { API.dirty(); const v = window.App.views.ncr; if (v && v.ctrl.refresh) v.ctrl.refresh(); API.swr('tasks.mine', {}, function (r) { S().tugas = r.tugas.slice(0, 12); window.App.updateBadges(r.antrean, r.tugas.length); }, { force: true }).catch(function () { }); };

  /* ----- Detail ----- */
  async function detail(box, kind, id, onDone, closeFn) {
    box.innerHTML = '<div style="padding:20px">' + U.skeleton(5) + '</div>';
    let row, capas = [];
    try {
      row = (await API.call('ent.get', { ent: kind === 'capa' ? 'capa' : 'ncr', id: id })).row;
      if (kind === 'ncr') capas = (await API.call('ent.list', { ent: 'capa', f: { ID_Rujukan: id }, limit: 50 })).rows;
    } catch (e) { box.innerHTML = '<div style="padding:20px">' + U.empty('bad', 'Tidak dapat membuka', e.message) + '</div>'; return; }
    const role = S().user.role, d = U.due(row.Tenggat, row.Status === 'Closed'), tinjau = REVIEW.indexOf(role) > -1;
    let h = '<div style="padding:18px 20px"><div class="row between wrap"><div class="row wrap gap-s"><h2 class="idc">' + esc(id) + '</h2>' + U.badge(row.Status) + (d.late ? '<span class="badge bad">' + ic('clock') + 'Terlambat</span>' : '') + '</div>' + (closeFn ? '<button class="iconbtn" data-close aria-label="Tutup">' + ic('x') + '</button>' : '') + '</div>';
    if (kind === 'ncr') {
      h += (row.ID_Sumber ? '<a href="#" class="badge info mt-s" data-src="' + esc(row.ID_Sumber) + '">' + ic('link') + 'Sumber: ' + esc(row.ID_Sumber) + '</a>' : '') + '<h3 class="mt" style="font-size:18px">' + esc(row.Judul) + '</h3><div class="row wrap gap-l small muted mt-s"><span class="row gap-s">' + ic('pin', 'sm') + esc(row.Area) + '</span><span class="row gap-s" style="' + (d.late ? 'color:var(--bad)' : '') + '">' + ic('clock', 'sm') + 'Tenggat ' + esc(U.fmtDate(row.Tenggat)) + '</span><span class="row gap-s">' + ic('user', 'sm') + esc(pj(row.Penanggung_Jawab)) + '</span></div>' + (row.Deskripsi ? '<p class="mt-s muted">' + esc(row.Deskripsi) + '</p>' : '') +
        '<div class="card mt" style="background:var(--bg)"><div class="row between"><h3>' + ic('wrench', 'sm') + ' Tindakan Korektif & Preventif</h3>' + (role === 'ADMIN' ? '<button class="btn sm" data-newcapa>' + ic('plus', 'sm') + 'CAPA</button>' : '') + '</div>' + (capas.length ? capas.map(function (c) { return '<div style="border-top:1px solid var(--line);padding:10px 0;margin-top:8px"><div class="row between wrap"><a href="#" data-capa="' + esc(c.ID_CAPA) + '" class="idc small">' + esc(c.ID_CAPA) + '</a><span class="row gap-s">' + U.badge(c.Jenis === 'Korektif' ? 'Open' : 'Info', c.Jenis) + U.badge(c.Status) + '</span></div><div class="small" style="margin-top:4px">' + esc(c.Uraian) + '</div><div class="tiny muted">Tenggat ' + esc(U.fmtDate(c.Tenggat)) + ' • ' + esc(pj(c.Penanggung_Jawab)) + ' • verifikasi: ' + esc(c.Verifikasi_Efektivitas) + '</div></div>'; }).join('') : '<p class="small muted mt-s">Belum ada CAPA' + (role === 'ADMIN' ? '. Tambahkan lewat tombol CAPA.' : ' — menunggu Admin menetapkan tindakan.') + '</p>') + '</div>';
    } else {
      h += '<div class="small muted mt-s">Rujukan: <a href="#" data-ncr="' + esc(row.ID_Rujukan) + '">' + esc(row.ID_Rujukan) + '</a> • ' + esc(row.Area) + '</div><h3 class="mt" style="font-size:18px">' + esc(row.Jenis) + ': ' + esc(row.Uraian) + '</h3><div class="row wrap gap-l small muted mt-s"><span class="row gap-s">' + ic('user', 'sm') + esc(pj(row.Penanggung_Jawab)) + '</span><span class="row gap-s" style="' + (d.late ? 'color:var(--bad)' : '') + '">' + ic('clock', 'sm') + 'Tenggat ' + esc(U.fmtDate(row.Tenggat)) + '</span></div>' +
        '<div class="card mt" style="background:var(--bg)"><div class="row between"><h3>' + ic('check', 'sm') + ' Verifikasi Efektivitas</h3>' + U.badge(row.Verifikasi_Efektivitas) + '</div><p class="small muted mt-s">' + esc(row.Rencana_Verifikasi || 'Belum ada rencana verifikasi.') + '</p>' + (row.Catatan_Verifikasi ? '<p class="small mt-s"><b>Catatan:</b> ' + esc(row.Catatan_Verifikasi) + '</p>' : '') + '</div>' +
        '<h3 class="mt">Riwayat</h3><div class="tl mt-s">' + (JSON.parse(row.Riwayat || '[]').slice().reverse().map(function (r) { return '<div class="it ok"><b class="small">' + esc(r.aksi) + '</b><div class="tiny muted">' + esc(r.oleh) + ' • ' + esc(U.fmtDT(r.waktu)) + '</div>' + (r.catatan ? '<div class="small">' + esc(r.catatan) + '</div>' : '') + '</div>'; }).join('') || '<span class="small muted">Belum ada aktivitas.</span>') + '</div>';
    }
    // aksi
    const A = []; const st = row.Status, can = mine(row);
    if (can && st === 'Open') A.push(['prog', 'In Progress', 'Mulai kerjakan', 'btn teal']);
    if (can && st === 'In Progress') A.push(['prog', 'Verification', 'Ajukan verifikasi', 'btn teal']);
    if (tinjau && st === 'Verification' && (kind === 'ncr' || row.Verifikasi_Efektivitas === 'Menunggu' || row.Verifikasi_Efektivitas === 'Efektif')) A.push(['back', 'In Progress', 'Kembalikan', 'btn']);
    if (kind === 'capa' && st === 'Verification' && row.Verifikasi_Efektivitas === 'Menunggu' && (role === 'STAF_QA' || role === 'ADMIN')) { A.push(['ver', 'Efektif', 'Verifikasi: Efektif', 'btn teal']); A.push(['ver', 'Tidak Efektif', 'Tidak efektif', 'btn bad']); }
    if (kind === 'capa' && st === 'Verification' && row.Verifikasi_Efektivitas === 'Efektif' && (role === 'MANAJER' || role === 'ADMIN')) A.push(['close', '', 'Tutup CAPA', 'btn pri']);
    if (kind === 'ncr' && st === 'Verification' && tinjau) A.push(['ncrclose', 'Closed', 'Tutup NCR', 'btn pri']);
    h += '<div class="row wrap mt" style="gap:8px">' + A.map(function (a, i) { return '<button class="' + a[3] + '" data-a="' + i + '">' + a[2] + '</button>'; }).join('') + (kind === 'ncr' ? '<button class="btn" data-pdf>' + ic('file') + 'PDF + QR</button>' : '') + '</div></div>';
    box.innerHTML = h;
    const done = function () { refresh(); if (onDone) onDone(); detail(box, kind, id, onDone, closeFn); };
    box.onclick = async function (e) {
      const t = e.target;
      if (t.closest('[data-close]')) return closeFn && closeFn();
      const s = t.closest('[data-src]'); if (s) { e.preventDefault(); return C.openRecord(/^INS-/.test(s.dataset.src) ? 'inspeksi' : 'hse', s.dataset.src); }
      const c = t.closest('[data-capa]'); if (c) { e.preventDefault(); return P.ncr.openCapa(c.dataset.capa, done); }
      const n = t.closest('[data-ncr]'); if (n) { e.preventDefault(); return P.ncr.openNcr(n.dataset.ncr, done); }
      if (t.closest('[data-newcapa]')) return formCapa(id, done);
      if (t.closest('[data-pdf]')) { const b = t.closest('button'); b.disabled = true; try { const pl = (await API.call('doc.payload', { tipe: 'NCR', id: id })).payload, blob = await window.Docs.ncrPDF(row, capas, pl, { perusahaan: S().config.NAMA_PERUSAHAAN, alamat: S().config.ALAMAT_PERUSAHAAN }); U.downloadBlob(blob, id + '.pdf'); API.call('data.exportLog', { ent: 'ncr', format: 'pdf', jumlah: 1, filter: id }).catch(function () { }); } catch (er) { U.toast(er.message, 'bad'); } b.disabled = false; return; }
      const btn = t.closest('[data-a]'); if (!btn) return; const a = A[btn.dataset.a]; btn.disabled = true;
      try {
        if (a[0] === 'prog' || a[0] === 'back') { let cat = ''; if (a[1] === 'Verification' && kind === 'capa') { cat = await U.prompt('Ajukan verifikasi', 'Catatan pelaksanaan (apa yang sudah dikerjakan) *'); if (!cat) { btn.disabled = false; return; } } else if (a[0] === 'back') { cat = await U.prompt('Kembalikan ke pelaksana', 'Alasan pengembalian *'); if (!cat) { btn.disabled = false; return; } } await API.call(kind === 'capa' ? 'capa.progress' : 'ncr.progress', { id: id, status: a[1], catatan: cat }); U.toast('Status diperbarui.'); }
        else if (a[0] === 'ver') { const cat = await U.prompt(a[1] === 'Efektif' ? 'Verifikasi efektif' : 'Tidak efektif', 'Catatan verifikasi' + (a[1] === 'Efektif' ? ' (opsional)' : ' *'), { req: a[1] !== 'Efektif' }); if (cat === null) { btn.disabled = false; return; } await API.call('capa.verify', { id: id, hasil: a[1], catatan: cat }); U.toast('Hasil verifikasi tersimpan.'); }
        else if (a[0] === 'close') { const cat = await U.prompt('Tutup CAPA', 'Catatan penutupan (opsional)', { req: false }); if (cat === null) { btn.disabled = false; return; } await API.call('capa.close', { id: id, catatan: cat }); U.toast('CAPA ditutup.'); }
        else if (a[0] === 'ncrclose') { if (!(await U.confirm('Tutup NCR ini? Semua CAPA terkait harus sudah Closed.', 'Tutup NCR'))) { btn.disabled = false; return; } await API.call('ncr.progress', { id: id, status: 'Closed' }); U.toast('NCR ditutup.'); }
        done();
      } catch (er) { U.toast(er.message, 'bad'); btn.disabled = false; }
    };
  }
  const inModal = function (kind, id, cb) { const m = U.modal({ title: id, size: 'lg', body: '<div id="dm" style="margin:-20px"></div>', footer: false }); detail($('#dm', m.el), kind, id, cb, m.close); };

  P.ncr = {
    openNew: function (pre, cb) { if (['ADMIN', 'INSPEKTOR'].indexOf(S().user.role) < 0) return U.toast('Peran Anda tidak dapat membuat NCR.', 'warn'); formNcr(pre, cb); },
    openNcr: function (id, cb) { inModal('ncr', id, cb); }, openCapa: function (id, cb) { inModal('capa', id, cb); },
    prefetch: function () { API.swr('ent.list', { ent: 'ncr', page: 1, q: '', f: {}, limit: 200 }, function () { }, { ttl: 30000 }).catch(function () { }); },
    mount: function (el, params) {
      const me = S().user, st = { tab: 'ncr', area: '', late: false, sel: null };
      const shell = function () {
        el.innerHTML = '<div class="split wide" style="grid-template-columns:minmax(0,1fr)" id="sp"><div><div class="card row wrap" style="padding:12px 14px;gap:10px;margin-bottom:16px">' + U.seg('tb', [{ v: 'ncr', l: 'NCR (0)' }, { v: 'capa', l: 'CAPA (0)' }], st.tab) + '<select class="select" id="ar" style="width:auto;min-height:40px">' + U.opts(S().areas.map(function (a) { return a.nama; }), st.area, 'Semua area') + '</select><button class="chip" id="lt">' + ic('clock', 'sm') + ' Hanya terlambat</button><span class="grow"></span>' + (['ADMIN', 'INSPEKTOR'].indexOf(me.role) > -1 ? '<button class="btn pri" id="nn">' + ic('plus') + 'NCR Baru</button>' : '') + (me.role === 'ADMIN' ? '<button class="btn teal" id="nc">' + ic('plus') + 'CAPA Baru</button>' : '') + '</div><div id="kb">' + U.skeleton(4, 40) + '</div></div></div>';
        U.bindSeg(el, 'tb', function (v) { st.tab = v; board(); }); $('#ar', el).onchange = function (e) { st.area = e.target.value; board(); };
        $('#lt', el).onclick = function () { st.late = !st.late; this.classList.toggle('on', st.late); board(); };
        if ($('#nn', el)) $('#nn', el).onclick = function () { formNcr(); }; if ($('#nc', el)) $('#nc', el).onclick = function () { formCapa(); };
      };
      const board = function () {
        const kb = $('#kb', el); if (!kb) return; const rows = cache[st.tab].filter(function (r) { return (!st.area || r.Area === st.area) && (!st.late || (r.Status !== 'Closed' && r.Tenggat < U.today())); });
        const sb = $$('#tb button', el); if (sb[0]) sb[0].textContent = 'NCR (' + cache.ncr.filter(function (r) { return r.Status !== 'Closed'; }).length + ')'; if (sb[1]) sb[1].textContent = 'CAPA (' + cache.capa.filter(function (r) { return r.Status !== 'Closed'; }).length + ')';
        kb.innerHTML = '<div class="kanban">' + COLS.map(function (c) {
          const items = rows.filter(function (r) { return r.Status === c[0]; }).slice(0, c[0] === 'Closed' ? 12 : 100);
          return '<div class="kcol"><h4><i style="width:10px;height:10px;border-radius:50%;background:' + c[1] + '"></i>' + c[0] + '<span class="cnt">' + rows.filter(function (r) { return r.Status === c[0]; }).length + '</span></h4><div class="stack">' + (items.map(function (r) {
            const id = r.ID_NCR || r.ID_CAPA, d = U.due(r.Tenggat, r.Status === 'Closed');
            return '<div class="kcard ' + (st.sel === id ? 'on' : '') + '" data-id="' + esc(id) + '"><div class="t1"><span class="idc small">' + esc(id) + '</span><span class="badge ' + d.c + '">' + esc(d.t) + '</span></div><b>' + esc(r.Judul || r.Uraian) + '</b><div class="ft"><span class="row gap-s">' + ic('pin', 'sm') + esc(r.Area) + '</span><span class="avatar sm" title="' + esc(pj(r.Penanggung_Jawab)) + '">' + esc(U.initials(pj(r.Penanggung_Jawab))) + '</span></div></div>';
          }).join('') || '<div class="small muted" style="padding:8px">Kosong</div>') + '</div></div>';
        }).join('') + '</div>';
      };
      const load = function (force) {
        const a = API.swr('ent.list', { ent: 'ncr', page: 1, q: '', f: {}, limit: 200 }, function (r) { cache.ncr = r.rows; board(); }, { force: force, ttl: 20000 });
        const b = API.swr('ent.list', { ent: 'capa', page: 1, q: '', f: {}, limit: 200 }, function (r) { cache.capa = r.rows; board(); }, { force: force, ttl: 20000 });
        return Promise.all([a, b]);
      };
      const open = function (id) {
        st.sel = id; board(); const kind = /^CAPA/.test(id) ? 'capa' : 'ncr', wide = window.innerWidth >= 1100, sp = $('#sp', el);
        if (wide) { let pn = $('#panel', el); if (!pn) { sp.style.gridTemplateColumns = 'minmax(0,1fr) 420px'; pn = document.createElement('aside'); pn.id = 'panel'; pn.className = 'card flush sticky'; pn.style.maxHeight = 'calc(100vh - 100px)'; pn.style.overflow = 'auto'; sp.appendChild(pn); } detail(pn, kind, id, function () { load(true); }, function () { pn.remove(); sp.style.gridTemplateColumns = 'minmax(0,1fr)'; st.sel = null; board(); }); }
        else inModal(kind, id, function () { load(true); });
      };
      el.addEventListener('click', function (e) { const k = e.target.closest('.kcard'); if (k) open(k.dataset.id); });
      shell(); load();
      return { onShow: function (p) { load(false); if (p.id) { st.tab = /^CAPA/.test(p.id) ? 'capa' : 'ncr'; $$('#tb button', el).forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.tab); }); open(p.id); location.hash = '#/ncr'; } }, refresh: function () { return load(true); } };
    }
  };
})();
