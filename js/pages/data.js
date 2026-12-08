/* data.js — Pusat Data: tabel per entitas, ekspor XLSX/CSV/PDF (bertahap, dicatat audit), impor dengan validasi dry-run → commit. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc, S = function () { return window.App.S; };
  const NP = ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR', 'AREA_OWNER', 'AUDITOR'];
  const ENTS = [
    { k: 'inspeksi', t: 'Inspeksi', date: true, cols: ['ID_Inspeksi', 'Tanggal', 'Jenis', 'PN', 'Nomor_Batch', 'Area', 'Nama_Inspektor', 'Status'], imp: ['ADMIN', 'MANAJER', 'INSPEKTOR'], tpl: ['Tanggal', 'Shift', 'Jenis', 'Nomor_Batch', 'PN', 'Area', 'Inspektor', 'Status', 'Catatan'] },
    { k: 'hse', t: 'HSE', date: true, cols: ['ID_HSE', 'Tanggal', 'Jenis', 'Area', 'Tingkat_Risiko', 'Nama_Pelapor', 'Status'], imp: ['ADMIN', 'MANAJER', 'INSPEKTOR'], tpl: ['Tanggal', 'Jenis', 'Area', 'Lokasi', 'Deskripsi', 'Tingkat_Risiko', 'Status'] },
    { k: 'ncr', t: 'NCR', date: true, cols: ['ID_NCR', 'Tanggal', 'Judul', 'Area', 'Penanggung_Jawab', 'Tenggat', 'Status'], imp: [] },
    { k: 'capa', t: 'CAPA', date: false, cols: ['ID_CAPA', 'ID_Rujukan', 'Jenis', 'Uraian', 'Penanggung_Jawab', 'Tenggat', 'Status'], imp: [] },
    { k: 'sn', t: 'SN', date: true, cols: ['SN', 'PN', 'Batch', 'Tanggal_Dibuat', 'Sumber_QR', 'Status'], imp: ['ADMIN', 'MANAJER', 'STAF_QA'], tpl: ['SN', 'PN', 'Batch', 'Tanggal_Dibuat', 'Status', 'Sumber_QR'] },
    { k: 'izin', t: 'Izin Kerja', date: true, cols: ['ID_Izin', 'Jenis_Pekerjaan', 'Lokasi', 'Nama_Pemohon', 'Mulai', 'Berakhir', 'Status_Persetujuan'], imp: [] },
    { k: 'lingkungan', t: 'Lingkungan', date: true, cols: ['ID_Log', 'Tanggal', 'Jenis_Parameter', 'Nilai', 'Baku_Mutu', 'Area', 'Status'], imp: ['ADMIN', 'MANAJER', 'INSPEKTOR'], tpl: ['Tanggal', 'Jenis_Parameter', 'Nilai', 'Satuan', 'Baku_Mutu', 'Area'] },
    { k: 'kalibrasi', t: 'Kalibrasi', date: false, cols: ['ID_Alat', 'Nama_Alat', 'Nomor_Seri', 'Tanggal_Kalibrasi', 'Jatuh_Tempo', 'Status'], imp: ['ADMIN', 'MANAJER', 'STAF_QA'], tpl: ['Nama_Alat', 'Nomor_Seri', 'Tanggal_Kalibrasi', 'Jatuh_Tempo'] },
    { k: 'produk', t: 'Produk', date: false, cols: ['PN', 'Nama_Produk', 'Kategori', 'Prefix_SN', 'Pola_Tanggal', 'Aktif'], imp: ['ADMIN', 'MANAJER', 'STAF_QA'], tpl: ['PN', 'Nama_Produk', 'Kategori', 'Prefix_SN', 'Pola_Tanggal', 'Panjang_Nomor_Urut'] },
    { k: 'parameter', t: 'Parameter', date: false, cols: ['ID_Parameter', 'Jenis_Inspeksi', 'PN', 'Parameter', 'Batas_Min', 'Batas_Max', 'Satuan', 'Aktif'], imp: ['ADMIN', 'MANAJER', 'STAF_QA'], tpl: ['Jenis_Inspeksi', 'PN', 'Parameter', 'Metode', 'Batas_Min', 'Batas_Max', 'Satuan', 'Tipe'] },
    { k: 'pengguna', t: 'Pengguna', date: false, cols: ['Email', 'Nama', 'Peran', 'Area', 'Status'], imp: ['ADMIN', 'MANAJER'], tpl: ['Email', 'Nama', 'Peran', 'Area', 'No_WA', 'Sub_Peran'], roles: ['ADMIN', 'MANAJER', 'STAF_QA', 'AUDITOR'] }
  ];
  const lbl = function (k) { return k.replace(/_/g, ' '); };
  const cell = function (c, v) { return /^Status/.test(c) ? U.badge(v) : /^(Tanggal|Tenggat|Jatuh_Tempo)/.test(c) ? esc(U.fmtDate(v)) : /^(Mulai|Berakhir)$/.test(c) ? esc(U.fmtDT(v)) : /^ID_|^SN$|^PN$/.test(c) ? '<span class="idc">' + esc(v) + '</span>' : esc(v); };

  window.Pages.data = {
    prefetch: function () { API.swr('ent.list', { ent: 'inspeksi', page: 1, q: '', f: {}, limit: 12 }, function () { }, { ttl: 30000 }).catch(function () { }); },
    mount: function (el) {
      const role = S().user.role, avail = ENTS.filter(function (e) { return (e.roles || NP).indexOf(role) > -1; }); let cur = avail[0], st = { page: 1, q: '', from: '', to: '' }, rows = [], imp = null;
      el.innerHTML = '<div class="pagehead"><div><h1>Pusat Data</h1><p>Ekspor data siap audit atau impor spreadsheet massal dengan validasi sebelum disimpan.</p></div><span class="badge ok">' + ic('ok') + 'Tersinkron</span></div><div class="chips mb" id="ents"></div><div class="card flush"><div class="toolbar"><div class="search"><input class="input" id="q" style="padding-left:38px" placeholder="Cari ID, area, atau nama…">' + ic('search', 'sm').replace('class="i sm"', 'class="i sm" style="position:absolute;left:12px;top:12px;color:var(--tx3)"') + '</div><span id="dts" class="row gap-s"><input class="input" type="date" id="df" title="Dari tanggal" style="width:auto"><span class="muted">s/d</span><input class="input" type="date" id="dt" title="Sampai tanggal" style="width:auto"></span><span class="grow"></span><div style="position:relative"><button class="btn teal" id="exp">' + ic('download') + 'Ekspor ' + ic('down', 'sm') + '</button><div class="menu hide" id="expm"><button data-f="xlsx">' + ic('file') + 'Excel (.xlsx)</button><button data-f="csv">' + ic('file') + 'CSV</button><button data-f="pdf">' + ic('file') + 'PDF (ringkas)</button></div></div><button class="btn hide" id="impb">' + ic('upload') + 'Impor</button></div><div class="tablewrap" id="tb">' + U.skeleton(5) + '</div><div id="pg"></div></div><div id="impwrap"></div>';
      const chips = function () { $('#ents', el).innerHTML = avail.map(function (e) { return '<button class="chip ' + (e === cur ? 'on' : '') + '" data-e="' + e.k + '">' + e.t + '</button>'; }).join(''); $('#dts', el).classList.toggle('hide', !cur.date); $('#impb', el).classList.toggle('hide', cur.imp.indexOf(role) < 0); };
      const filt = function () { return { ent: cur.k, q: st.q, from: st.from, to: st.to }; };
      const draw = function (res) {
        rows = res.rows; const tb = $('#tb', el); if (!tb) return;
        tb.innerHTML = rows.length ? '<table class="t cards"><thead><tr>' + cur.cols.map(function (c) { return '<th>' + lbl(c) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + rows.map(function (r, i) { return '<tr class="click" data-i="' + i + '">' + cur.cols.map(function (c) { return '<td data-l="' + lbl(c) + '">' + cell(c, r[c]) + '</td>'; }).join('') + '<td class="right">' + ic('eye', 'sm') + '</td></tr>'; }).join('') + '</tbody></table>' : U.empty('data', 'Tidak ada data', 'Ubah kata kunci atau rentang tanggal.');
        $('#pg', el).innerHTML = U.pager(res.page, res.pages, res.total, res.limit);
      };
      const load = function (force) { return API.swr('ent.list', Object.assign(filt(), { page: st.page, limit: 12 }), draw, { force: force, ttl: 20000, onError: function (e) { $('#tb', el).innerHTML = U.empty('cloud', 'Gagal memuat', e.message); } }); };
      const exportAs = async function (fmt) {
        const m = U.modal({ title: 'Menyiapkan ekspor…', size: 'sm', persist: true, footer: false, body: '<div class="center"><div class="skel" style="height:10px"></div><p class="small muted mt-s" id="ep">Mengambil data…</p></div>' });
        try {
          let cursor = 0, all = [], headers = []; do { const r = await API.call('data.export', Object.assign(filt(), { cursor: cursor, size: 2000 })); headers = r.headers; all = all.concat(r.rows); $('#ep', m.el).textContent = all.length + ' dari ' + r.total + ' baris…'; cursor = r.next; } while (cursor !== null);
          const name = 'qhse-' + cur.k + '-' + U.today();
          if (fmt === 'xlsx') U.downloadBlob(window.XLSXMini.write(headers, all.map(function (r) { return headers.map(function (h) { return r[h]; }); }), cur.t), name + '.xlsx');
          else if (fmt === 'csv') U.downloadBlob(new Blob([window.XLSXMini.toCsv(headers, all)], { type: 'text/csv;charset=utf-8' }), name + '.csv');
          else { $('#ep', m.el).textContent = 'Menyusun PDF…'; U.downloadBlob(await window.Docs.tablePDF('Laporan ' + cur.t, cur.cols.map(lbl), all.slice(0, 1500).map(function (r) { return cur.cols.map(function (c) { return /^(Tanggal|Tenggat)/.test(c) ? U.fmtDate(r[c]) : r[c]; }); }), { perusahaan: S().config.NAMA_PERUSAHAAN, alamat: S().config.ALAMAT_PERUSAHAAN }, all.length + ' baris' + (all.length > 1500 ? ' (1500 pertama)' : '') + (st.from ? ' • ' + st.from + ' s/d ' + (st.to || 'kini') : '')), name + '.pdf'); }
          API.call('data.exportLog', { ent: cur.k, format: fmt, jumlah: all.length, filter: JSON.stringify({ q: st.q, from: st.from, to: st.to }) }).catch(function () { });
          m.close(); U.toast(all.length + ' baris diekspor (' + fmt.toUpperCase() + ').');
        } catch (e) { m.close(); U.toast(e.message, 'bad'); }
      };
      /* ----- Impor ----- */
      const impUI = function () {
        const w = $('#impwrap', el); if (!imp) { w.innerHTML = ''; return; }
        const s = imp.sum, tot = s.valid + s.gagal + s.duplikat;
        w.innerHTML = '<div class="card mt"><div class="row between wrap"><div><h2>Pratinjau Impor — ' + esc(cur.t) + '</h2><div class="sub">Validasi baris sebelum disimpan. Impor tidak pernah menghapus data.</div></div><div class="row wrap gap-s"><span class="badge ok">' + ic('ok') + 'Valid ' + s.valid + '</span><span class="badge bad">' + ic('bad') + 'Gagal ' + s.gagal + '</span><span class="badge warn">' + ic('warn') + 'Duplikat ' + s.duplikat + '</span></div></div><div class="card row between wrap mt" style="box-shadow:none;background:var(--bg)"><div class="row"><span class="avatar" style="border-radius:10px">' + ic('file') + '</span><div><b>' + esc(imp.name) + '</b><div class="small muted">' + tot + ' baris • .xlsx / .csv maks 10 MB</div></div></div><button class="btn sm" id="repl">Ganti berkas</button></div><div class="tablewrap mt"><table class="t"><thead><tr><th>Baris</th><th>ID</th><th>Status validasi</th></tr></thead><tbody>' + imp.baris.slice(0, 120).map(function (b) { return '<tr><td>Baris ' + b.no + '</td><td class="mono">' + esc(b.id) + '</td><td>' + (b.status === 'Siap' ? '<span class="badge ok">' + ic('check') + esc(b.alasan === 'Baris baru' ? 'Siap' : b.alasan) + '</span>' : b.status === 'Duplikat' ? '<span class="badge warn">' + ic('warn') + esc(b.alasan) + '</span>' : '<span class="badge bad">' + ic('bad') + 'Gagal (' + esc(b.alasan) + ')</span>') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="row wrap mt" style="justify-content:flex-end"><button class="btn" id="cancel">Batal</button><button class="btn pri" id="commit"' + (s.valid ? '' : ' disabled') + '>' + ic('upload') + 'Impor baris valid (' + s.valid + ')</button></div></div>';
        $('#cancel', w).onclick = function () { imp = null; impUI(); }; $('#repl', w).onclick = pick;
        $('#commit', w).onclick = async function () { this.disabled = true; this.innerHTML = ic('refresh') + 'Menyimpan…'; try { let b = 0, u = 0; for (let i = 0; i < imp.rows.length; i += 500) { const r = await API.call('import.commit', { ent: cur.k, rows: imp.rows.slice(i, i + 500), offset: i }); b += r.ringkasan.baru; u += r.ringkasan.ubah; } U.toast('Impor selesai: ' + b + ' baru, ' + u + ' diperbarui.'); imp = null; impUI(); API.dirty(); load(true); } catch (e) { U.toast(e.message, 'bad'); this.disabled = false; this.innerHTML = ic('upload') + 'Impor baris valid'; } };
      };
      const pick = function () { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.csv'; i.onchange = function () { if (i.files[0]) validate(i.files[0]); }; i.click(); };
      const validate = async function (file) {
        const m = U.modal({ title: 'Membaca & memvalidasi…', size: 'sm', persist: true, footer: false, body: '<div class="skel" style="height:10px"></div><p class="small muted mt-s" id="ip">Membaca berkas…</p>' });
        try {
          const d = await window.XLSXMini.read(file); if (!d.rows.length) throw new Error('Berkas kosong atau header tidak ditemukan.'); if (d.rows.length > 20000) throw new Error('Maksimal 20.000 baris per berkas.');
          const sum = { valid: 0, gagal: 0, duplikat: 0 }, baris = [];
          for (let i = 0; i < d.rows.length; i += 500) { $('#ip', m.el).textContent = 'Memvalidasi ' + Math.min(i + 500, d.rows.length) + ' / ' + d.rows.length + '…'; const r = await API.call('import.validate', { ent: cur.k, rows: d.rows.slice(i, i + 500), offset: i }); sum.valid += r.ringkasan.valid; sum.gagal += r.ringkasan.gagal; sum.duplikat += r.ringkasan.duplikat; r.baris.forEach(function (b) { baris.push(b); }); }
          baris.sort(function (a, b) { return (a.status === 'Siap') - (b.status === 'Siap') || a.no - b.no; }); imp = { name: file.name, rows: d.rows, sum: sum, baris: baris }; m.close(); impUI(); $('#impwrap', el).scrollIntoView({ behavior: 'smooth' });
        } catch (e) { m.close(); U.toast(e.message, 'bad', 7000); }
      };
      el.addEventListener('click', function (e) {
        const en = e.target.closest('[data-e]'); if (en) { cur = avail.filter(function (x) { return x.k === en.dataset.e; })[0]; st = { page: 1, q: '', from: '', to: '' }; $('#q', el).value = ''; $('#df', el).value = $('#dt', el).value = ''; imp = null; impUI(); chips(); $('#tb', el).innerHTML = U.skeleton(5); return load(true); }
        const tr = e.target.closest('tr[data-i]'); if (tr) { const r = rows[tr.dataset.i]; if (cur.k === 'sn') return window.Pages.sn.openSN(r.SN); if (cur.k === 'izin') return window.Pages.ptw.openDetail(r.ID_Izin); if (cur.k === 'ncr') return window.Pages.ncr.openNcr(r.ID_NCR); if (cur.k === 'capa') return window.Pages.ncr.openCapa(r.ID_CAPA); const key = { produk: 'PN', pengguna: 'Email', parameter: 'ID_Parameter', kalibrasi: 'ID_Alat', lingkungan: 'ID_Log', hse: 'ID_HSE', inspeksi: 'ID_Inspeksi' }[cur.k]; return window.Common.openRecord(cur.k, r[key]); }
        const pg = e.target.closest('#pg [data-pg]'); if (pg) { st.page = Number(pg.dataset.pg); return load(); }
        const f = e.target.closest('#expm [data-f]'); if (f) { $('#expm', el).classList.add('hide'); return exportAs(f.dataset.f); }
        if (e.target.closest('#exp')) return $('#expm', el).classList.toggle('hide');
        if (e.target.closest('#impb')) {
          const t = cur.tpl; U.modal({ title: 'Impor ' + cur.t, size: 'sm', body: '<div class="dz" id="dz"><div class="ic">' + ic('upload', 'lg') + '</div><b style="color:var(--tx)">Pilih berkas .xlsx atau .csv</b><div class="small">Maksimal 10 MB. Nama kolom mengikuti templat.</div></div><button class="btn sm mt" id="tpl">' + ic('download', 'sm') + 'Unduh templat CSV</button>', footer: false, onMount: function (mm, api) { $('#dz', mm).onclick = function () { api.close(); pick(); }; $('#tpl', mm).onclick = function () { U.downloadBlob(new Blob([window.XLSXMini.toCsv(t, [])], { type: 'text/csv;charset=utf-8' }), 'templat-' + cur.k + '.csv'); }; } });
        }
      });
      document.addEventListener('click', function (e) { const m = $('#expm', el); if (m && !e.target.closest('#exp') && !e.target.closest('#expm')) m.classList.add('hide'); });
      $('#q', el).addEventListener('input', U.debounce(function (e) { st.q = e.target.value.trim(); st.page = 1; load(true); }, 300));
      ['df', 'dt'].forEach(function (id) { $('#' + id, el).onchange = function (e) { st[id === 'df' ? 'from' : 'to'] = e.target.value; st.page = 1; load(true); }; });
      chips(); load();
      return { onShow: function () { load(false); }, refresh: function () { return load(true); } };
    }
  };
})();
