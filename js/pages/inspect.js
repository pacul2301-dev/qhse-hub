/* inspect.js — Inspeksi mutu IQC/IPQC/OQC: daftar, formulir dengan validasi toleransi otomatis, draf lokal, detail & keputusan produk. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, C = window.Common, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc, S = function () { return window.App.S; };
  const SHIFT = [{ v: 'Shift 1', l: 'Shift 1 (06:00 – 14:00)' }, { v: 'Shift 2', l: 'Shift 2 (14:00 – 22:00)' }, { v: 'Shift 3', l: 'Shift 3 (22:00 – 06:00)' }];
  const P = window.Pages;

  /* ----- Detail ----- */
  const detailHtml = function (r) {
    const det = JSON.parse(r.Hasil_JSON || '[]');
    return '<div class="row between wrap"><div><span class="idc" style="font-size:18px">' + esc(r.ID_Inspeksi) + '</span><div class="muted small">' + esc(r.Jenis + ' • ' + r.PN + ' • Batch ' + r.Nomor_Batch) + '</div></div>' + U.badge(r.Status) + '</div>' +
      '<dl class="dl mt"><dt>Tanggal</dt><dd>' + esc(U.fmtDate(r.Tanggal)) + ' • ' + esc(r.Shift) + '</dd><dt>Area</dt><dd>' + esc(r.Area) + '</dd><dt>Inspektor</dt><dd>' + esc(r.Nama_Inspektor) + '</dd>' + (r.SN ? '<dt>SN terkait</dt><dd>' + esc(r.SN) + '</dd>' : '') + (r.Alasan_Override ? '<dt>Override manual</dt><dd>Otomatis ' + esc(r.Status_Otomatis) + ' → ' + esc(r.Status) + '<br><span class="muted" style="font-weight:400">' + esc(r.Alasan_Override) + '</span></dd>' : '') + '</dl>' +
      '<div class="card flush mt"><div class="tablewrap"><table class="t"><thead><tr><th>Parameter</th><th>Toleransi</th><th>Hasil</th><th>Status</th></tr></thead><tbody>' + det.map(function (d) { return '<tr><td>' + esc(d.parameter) + '</td><td>' + esc(C.tolText({ tipe: d.tipe, min: d.min, max: d.max, satuan: d.satuan })) + '</td><td><b>' + esc(d.nilai) + '</b> ' + esc(d.tipe === 'Visual' ? '' : d.satuan || '') + '</td><td>' + U.badge(d.status) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      (r.Catatan ? '<div class="mt"><b>Catatan inspektor</b><p class="muted">' + esc(r.Catatan) + '</p></div>' : '') + (r.ID_Foto ? '<div class="mt"><b>Foto bukti</b><div class="thumbs mt-s" id="insph"></div></div>' : '') +
      (r.Keputusan ? '<div class="banner ' + (r.Keputusan === 'Release' ? 'ok' : r.Keputusan === 'Reject' ? 'bad' : 'warn') + ' mt">' + ic('info') + '<div><b>Keputusan status produk: ' + esc(r.Keputusan) + '</b><br>' + esc(r.Catatan_Keputusan) + '<div class="tiny">oleh ' + esc(U.userName(S(), r.Diputuskan_Oleh)) + '</div></div></div>' : '') +
      '<div id="insact" class="mt"></div>';
  };
  const bindDetail = function (m, r) {
    const a = $('#insact', m.el), role = S().user.role, bad = r.Status === 'Hold' || r.Status === 'Fail';
    if (r.ID_Foto) C.loadPhotos($('#insph', m.el), r.ID_Foto);
    let h = '';
    if (bad && (role === 'MANAJER' || role === 'ADMIN')) h += '<div class="card" style="background:var(--bg)"><h3>Keputusan status produk</h3><div class="sub">Wajib dengan catatan. Inspektor & Pemilik Area akan diberi tahu.</div>' + U.seg('kp', ['Release', 'Hold', 'Reject'], r.Keputusan || 'Hold') + '<textarea class="textarea mt-s" id="kc" placeholder="Catatan keputusan…"></textarea><button class="btn teal mt-s" id="kgo">' + ic('check') + 'Simpan keputusan</button></div>';
    if (bad && (role === 'ADMIN' || role === 'INSPEKTOR')) h += '<button class="btn bad mt-s" id="mkncr">' + ic('ncr') + 'Buat NCR dari temuan</button>';
    a.innerHTML = h; if (!h) return;
    if ($('#kgo', a)) $('#kgo', a).onclick = async function () { const k = U.segVal(a, 'kp'), c = $('#kc', a).value.trim(); if (!c) return U.toast('Catatan keputusan wajib diisi.', 'warn'); this.disabled = true; try { await API.call('inspeksi.keputusan', { id: r.ID_Inspeksi, keputusan: k, catatan: c }); U.toast('Keputusan tersimpan.'); m.close(); refreshAll(); } catch (e) { U.toast(e.message, 'bad'); this.disabled = false; } };
    U.bindSeg(a, 'kp', function () { });
    if ($('#mkncr', a)) $('#mkncr', a).onclick = function () { m.close(); P.ncr.openNew({ ID_Sumber: r.ID_Inspeksi, Judul: 'Temuan ' + r.Status + ' ' + r.PN + ' batch ' + r.Nomor_Batch, Area: r.Area, Deskripsi: (r.Parameter || '') }); };
  };
  const refreshAll = function () { API.dirty(); API.swr('tasks.mine', {}, function (r) { S().tugas = r.tugas.slice(0, 12); window.App.updateBadges(r.antrean, r.tugas.length); }, { force: true }).catch(function () { }); const v = window.App.views.inspect; if (v && v.ctrl.refresh) v.ctrl.refresh(); };

  P.inspect = {
    detailHtml: detailHtml, bindDetail: bindDetail,
    prefetch: function () { API.swr('ent.list', { ent: 'inspeksi', page: 1, q: '', f: {}, limit: 15 }, function () { }, { ttl: 30000 }).catch(function () { }); },
    mount: function (el, params) {
      const me = S().user, canNew = me.role === 'INSPEKTOR', st = { page: 1, q: '', status: '', jenis: '' };
      let mode = 'list', F = null;
      const list = function () {
        mode = 'list'; window.scrollTo(0, 0);
        el.innerHTML = '<div class="pagehead"><div><h1>Inspeksi Mutu</h1><p>Hasil IQC, IPQC, dan OQC dengan validasi toleransi otomatis.</p></div>' + (canNew ? '<button class="btn pri" id="new">' + ic('plus') + 'Inspeksi Baru</button>' : '') + '</div><div class="card flush"><div class="toolbar"><div class="search"><input class="input" style="padding-left:38px" id="q" placeholder="Cari ID, batch, PN, inspektor…">' + ic('search', 'sm').replace('class="i sm"', 'class="i sm" style="position:absolute;left:12px;top:12px;color:var(--tx3)"') + '</div><div class="chips" id="stf">' + ['', 'Pass', 'Hold', 'Fail'].map(function (s) { return '<button class="chip ' + (s === st.status ? 'on' : '') + '" data-v="' + s + '">' + (s || 'Semua') + '</button>'; }).join('') + '</div><select class="select" id="jf" style="width:auto"><option value="">Semua jenis</option><option>IQC</option><option>IPQC</option><option>OQC</option></select></div><div class="tablewrap" id="tb">' + U.skeleton(5) + '</div><div id="pg"></div></div>';
        if (canNew) $('#new', el).onclick = function () { form(); };
        $('#q', el).addEventListener('input', U.debounce(function (e) { st.q = e.target.value.trim(); st.page = 1; load(true); }, 300));
        $('#stf', el).addEventListener('click', function (e) { const b = e.target.closest('.chip'); if (!b) return; st.status = b.dataset.v; st.page = 1; $$('.chip', $('#stf', el)).forEach(function (x) { x.classList.toggle('on', x === b); }); load(true); });
        $('#jf', el).onchange = function (e) { st.jenis = e.target.value; st.page = 1; load(true); };
        load();
      };
      let rows = [];
      const draw = function (res) {
        rows = res.rows; const tb = $('#tb', el); if (!tb) return;
        tb.innerHTML = res.rows.length ? '<table class="t cards"><thead><tr><th>ID</th><th>Jenis / PN</th><th>Batch</th><th>Area</th><th>Inspektor</th><th>Tanggal</th><th>Status</th></tr></thead><tbody>' + res.rows.map(function (r, i) { return '<tr class="click" data-i="' + i + '"><td data-l="ID"><span class="idc">' + esc(r.ID_Inspeksi) + '</span></td><td data-l="Jenis / PN"><b>' + esc(r.Jenis) + '</b> <span class="muted small">' + esc(r.PN) + '</span></td><td data-l="Batch">' + esc(r.Nomor_Batch) + '</td><td data-l="Area">' + esc(r.Area) + '</td><td data-l="Inspektor">' + esc(r.Nama_Inspektor) + '</td><td data-l="Tanggal">' + esc(U.fmtDate(r.Tanggal)) + '</td><td data-l="Status">' + U.badge(r.Status) + (r.Keputusan ? ' <span class="badge gray">' + esc(r.Keputusan) + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table>' : U.empty('inspect', 'Belum ada inspeksi', canNew ? 'Mulai dengan tombol Inspeksi Baru.' : 'Tidak ada data yang cocok.');
        $('#pg', el).innerHTML = U.pager(res.page, res.pages, res.total, res.limit);
      };
      const load = function (force) { if (mode !== 'list') return Promise.resolve(); const f = {}; if (st.status) f.Status = st.status; if (st.jenis) f.Jenis = st.jenis; return API.swr('ent.list', { ent: 'inspeksi', page: st.page, q: st.q, f: f, limit: 15 }, draw, { force: force, ttl: 20000, onError: function (e) { const tb = $('#tb', el); if (tb) tb.innerHTML = U.empty('cloud', 'Gagal memuat', e.message); } }); };
      el.addEventListener('click', function (e) {
        const tr = e.target.closest('tr[data-i]'); if (tr && mode === 'list') return C.openRecord('inspeksi', rows[tr.dataset.i].ID_Inspeksi);
        const pg = e.target.closest('#pg [data-pg]'); if (pg) { st.page = Number(pg.dataset.pg); load(); }
      });

      /* ----- Formulir ----- */
      const draftKey = 'qhse.insdraft.' + me.email;
      const form = function (restore) {
        mode = 'form'; window.scrollTo(0, 0);
        const d = restore || { jenis: 'IPQC', pn: '', batch: '', shift: 'Shift 1', area: '', sn: '', vals: {}, ovr: false, ovrStatus: 'Hold', ovrAlasan: '', note: '' }; F = d;
        el.innerHTML = '<div class="pagehead"><div><h1>Formulir Inspeksi Mutu</h1><p>Catat hasil IQC, IPQC, atau OQC dengan validasi toleransi otomatis.</p></div><span class="badge teal" id="draftchip">' + ic('save') + 'Draf otomatis aktif</span></div><div class="split"><div class="col gap-l"><div class="card"><h3>' + ic('filter', 'sm') + ' Konteks Inspeksi</h3><div class="mt-s">' + U.seg('jn', [{ v: 'IQC', l: 'IQC (Incoming)' }, { v: 'IPQC', l: 'IPQC (In-Process)' }, { v: 'OQC', l: 'OQC (Outgoing)' }], d.jenis) + '</div><div class="form two mt">' + U.field('Nomor Produk (PN) *', C.pnSel('pn', d.pn)) + U.field('Nomor Batch *', '<input class="input" id="batch" maxlength="40" placeholder="#B-2026-904" value="' + esc(d.batch) + '">') + U.field('Shift *', '<select class="select" id="shift">' + U.opts(SHIFT, d.shift) + '</select>') + U.field('Area / Line *', C.areaSel('area', d.area)) + U.field('SN terkait (opsional)', '<input class="input" id="sn" maxlength="80" placeholder="SN-20261206-001" value="' + esc(d.sn) + '">', 'Pisahkan dengan koma bila lebih dari satu.', 'full') + '</div></div>' +
          '<div class="card flush"><div style="padding:18px 20px 8px"><h3>' + ic('list', 'sm') + ' Parameter & Pengukuran</h3><div class="sub" id="psub"></div></div><div class="tablewrap" id="ptb"></div><div style="padding:14px 20px;background:var(--bg);border-top:1px solid var(--line)"><label class="row"><span class="switch"><input type="checkbox" id="ovr"' + (d.ovr ? ' checked' : '') + '><i></i></span><span><b>Override status manual</b><div class="small muted">Wajib alasan tertulis untuk jejak audit.</div></span></label><div id="ovrbox" class="' + (d.ovr ? '' : 'hide') + ' form two mt-s"><div class="field"><label>Status akhir</label><select class="select" id="ovrst">' + U.opts(['Pass', 'Hold', 'Fail'], d.ovrStatus) + '</select></div><div class="field"><label>Alasan *</label><input class="input" id="ovrw" maxlength="300" value="' + esc(d.ovrAlasan) + '" placeholder="Justifikasi engineering"></div></div></div></div>' +
          '<div class="card"><h3>' + ic('camera', 'sm') + ' Bukti & Catatan</h3><div class="mt-s" id="evid">' + C.photoDrop('Ambil / unggah foto inspeksi') + '</div><div class="field mt"><label>Catatan inspektor</label><textarea class="textarea" id="note" maxlength="800" placeholder="Temuan, kondisi sampel, tindak lanjut…">' + esc(d.note) + '</textarea></div></div></div>' +
          '<aside class="sticky col"><div class="card"><div class="row between"><h3>Status Inspeksi</h3>' + ic('act') + '</div><div id="ovs" class="mt-s"></div><div class="stat3 mt"><div style="background:var(--ok-bg);color:var(--ok-tx)"><b id="cp">0</b>Pass</div><div style="background:var(--warn-bg);color:var(--warn-tx)"><b id="ch">0</b>Hold</div><div style="background:var(--bad-bg);color:var(--bad-tx)"><b id="cf">0</b>Fail</div></div><div class="banner info small mt">' + ic('mail') + '<div>Hold/Fail memberi tahu Manajer QHSE & Pemilik Area secara otomatis.</div></div><button class="btn pri lg block mt" id="send">' + ic('send') + 'Kirim Inspeksi</button><button class="btn block mt-s" id="savedraft">' + ic('save') + 'Simpan Draf</button><button class="btn block mt-s" id="cancel">Batal</button></div></aside></div>';
        F.photos = C.photoPicker($('#evid', el), 4);
        U.bindSeg(el, 'jn', function (v) { d.jenis = v; paramTable(); persist(); });
        ['pn', 'batch', 'shift', 'area', 'sn', 'note', 'ovrst', 'ovrw'].forEach(function (id) { const n = $('#' + id, el); n.addEventListener('input', function () { collect(); if (id === 'pn') paramTable(); persist(); }); });
        $('#ovr', el).onchange = function () { $('#ovrbox', el).classList.toggle('hide', !this.checked); collect(); summary(); persist(); };
        $('#send', el).onclick = submit; $('#cancel', el).onclick = function () { list(); };
        $('#savedraft', el).onclick = function () { collect(); saveDraft(true); };
        paramTable();
      };
      const collect = function () { const d = F; d.pn = U.val(el, 'pn'); d.batch = U.val(el, 'batch'); d.shift = U.val(el, 'shift'); d.area = U.val(el, 'area'); d.sn = U.val(el, 'sn'); d.note = U.val(el, 'note'); d.ovr = $('#ovr', el).checked; d.ovrStatus = U.val(el, 'ovrst'); d.ovrAlasan = U.val(el, 'ovrw'); };
      const saveDraft = function (toast) { collect(); API.LS.set(draftKey, { jenis: F.jenis, pn: F.pn, batch: F.batch, shift: F.shift, area: F.area, sn: F.sn, vals: F.vals, ovr: F.ovr, ovrStatus: F.ovrStatus, ovrAlasan: F.ovrAlasan, note: F.note, t: Date.now() }); const c = $('#draftchip', el); if (c) c.innerHTML = ic('check') + 'Draf tersimpan ' + new Date().toTimeString().slice(0, 5); if (toast) U.toast('Draf disimpan di perangkat ini.'); };
      const persist = U.debounce(function () { if (mode === 'form') saveDraft(false); }, 500);
      const params_ = function () { return S().parameter.filter(function (p) { return p.jenis === F.jenis && (p.pn === F.pn || p.pn === '*'); }); };
      const paramTable = function () {
        const ps = params_(), tb = $('#ptb', el); $('#psub', el).textContent = ps.length + ' parameter • Terhubung ke Master Parameter • validasi toleransi otomatis aktif';
        if (!F.pn) { tb.innerHTML = U.empty('inspect', 'Pilih produk (PN) dahulu', 'Parameter akan dimuat sesuai jenis inspeksi & produk.'); return summary(); }
        if (!ps.length) { tb.innerHTML = U.empty('warn', 'Belum ada parameter', 'Hubungi Staf QA untuk menambahkan parameter ' + F.jenis + ' bagi PN ini.'); return summary(); }
        tb.innerHTML = '<table class="t ptable"><thead><tr><th>Parameter</th><th>Toleransi</th><th>Hasil aktual</th><th>Status otomatis</th></tr></thead><tbody>' + ps.map(function (p) {
          const v = F.vals[p.id] === undefined ? '' : F.vals[p.id], inp = p.tipe === 'Visual' ? '<select class="select" data-p="' + p.id + '" style="min-height:42px;max-width:140px">' + U.opts(['Pass', 'Hold', 'Fail'], v, 'Pilih…') + '</select>' : '<div class="row gap-s"><input class="input" inputmode="decimal" data-p="' + p.id + '" value="' + esc(v) + '" placeholder="0.00"><span class="muted small">' + esc(p.satuan) + '</span></div>';
          return '<tr data-r="' + p.id + '"><td class="nm"><b>' + esc(p.nama) + '</b><small>' + esc(p.id + ' • ' + p.metode) + '</small></td><td>' + esc(C.tolText(p)) + '</td><td>' + inp + '</td><td data-s></td></tr>';
        }).join('') + '</tbody></table>';
        tb.oninput = tb.onchange = function (e) { const t = e.target.closest('[data-p]'); if (!t) return; F.vals[t.dataset.p] = t.value.trim(); rowStatus(t.dataset.p); summary(); persist(); };
        ps.forEach(function (p) { rowStatus(p.id); }); summary();
      };
      const rowStatus = function (id) {
        const p = S().parameter.filter(function (x) { return x.id === id; })[0], tr = $('tr[data-r="' + id + '"]', el); if (!tr) return;
        const s = C.evalParam(p, F.vals[id], S().tol); tr.className = s === 'Hold' ? 'hold' : s === 'Fail' ? 'fail' : '';
        $('[data-s]', tr).innerHTML = s ? U.badge(s) : '<span class="muted small">menunggu input</span>';
        const inp = $('input[data-p]', tr); if (inp) inp.classList.toggle('warnb', s === 'Hold');
      };
      const calc = function () {
        const ps = params_(), c = { Pass: 0, Hold: 0, Fail: 0 }; let filled = 0;
        ps.forEach(function (p) { const s = C.evalParam(p, F.vals[p.id], S().tol); if (s) { c[s]++; filled++; } });
        return { c: c, filled: filled, total: ps.length, overall: c.Fail ? 'Fail' : c.Hold ? 'Hold' : 'Pass' };
      };
      const summary = function () {
        const r = calc(); $('#cp', el).textContent = r.c.Pass; $('#ch', el).textContent = r.c.Hold; $('#cf', el).textContent = r.c.Fail;
        const ov = $('#ovr', el).checked ? U.val(el, 'ovrst') : null, fin = ov || r.overall, o = $('#ovs', el);
        if (!r.total || r.filled < r.total) o.innerHTML = '<div class="banner info">' + ic('info') + '<div><b>Lengkapi pengukuran</b><br><span class="small">' + r.filled + ' dari ' + r.total + ' parameter terisi.</span></div></div>';
        else o.innerHTML = '<div class="banner ' + (fin === 'Pass' ? 'ok' : fin === 'Hold' ? 'warn' : 'bad') + '">' + ic(fin === 'Pass' ? 'ok' : 'warn') + '<div><b>' + fin.toUpperCase() + (ov ? ' (override)' : '') + (r.c.Hold + r.c.Fail ? ' — ' + (r.c.Hold + r.c.Fail) + ' parameter di luar toleransi' : ' — semua dalam toleransi') + '</b>' + (fin !== 'Pass' && F.batch ? '<br><span class="small">Batch ' + esc(F.batch) + ' memerlukan disposisi.</span>' : '') + '</div></div>';
      };
      const submit = async function () {
        collect(); const ps = params_(), r = calc();
        if (!F.pn || !F.batch || !F.area) return U.toast('Lengkapi PN, nomor batch, dan area.', 'warn');
        if (!ps.length || r.filled < ps.length) return U.toast('Semua parameter wajib diisi.', 'warn');
        if (F.ovr && !F.ovrAlasan) return U.toast('Alasan override wajib diisi.', 'warn');
        if (F.photos.files.length && !API.online) return U.toast('Foto tidak dapat diunggah saat offline.', 'warn');
        const btn = $('#send', el); btn.disabled = true; btn.innerHTML = ic('refresh') + 'Mengirim…';
        try {
          const row = { Jenis: F.jenis, PN: F.pn, Nomor_Batch: F.batch, Shift: F.shift, Area: F.area, SN: F.sn, Catatan: F.note };
          if (F.ovr) { row.Status = F.ovrStatus; row.Alasan_Override = F.ovrAlasan; }
          if (F.photos.files.length) row.ID_Foto = (await F.photos.upload('foto')).join(',');
          const res = await API.write('ent.save', { ent: 'inspeksi', row: row, hasil: ps.map(function (p) { return { id: p.id, nilai: F.vals[p.id] }; }), idem: U.uid() }, { queue: true, label: 'Inspeksi ' + F.pn });
          API.LS.del(draftKey); result(res.queued ? null : res.row, r);
        } catch (e) { U.toast(e.message, 'bad'); btn.disabled = false; btn.innerHTML = ic('send') + 'Kirim Inspeksi'; }
      };
      const result = function (row, r) {
        mode = 'result'; const st2 = row ? row.Status : r.overall;
        el.innerHTML = '<div class="pagehead"><div><h1>Formulir Inspeksi Mutu</h1></div></div><div class="card center" style="max-width:560px;margin:10px auto;padding:34px 24px"><div class="vres ' + (st2 === 'Pass' ? 'ok' : 'bad') + '" style="padding:0"><div class="big" style="' + (st2 === 'Hold' ? 'background:var(--warn-bg);color:var(--warn-tx)' : '') + '">' + ic(st2 === 'Pass' ? 'check' : 'warn', 'xl') + '</div></div><h2>' + (row ? 'Inspeksi tercatat: ' + esc(st2) : 'Inspeksi tersimpan offline') + '</h2><p class="muted mt-s">' + (row ? 'Nomor <b class="idc">' + esc(row.ID_Inspeksi) + '</b> • Batch ' + esc(row.Nomor_Batch) + (st2 !== 'Pass' ? '<br>Manajer QHSE & Pemilik Area telah diberi tahu.' : '') : 'Akan dikirim otomatis saat perangkat tersambung.') + '</p><div class="row wrap mt" style="justify-content:center">' + (row && st2 !== 'Pass' && S().user.role === 'INSPEKTOR' ? '<button class="btn bad" id="rn">' + ic('ncr') + 'Buat NCR dari temuan</button>' : '') + '<button class="btn teal" id="rg">' + ic('plus') + 'Inspeksi baru</button><button class="btn" id="rl">Lihat daftar</button></div></div>';
        $('#rg', el).onclick = function () { form(); }; $('#rl', el).onclick = function () { list(); }; if ($('#rn', el)) $('#rn', el).onclick = function () { P.ncr.openNew({ ID_Sumber: row.ID_Inspeksi, Judul: 'Temuan ' + st2 + ' ' + row.PN + ' batch ' + row.Nomor_Batch, Area: row.Area, Deskripsi: row.Parameter }); };
        API.dirty(); refreshAll();
      };
      const start = function (p) {
        if (p && p.baru && canNew) { const dr = API.LS.get(draftKey, null); if (dr && Date.now() - dr.t < 7 * 86400000 && (dr.pn || dr.batch || Object.keys(dr.vals).length)) { U.confirm('Ada draf inspeksi tersimpan (' + new Date(dr.t).toLocaleString('id-ID') + '). Lanjutkan draf tersebut?', 'Lanjutkan draf').then(function (y) { if (y) form(dr); else { API.LS.del(draftKey); form(); } }); } else form(); }
        else if (p && p.id) { C.openRecord('inspeksi', p.id); }
        else if (mode !== 'form') list();
      };
      list(); if (params.baru || params.id) start(params);
      return { onShow: function (p) { if (p.baru || p.id) { start(p); location.hash = '#/inspect'; } else if (mode === 'list') load(false); }, refresh: function () { return load(true); } };
    }
  };
})();
