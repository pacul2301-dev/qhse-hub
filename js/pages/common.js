/* common.js — pembantu bersama: pemilih foto, detail data, evaluasi toleransi, CRUD tabel generik. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc;
  const C = {};
  const label = function (k) { return k.replace(/_/g, ' '); };

  /** Status parameter di sisi klien (cermin logika server; server tetap menghitung ulang). */
  C.evalParam = function (p, v, tol) {
    if (v === '' || v === undefined || v === null) return '';
    if (p.tipe === 'Visual') return v;
    const n = U.num(v), mn = U.num(p.min), mx = U.num(p.max); if (isNaN(n)) return 'Fail';
    let dev = 0;
    if (!isNaN(mn) && n < mn) dev = (mn - n) / (Math.abs(mn) || 1) * 100; else if (!isNaN(mx) && n > mx) dev = (n - mx) / (Math.abs(mx) || 1) * 100; else return 'Pass';
    return dev <= tol + 1e-9 ? 'Hold' : 'Fail';
  };
  C.tolText = function (p) { if (p.tipe === 'Visual') return 'Tidak ada cacat / utuh'; const a = p.min !== '' ? p.min : null, b = p.max !== '' ? p.max : null; return (a !== null && b !== null ? a + ' – ' + b : a !== null ? '≥ ' + a : '≤ ' + b) + (p.satuan ? ' ' + p.satuan : ''); };

  /** Pemilih foto: kompres di perangkat, unggah saat kirim. */
  C.photoPicker = function (root, max) {
    const st = { files: [] }, box = $('[data-photos]', root), inp = $('[data-photo-in]', root);
    const draw = function () {
      box.innerHTML = st.files.map(function (f, i) { return '<div class="thumb" style="background-image:url(' + f.url + ')"><button type="button" data-rm="' + i + '" aria-label="Hapus foto">' + ic('x', 'sm') + '</button></div>'; }).join('');
    };
    $('[data-photo-add]', root).onclick = function () { inp.click(); };
    inp.onchange = async function () {
      for (const f of Array.prototype.slice.call(inp.files)) {
        if (st.files.length >= max) { U.toast('Maksimal ' + max + ' foto.', 'warn'); break; }
        try { const b = await U.compressImage(f, 1280, 0.72); st.files.push({ blob: b, url: URL.createObjectURL(b), name: f.name }); } catch (e) { U.toast(e.message, 'bad'); }
      }
      inp.value = ''; draw();
    };
    box.onclick = function (e) { const b = e.target.closest('[data-rm]'); if (b) { URL.revokeObjectURL(st.files[b.dataset.rm].url); st.files.splice(b.dataset.rm, 1); draw(); } };
    st.upload = async function (kind, ref) {
      const ids = [];
      for (const f of st.files) { const r = await API.call('file.upload', { kind: kind || 'foto', ref: ref || '', name: f.name || 'foto.jpg', mime: 'image/jpeg', b64: await U.readFileB64(f.blob) }); ids.push(r.id); }
      return ids;
    };
    st.clear = function () { st.files.forEach(function (f) { URL.revokeObjectURL(f.url); }); st.files = []; draw(); };
    return st;
  };
  C.photoHtml = '<div class="thumbs" data-photos></div><input type="file" accept="image/*" capture="environment" multiple hidden data-photo-in>';
  C.photoDrop = function (txt) { return '<div class="dz" data-photo-add role="button" tabindex="0"><div class="ic">' + ic('upload', 'lg') + '</div><b style="color:var(--tx)">' + esc(txt || 'Ambil / pilih foto bukti') + '</b><div class="small">JPG/PNG • otomatis dikompres untuk sinkron lapangan</div></div>' + C.photoHtml; };

  /** Tampilkan foto tersimpan (lazy lewat file.get). */
  C.loadPhotos = function (box, ids) {
    (ids || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (id) {
      const d = document.createElement('div'); d.className = 'thumb'; d.style.cursor = 'pointer'; box.appendChild(d);
      API.file(id).then(function (u) { d.style.backgroundImage = 'url(' + u + ')'; d.onclick = function () { U.modal({ title: 'Foto bukti', size: 'lg', footer: false, body: '<img src="' + u + '" style="max-width:100%;border-radius:10px;display:block;margin:auto">' }); }; }).catch(function () { d.innerHTML = '<div class="empty" style="padding:8px">' + ic('x') + '</div>'; });
    });
  };

  C.areaSel = function (id, sel, ph) { return '<select class="select" id="' + id + '">' + U.opts(window.App.S.areas.map(function (a) { return a.nama; }), sel, ph === undefined ? 'Pilih area…' : ph) + '</select>'; };
  C.userSel = function (id, sel, ph) { return '<select class="select" id="' + id + '">' + U.opts(window.App.S.users.map(function (u) { return { v: u.email, l: u.nama + ' — ' + (window.App.S.roles[u.peran] || u.peran) }; }), sel, ph === undefined ? 'Pilih penanggung jawab…' : ph) + '</select>'; };
  C.pnSel = function (id, sel, ph) { return '<select class="select" id="' + id + '">' + U.opts(window.App.S.produk.map(function (p) { return { v: p.pn, l: p.pn + ' — ' + p.nama }; }), sel, ph === undefined ? 'Pilih produk…' : ph) + '</select>'; };

  /** Detail generik satu data. */
  C.openRecord = async function (ent, id, extra) {
    const m = U.modal({ title: id, size: 'lg', body: U.skeleton(5), footer: false });
    try {
      const r = await API.call('ent.get', { ent: ent, id: id }), row = r.row;
      if (ent === 'inspeksi' && window.Pages.inspect && window.Pages.inspect.detailHtml) { m.el.querySelector('.bd').innerHTML = window.Pages.inspect.detailHtml(row); window.Pages.inspect.bindDetail(m, row); return; }
      const skip = ['Hasil_JSON', 'Checklist_JSON', 'Rantai_TTD', 'Riwayat', 'Payload_QR', 'ID_Foto'];
      m.el.querySelector('.bd').innerHTML = '<dl class="dl" style="grid-template-columns:170px 1fr">' + Object.keys(row).filter(function (k) { return skip.indexOf(k) < 0 && row[k] !== ''; }).map(function (k) { return '<dt>' + esc(label(k)) + '</dt><dd>' + (k === 'Status' || /^Status_/.test(k) ? U.badge(row[k]) : /^(Tanggal|Dibuat|Diperbarui|Mulai|Berakhir|Tenggat)/.test(k) ? esc(U.fmtDT(row[k])) : esc(row[k])) + '</dd>'; }).join('') + '</dl>' + (row.ID_Foto ? '<h3 class="mt">Foto bukti</h3><div class="thumbs mt-s" id="rp"></div>' : '');
      if (row.ID_Foto) C.loadPhotos($('#rp', m.el), row.ID_Foto);
      if (extra) extra(m, row);
    } catch (e) { m.el.querySelector('.bd').innerHTML = U.empty('bad', 'Tidak dapat membuka data', e.message); }
  };

  /**
   * CRUD tabel generik (Master, Lingkungan, Kalibrasi, Pengguna…).
   * cfg: {ent, cols:[{k,l,fn}], fields:[{k,l,t,o,req,full,hint,ro}], canCreate, canEdit, canDelete, q, f, defaults, limit, afterSave, newLabel}
   */
  C.crud = function (el, cfg) {
    const st = { page: 1, q: '', f: cfg.f || {} }, lim = cfg.limit || 15;
    el.innerHTML = '<div class="card flush"><div class="toolbar"><div class="search"><span></span><input class="input" style="padding-left:38px" placeholder="Cari…" data-q>' + '</div><span class="grow"></span>' + (cfg.canCreate ? '<button class="btn teal sm" data-new>' + ic('plus') + esc(cfg.newLabel || 'Tambah') + '</button>' : '') + '</div><div class="tablewrap" data-tb>' + U.skeleton(4) + '</div><div data-pg></div></div>';
    $('.search span', el).outerHTML = ic('search', 'sm').replace('class="i sm"', 'class="i sm" style="position:absolute;left:12px;top:12px;color:var(--tx3)"');
    let last = null;
    const draw = function (res) {
      last = res; const tb = $('[data-tb]', el);
      if (!res.rows.length) { tb.innerHTML = U.empty('data', 'Belum ada data', cfg.canCreate ? 'Klik tombol Tambah untuk membuat data pertama.' : ''); $('[data-pg]', el).innerHTML = ''; return; }
      tb.innerHTML = '<table class="t cards"><thead><tr>' + cfg.cols.map(function (c) { return '<th>' + esc(c.l) + '</th>'; }).join('') + '</tr></thead><tbody>' + res.rows.map(function (r, i) {
        return '<tr class="click" data-i="' + i + '">' + cfg.cols.map(function (c) { const v = c.fn ? c.fn(r) : esc(r[c.k]); return '<td data-l="' + esc(c.l) + '">' + v + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
      $('[data-pg]', el).innerHTML = U.pager(res.page, res.pages, res.total, res.limit);
    };
    const load = function (force) { return API.swr('ent.list', { ent: cfg.ent, page: st.page, q: st.q, f: st.f, limit: lim }, draw, { force: force, ttl: 15000, onError: function (e) { $('[data-tb]', el).innerHTML = U.empty('cloud', 'Gagal memuat', e.message); } }); };
    $('[data-q]', el).addEventListener('input', U.debounce(function (e) { st.q = e.target.value.trim(); st.page = 1; load(true); }, 300));
    el.addEventListener('click', function (e) {
      const pg = e.target.closest('[data-pg] [data-pg]'); if (pg) { st.page = Number(pg.dataset.pg); load(); return; }
      if (e.target.closest('[data-new]')) return form(null);
      const tr = e.target.closest('tr[data-i]'); if (tr) form(last.rows[tr.dataset.i]);
    });
    function fieldHtml(f, v) {
      const id = 'f_' + f.k, val = v === undefined || v === null ? '' : v;
      let inp;
      if (f.t === 'select') inp = '<select class="select" id="' + id + '">' + U.opts(typeof f.o === 'function' ? f.o() : f.o, val, f.req ? 'Pilih…' : '—') + '</select>';
      else if (f.t === 'area') inp = C.areaSel(id, val); else if (f.t === 'user') inp = C.userSel(id, val); else if (f.t === 'pn') inp = C.pnSel(id, val);
      else if (f.t === 'file') inp = '<input class="input" type="file" id="' + id + '" accept="application/pdf,image/png,image/jpeg" style="padding-top:9px">' + (val ? '<span class="hint">Berkas tersimpan (' + esc(val) + '). Pilih berkas baru untuk mengganti.</span>' : '');
      else if (f.t === 'textarea') inp = '<textarea class="textarea" id="' + id + '">' + esc(val) + '</textarea>';
      else inp = '<input class="input" id="' + id + '" type="' + (f.t === 'number' ? 'number" step="any' : f.t === 'date' ? 'date' : f.t === 'email' ? 'email' : 'text') + '" value="' + esc(val) + '"' + (f.ro ? ' readonly' : '') + '>';
      return U.field(f.l + (f.req ? ' *' : ''), inp, f.hint, f.full ? 'full' : '');
    }
    function form(row) {
      const baru = !row; if (baru && !cfg.canCreate) return; if (!baru && !cfg.canEdit) { return window.Common.openRecord(cfg.ent, row[cfg.key]); }
      const base = Object.assign({}, cfg.defaults || {}, row || {});
      const m = U.modal({
        title: baru ? (cfg.newLabel || 'Tambah data') : 'Ubah ' + (base[cfg.key] || ''), body: '<div class="form two">' + cfg.fields.map(function (f) { return fieldHtml(Object.assign({}, f, { ro: f.ro || (!baru && f.k === cfg.key) }), base[f.k]); }).join('') + '</div>',
        buttons: [].concat(!baru && cfg.canDelete ? [{ label: 'Nonaktifkan', cls: 'bad', onClick: async function () { if (!(await U.confirm('Nonaktifkan data ini? Data tetap tersimpan untuk jejak audit.', 'Nonaktifkan', 'bad'))) return false; await API.call('ent.delete', { ent: cfg.ent, id: row[cfg.key] }); U.toast('Data dinonaktifkan.'); load(true); } }] : [], [{ label: 'Batal' }, { label: 'Simpan', cls: 'teal', icon: 'save', onClick: async function (api) {
          const out = {}; for (const f of cfg.fields) { if (f.t === 'file') { const fi = U.$('#f_' + f.k, api.el).files[0]; if (fi) { const isImg = /^image\//.test(fi.type), blob = isImg ? await U.compressImage(fi, 1600, 0.8) : fi; out[f.k] = (await API.call('file.upload', { kind: f.kind || 'sertifikat', name: fi.name, mime: isImg ? 'image/jpeg' : fi.type, b64: await U.readFileB64(blob) })).id; } } else out[f.k] = U.val(api.el, 'f_' + f.k); } if (!baru) out[cfg.key] = row[cfg.key];
          const r = await API.call('ent.save', { ent: cfg.ent, row: out }); U.toast(baru ? 'Data ditambahkan.' : 'Perubahan disimpan.'); if (cfg.afterSave) cfg.afterSave(r.row); load(true);
        } }])
      });
    }
    load(); return { reload: function () { return load(true); } };
  };
  window.Common = C;
})();
