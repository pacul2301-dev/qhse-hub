/* sn.js — Serial Number & QR: pembangun batch, keranjang (lokal + draf server), simpan all-or-nothing, label 50×25 mm (PDF/PNG), QR External, daftar & kelola SN. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, C = window.Common, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc, P = window.Pages, S = function () { return window.App.S; };
  const pad = function (n, l) { return String(n).padStart(l, '0'); };
  const seqOf = function (sn, awal) { return sn.indexOf(awal) === 0 && /^\d+$/.test(sn.slice(awal.length)) ? Number(sn.slice(awal.length)) : 0; };
  const toLbl = function (r) { return { sn: r.SN, pn: r.PN, batch: r.Batch, payload: r.Payload_QR, qr: r.Sumber_QR }; };
  const cfg = function () { return { perusahaan: S().config.NAMA_PERUSAHAAN }; };
  const dl = async function (rows, kind) {
    try { if (kind === 'pdf') U.downloadBlob(await window.Docs.labelsPDF(rows.map(toLbl), cfg()), 'label-sn-' + U.today() + '.pdf'); else U.downloadBlob(await window.Docs.labelsPNG(rows.map(toLbl)), 'label-sn-' + U.today() + '.png'); API.call('data.exportLog', { ent: 'sn', format: 'label-' + kind, jumlah: rows.length }).catch(function () { }); } catch (e) { U.toast(e.message, 'bad'); }
  };
  const labelEl = async function (it, final) {
    const d = document.createElement('div'); d.className = 'label'; const ext = it.qr === 'External';
    d.innerHTML = '<canvas></canvas><div style="min-width:0"><div class="tg" style="color:' + (ext ? '#c2410c' : 'var(--teal)') + '">QHSE HUB • ' + (ext ? 'EXTERNAL' : 'INTERNAL') + '</div><b class="trunc" style="display:block;font-size:15px">' + esc(it.sn) + '</b><div class="small muted trunc">' + esc(it.pn) + '</div>' + (final ? '<span class="badge ok" style="margin-top:4px">' + ic('check') + 'QA Passed</span>' : '<span class="badge gray" style="margin-top:4px">Pratinjau</span>') + '</div>';
    const c = await window.Docs.qrCanvas(it.payload, 200), cv = d.querySelector('canvas'); cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0); return d;
  };

  const openSN = async function (sn, cb) {
    const m = U.modal({ title: sn, size: 'lg', body: U.skeleton(4), footer: false });
    try {
      const r = (await API.call('ent.list', { ent: 'sn', f: { SN: sn }, limit: 1 })).rows[0]; if (!r) throw new Error('SN tidak ditemukan.');
      const role = S().user.role, own = r.Pembuat === S().user.email, edit = ['ADMIN', 'STAF_QA'].indexOf(role) > -1 || (role === 'INSPEKTOR' && own), del = ['ADMIN', 'STAF_QA'].indexOf(role) > -1 && (role !== 'INSPEKTOR');
      m.el.querySelector('.bd').innerHTML = '<div class="row wrap" style="gap:20px;align-items:flex-start"><div class="center"><canvas id="bq" style="width:220px;height:220px;border:1px solid var(--line);border-radius:12px;image-rendering:pixelated;background:#fff"></canvas><div class="mt-s">' + U.badge(r.Status) + ' <span class="badge ' + (r.Sumber_QR === 'External' ? 'warn' : 'teal') + '">' + esc(r.Sumber_QR) + '</span></div></div><div class="grow" style="min-width:240px"><dl class="dl" style="grid-template-columns:110px 1fr;margin-top:0"><dt>SN</dt><dd class="mono">' + esc(r.SN) + '</dd><dt>PN</dt><dd>' + esc(r.PN) + '</dd><dt>Batch</dt><dd>' + esc(r.Batch || '-') + '</dd><dt>Dibuat</dt><dd>' + esc(U.fmtDate(r.Tanggal_Dibuat)) + ' oleh ' + esc(U.userName(S(), r.Pembuat)) + '</dd>' + (r.Diganti_Oleh ? '<dt>Diganti oleh</dt><dd>' + esc(r.Diganti_Oleh) + '</dd>' : '') + '<dt>Payload QR</dt><dd class="mono small" style="font-weight:400;word-break:break-all">' + esc(r.Payload_QR) + '</dd></dl><div class="row wrap mt" style="gap:8px"><button class="btn sm" data-d="pdf">' + ic('file', 'sm') + 'Label PDF</button><button class="btn sm" data-d="png">' + ic('download', 'sm') + 'PNG</button>' + (r.Link_QR ? '<button class="btn sm" data-ext="view">' + ic('eye', 'sm') + 'Lihat QR External</button>' : '') + '</div></div></div><div id="sact" class="mt"></div>';
      window.Docs.qrCanvas(r.Payload_QR, 440).then(function (c) { const cv = $('#bq', m.el); if (cv) { cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0); } });
      let h = '';
      if (edit && r.Status !== 'Obsolete') h += '<div class="card" style="background:var(--bg)"><h3>Kelola SN</h3><div class="sub">Mengubah batch/nomor membuat QR baru; QR lama otomatis berstatus Obsolete.</div><div class="form two"><div class="field"><label>Batch</label><input class="input" id="eb" maxlength="40" value="' + esc(r.Batch) + '"></div><div class="field"><label>Nomor SN baru (opsional)</label><input class="input" id="en" maxlength="40" placeholder="kosongkan bila tetap"></div><div class="field"><label>Status</label><select class="select" id="es">' + U.opts([r.Status].concat(['Aktif', 'Rusak', 'Obsolete'].filter(function (x) { return x !== r.Status; })), r.Status) + '</select></div></div><div class="row wrap mt-s" style="gap:8px"><button class="btn teal sm" data-act="edit">' + ic('save', 'sm') + 'Simpan perubahan</button>' + (del ? '<button class="btn bad sm" data-act="del">' + ic('trash', 'sm') + 'Hapus</button>' : '') + '</div></div>';
      if (edit && r.Sumber_QR === 'External') h += '<div class="card mt-s" style="background:var(--bg)"><h3>QR External</h3><div class="sub">Buat lewat layanan generator (dikonfigurasi Admin) atau unggah gambar QR dari pihak ketiga.</div><div class="row wrap" style="gap:8px"><button class="btn sm" data-ext="gen">' + ic('refresh', 'sm') + 'Buat via generator</button><button class="btn sm" data-ext="up">' + ic('upload', 'sm') + 'Unggah gambar QR</button><input type="file" accept="image/png,image/jpeg" hidden id="eu"></div></div>';
      $('#sact', m.el).innerHTML = h;
      m.el.onclick = async function (e) {
        const d = e.target.closest('[data-d]'); if (d) return dl([r], d.dataset.d);
        const x = e.target.closest('[data-ext]'), a = e.target.closest('[data-act]');
        try {
          if (x && x.dataset.ext === 'view') { const u = await API.file(r.Link_QR.replace(/^drive:/, '')); U.modal({ title: 'QR External — ' + r.SN, size: 'sm', footer: false, body: '<img src="' + u + '" style="width:100%;border-radius:10px">' }); }
          if (x && x.dataset.ext === 'gen') { x.disabled = true; const g = await API.call('sn.extGenerate', { sns: [r.SN] }); U.toast(g.berhasil ? 'QR External dibuat.' : 'Gagal: ' + (g.gagal[0] && g.gagal[0].alasan), g.berhasil ? 'ok' : 'bad'); m.close(); if (cb) cb(); }
          if (x && x.dataset.ext === 'up') $('#eu', m.el).click();
          if (a && a.dataset.act === 'edit') { const nb = U.val(m.el, 'eb'), nn = U.val(m.el, 'en'), ns = U.val(m.el, 'es'); if (nb !== r.Batch || nn) await API.call('sn.edit', { sn: r.SN, batch: nb, newSn: nn }); if (!nn && ns !== r.Status && ns !== 'Diedit') await API.call('sn.status', { sn: r.SN, status: ns }); U.toast('SN diperbarui. QR lama dinyatakan Obsolete bila data berubah.'); m.close(); if (cb) cb(); }
          if (a && a.dataset.act === 'del') { if (!(await U.confirm('Hapus SN ' + r.SN + '? Hanya bisa jika belum dipakai di inspeksi/NCR/izin.', 'Hapus', 'bad'))) return; await API.call('sn.delete', { sn: r.SN }); U.toast('SN dihapus.'); m.close(); if (cb) cb(); }
        } catch (er) { U.toast(er.message, 'bad'); }
      };
      const eu = $('#eu', m.el); if (eu) eu.onchange = async function () { const f = eu.files[0]; if (!f) return; try { await API.call('sn.extUpload', { sn: r.SN, mime: f.type, name: f.name, b64: await U.readFileB64(f) }); U.toast('Gambar QR External tersimpan.'); m.close(); if (cb) cb(); } catch (er) { U.toast(er.message, 'bad'); } };
    } catch (e) { m.el.querySelector('.bd').innerHTML = U.empty('bad', 'Tidak dapat membuka SN', e.message); }
  };

  P.sn = {
    openSN: openSN,
    prefetch: function () { API.swr('ent.list', { ent: 'sn', page: 1, q: '', f: {}, limit: 12 }, function () { }, { ttl: 30000 }).catch(function () { }); },
    mount: function (el) {
      const me = S().user, canBuild = ['ADMIN', 'STAF_QA', 'INSPEKTOR'].indexOf(me.role) > -1, ckey = 'qhse.cart.' + me.email;
      let cart = API.LS.get(ckey, []), pn = '', batch = '', qty = 1, qr = 'Internal', info = null, saved = [], rows = [], sel = {}, st = { page: 1, q: '', status: '', pn: '' };
      const persist = function () { API.LS.set(ckey, cart); syncServer(); };
      const syncServer = U.debounce(function () { if (!canBuild || !API.online) return; API.call(cart.length ? 'sn.draft.save' : 'sn.draft.delete', { items: cart }).catch(function () { }); }, 1500);
      const nextSeq = function () { if (!info) return 1; let mx = info.berikut - 1; cart.forEach(function (c) { mx = Math.max(mx, seqOf(c.sn, info.awalan)); }); return mx + 1; };
      const preview = function () { return info ? info.awalan + pad(nextSeq(), info.pad) : '—'; };
      const shell = function () {
        el.innerHTML = '<div class="pagehead"><div><h1>SN & QR</h1><p>' + (canBuild ? 'Bangun batch bernomor seri dan ekspor label QR siap audit.' : 'Daftar nomor seri & label QR (baca-saja).') + '</p></div>' + (canBuild ? '<span class="badge teal" id="cartchip" style="font-size:13px">' + ic('cart') + 'Keranjang <b id="cc">0</b></span>' : '') + '</div>' +
          (canBuild ? '<div class="grid g2"><div class="card"><div class="row between"><h2>Pembangun Batch</h2><span class="badge teal">' + ic('qr', 'sm') + 'Format ISO-9001</span></div><div class="form mt">' + U.field('Nomor Produk (PN) *', C.pnSel('bpn', pn)) + U.field('Nomor Batch *', '<input class="input" id="bb" maxlength="40" placeholder="B-2026-904" value="' + esc(batch) + '">') + '<div class="field"><label>Pratinjau format SN</label><div class="row between card" style="padding:12px 14px;background:var(--bg);box-shadow:none"><b class="mono" id="prev" style="font-size:16px">—</b><span class="badge ok" id="pv">' + ic('ok') + 'Valid</span></div></div><div class="row wrap" style="gap:16px;align-items:flex-end"><div class="field"><label>Jumlah</label><div class="stepper"><button type="button" id="qm" aria-label="Kurangi">' + ic('minus') + '</button><input id="qn" type="number" min="1" max="200" value="1"><button type="button" id="qp" aria-label="Tambah">' + ic('plus') + '</button></div></div><div class="field"><label>Jenis QR</label>' + U.seg('qt', ['Internal', 'External'], qr) + '</div></div><button class="btn teal lg block" id="add">' + ic('cart') + 'Tambah ke keranjang</button></div></div>' +
          '<div class="card flush"><div class="row between" style="padding:18px 20px 8px"><h2>Keranjang Batch <span class="badge info" id="cn">0 item</span></h2><button class="btn ghost sm" id="clr">Kosongkan</button></div><div id="cartlist" style="max-height:340px;overflow:auto;border-top:1px solid var(--line)"></div><div class="row wrap" style="padding:14px 20px;gap:10px;justify-content:flex-end;border-top:1px solid var(--line)"><button class="btn" id="draft">Simpan Draf</button><button class="btn pri" id="savebatch">' + ic('save') + 'Simpan Batch</button></div></div></div>' +
          '<div class="card mt"><div class="row between wrap"><div class="row gap-s"><h2>Label QR</h2><span class="badge gray">50×25 mm</span><span class="badge warn" id="lblmode">Pratinjau</span></div><div class="row wrap gap-s"><button class="btn sm" id="dpdf" disabled>' + ic('file', 'sm') + 'Unduh PDF label</button><button class="btn sm" id="dpng" disabled>' + ic('download', 'sm') + 'Unduh PNG</button></div></div><div class="small muted mt-s" id="lblnote">QR final (bertanda tangan HMAC) dibuat saat batch disimpan. Pratinjau di bawah hanya contoh tata letak.</div><div class="labels mt" id="labels"></div></div>' : '') +
          '<div class="card flush mt"><div class="toolbar"><h2>Daftar SN</h2><span class="grow"></span><div class="search"><input class="input" id="q" style="padding-left:38px" placeholder="Cari SN, PN, batch…">' + ic('search', 'sm').replace('class="i sm"', 'class="i sm" style="position:absolute;left:12px;top:12px;color:var(--tx3)"') + '</div><select class="select" id="fs" style="width:auto"><option value="">Semua status</option>' + ['Aktif', 'Diedit', 'Obsolete', 'Rusak'].map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select><button class="btn sm" id="bpdf" disabled>' + ic('file', 'sm') + 'Label terpilih</button></div><div class="tablewrap" id="tb">' + U.skeleton(4) + '</div><div id="pg"></div></div>';
        if (canBuild) bindBuilder();
        $('#q', el).addEventListener('input', U.debounce(function (e) { st.q = e.target.value.trim(); st.page = 1; load(true); }, 300)); $('#fs', el).onchange = function (e) { st.status = e.target.value; st.page = 1; load(true); };
        $('#bpdf', el).onclick = function () { dl(rows.filter(function (r) { return sel[r.SN]; }), 'pdf'); };
        drawCart();
      };
      const bindBuilder = function () {
        const setPn = async function () { pn = U.val(el, 'bpn'); info = null; $('#prev', el).textContent = '…'; if (!pn) return $('#prev', el).textContent = '—'; try { info = await API.call('sn.next', { pn: pn }); } catch (e) { U.toast(e.message, 'bad'); } $('#prev', el).textContent = preview(); };
        $('#bpn', el).onchange = setPn; $('#bb', el).addEventListener('input', function (e) { batch = e.target.value.trim(); });
        const q = $('#qn', el); $('#qm', el).onclick = function () { q.value = Math.max(1, Number(q.value) - 1); qty = Number(q.value); }; $('#qp', el).onclick = function () { q.value = Math.min(200, Number(q.value) + 1); qty = Number(q.value); }; q.oninput = function () { qty = Math.min(200, Math.max(1, Number(q.value) || 1)); };
        U.bindSeg(el, 'qt', function (v) { qr = v; });
        $('#add', el).onclick = function () {
          if (!pn || !info) return U.toast('Pilih produk (PN) terlebih dahulu.', 'warn'); if (!batch) return U.toast('Isi nomor batch.', 'warn'); if (cart.length + qty > 500) return U.toast('Maksimal 500 SN per batch.', 'warn');
          let n = nextSeq(); for (let i = 0; i < qty; i++) cart.push({ sn: info.awalan + pad(n + i, info.pad), pn: pn, batch: batch, qr: qr, auto: true });
          persist(); drawCart(); $('#prev', el).textContent = preview(); U.toast(qty + ' SN ditambahkan ke keranjang.');
        };
        $('#clr', el).onclick = async function () { if (cart.length && await U.confirm('Kosongkan keranjang?', 'Kosongkan', 'bad')) { cart = []; persist(); drawCart(); if (info) $('#prev', el).textContent = preview(); } };
        $('#draft', el).onclick = async function () { try { await API.call('sn.draft.save', { items: cart }); API.LS.set(ckey, cart); U.toast('Draf tersimpan di server — dapat dilanjutkan dari perangkat lain.'); } catch (e) { U.toast(e.message, 'bad'); } };
        $('#savebatch', el).onclick = saveBatch;
        $('#cartlist', el).addEventListener('click', async function (e) {
          const d = e.target.closest('[data-del]'), ed = e.target.closest('[data-ed]');
          if (d) { cart.splice(Number(d.dataset.del), 1); persist(); drawCart(); }
          if (ed) { const i = Number(ed.dataset.ed), v = await U.prompt('Ubah nomor SN', 'Nomor SN', { ok: 'Simpan' }); if (!v) return; if (!/^[A-Za-z0-9._-]{3,40}$/.test(v)) return U.toast('SN hanya huruf/angka/titik/strip/garis bawah (3–40 karakter).', 'warn'); if (cart.some(function (c, k) { return k !== i && c.sn === v; })) return U.toast('SN sudah ada di keranjang.', 'warn'); cart[i].sn = v; cart[i].auto = false; persist(); drawCart(); }
        });
        setPn();
      };
      const drawCart = async function () {
        if (!canBuild) return; $('#cc', el).textContent = cart.length; $('#cn', el).textContent = cart.length + ' item';
        $('#cartlist', el).innerHTML = cart.length ? cart.map(function (c, i) { return '<div class="cartrow">' + ic('qr', c.qr === 'External' ? '' : '') + '<div class="grow" style="min-width:0"><b class="mono">' + esc(c.sn) + '</b><div class="tiny muted trunc">' + esc(c.pn + ' • ' + c.batch) + '</div></div><span class="badge ' + (c.qr === 'External' ? 'warn' : 'teal') + '">' + esc(c.qr) + '</span><button class="iconbtn" data-ed="' + i + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button><button class="iconbtn" data-del="' + i + '" aria-label="Hapus">' + ic('trash', 'sm') + '</button></div>'; }).join('') : U.empty('cart', 'Keranjang kosong', 'Tambahkan SN dari pembangun batch.');
        const box = $('#labels', el), src = saved.length ? saved.map(toLbl) : cart.slice(0, 12).map(function (c) { return { sn: c.sn, pn: c.pn, batch: c.batch, qr: c.qr, payload: 'QHSE|' + c.sn + '|' + c.pn + '|' + c.batch + '|PRATINJAU' }; });
        $('#lblmode', el).textContent = saved.length ? 'Final' : 'Pratinjau'; $('#lblmode', el).className = 'badge ' + (saved.length ? 'ok' : 'warn'); $('#dpdf', el).disabled = $('#dpng', el).disabled = !saved.length;
        $('#lblnote', el).textContent = saved.length ? 'Batch tersimpan: ' + saved.length + ' label final siap dicetak.' : 'QR final (bertanda tangan HMAC) dibuat saat batch disimpan. Pratinjau di bawah hanya contoh tata letak.';
        const frag = []; for (const it of src.slice(0, 24)) frag.push(await labelEl(it, !!saved.length)); box.innerHTML = ''; frag.forEach(function (n) { box.appendChild(n); }); if (!src.length) box.innerHTML = U.empty('qr', 'Belum ada label');
        $('#dpdf', el).onclick = function () { dl(saved, 'pdf'); }; $('#dpng', el).onclick = function () { dl(saved, 'png'); };
      };
      const renumber = async function () {
        const pns = {}; cart.forEach(function (c) { pns[c.pn] = 1; });
        for (const p of Object.keys(pns)) { const inf = await API.call('sn.next', { pn: p }); let n = inf.berikut; cart.forEach(function (c) { if (c.pn === p && c.auto) { c.sn = inf.awalan + pad(n++, inf.pad); } }); }
        persist(); drawCart(); U.toast('Nomor otomatis dihitung ulang. Silakan simpan lagi.');
      };
      const saveBatch = async function () {
        if (!cart.length) return U.toast('Keranjang kosong.', 'warn'); const b = $('#savebatch', el); b.disabled = true;
        try {
          const r = await API.call('sn.saveBatch', { items: cart.map(function (c) { return { sn: c.sn, pn: c.pn, batch: c.batch, qr: c.qr }; }) });
          saved = r.rows; const ext = r.rows.filter(function (x) { return x.Sumber_QR === 'External'; }).map(function (x) { return x.SN; }); cart = []; API.LS.set(ckey, cart); U.toast(r.saved + ' SN tersimpan. Label QR final siap diunduh.'); drawCart(); load(true); if (info) setPn2();
          if (ext.length) { let ok = 0, err = ''; for (let i = 0; i < ext.length; i += 15) { try { const g = await API.call('sn.extGenerate', { sns: ext.slice(i, i + 15) }); ok += g.berhasil; } catch (e) { err = e.message; break; } } if (err) U.toast('QR External belum dibuat: ' + err, 'warn', 7000); else U.toast(ok + ' QR External dibuat & diarsipkan di Drive.'); }
        } catch (e) {
          if (e.res && e.res.dupes) { U.modal({ title: 'SN ganda terdeteksi', size: 'sm', body: '<p>' + esc(e.message) + '</p><div class="mono small mt-s" style="max-height:140px;overflow:auto">' + e.res.dupes.map(esc).join('<br>') + '</div>', buttons: [{ label: 'Tutup' }, { label: 'Nomori ulang otomatis', cls: 'teal', onClick: function () { return renumber(); } }] }); }
          else U.toast(e.message, 'bad');
        } finally { b.disabled = false; }
      };
      const setPn2 = async function () { try { info = await API.call('sn.next', { pn: pn }); $('#prev', el).textContent = preview(); } catch (e) { } };
      const draw = function (res) {
        rows = res.rows; const tb = $('#tb', el); if (!tb) return;
        tb.innerHTML = rows.length ? '<table class="t cards"><thead><tr><th style="width:36px"></th><th>SN</th><th>PN</th><th>Batch</th><th>Tanggal</th><th>QR</th><th>Status</th></tr></thead><tbody>' + rows.map(function (r, i) { return '<tr class="click" data-sn="' + esc(r.SN) + '"><td><input type="checkbox" data-sel="' + i + '"' + (sel[r.SN] ? ' checked' : '') + ' aria-label="Pilih"></td><td data-l="SN"><b class="mono">' + esc(r.SN) + '</b></td><td data-l="PN">' + esc(r.PN) + '</td><td data-l="Batch">' + esc(r.Batch || '-') + '</td><td data-l="Tanggal">' + esc(U.fmtDate(r.Tanggal_Dibuat)) + '</td><td data-l="QR"><span class="badge ' + (r.Sumber_QR === 'External' ? 'warn' : 'teal') + '">' + esc(r.Sumber_QR) + '</span></td><td data-l="Status">' + U.badge(r.Status) + '</td></tr>'; }).join('') + '</tbody></table>' : U.empty('qr', 'Belum ada SN', canBuild ? 'Buat batch pertama di atas.' : '');
        $('#pg', el).innerHTML = U.pager(res.page, res.pages, res.total, res.limit);
      };
      const load = function (force) { const f = {}; if (st.status) f.Status = st.status; return API.swr('ent.list', { ent: 'sn', page: st.page, q: st.q, f: f, limit: 12 }, draw, { force: force, ttl: 20000, onError: function (e) { const tb = $('#tb', el); if (tb) tb.innerHTML = U.empty('cloud', 'Gagal memuat', e.message); } }); };
      el.addEventListener('click', function (e) {
        const cb = e.target.closest('[data-sel]'); if (cb) { e.stopPropagation(); const r = rows[cb.dataset.sel]; sel[r.SN] = cb.checked; $('#bpdf', el).disabled = !Object.keys(sel).some(function (k) { return sel[k]; }); return; }
        const pg = e.target.closest('#pg [data-pg]'); if (pg) { st.page = Number(pg.dataset.pg); return load(); }
        const tr = e.target.closest('tr[data-sn]'); if (tr) openSN(tr.dataset.sn, function () { load(true); });
      });
      shell(); load();
      if (canBuild && API.online) API.call('sn.draft.get', {}).then(function (r) { if (!cart.length && r.items.length) { cart = r.items.map(function (c) { return Object.assign({ auto: true }, c); }); API.LS.set(ckey, cart); drawCart(); U.toast('Draf keranjang dari server dimuat (' + r.items.length + ' SN).', 'warn'); } }).catch(function () { });
      return { onShow: function () { load(false); }, refresh: function () { return load(true); } };
    }
  };
})();
