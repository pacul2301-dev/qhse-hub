/* audit.js — Jejak Audit append-only: saring per aksi/pengguna/tanggal, lihat perubahan sebelum→sesudah, muat bertahap. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, $ = U.$, ic = U.ic, esc = U.esc;
  const AKSI = ['LOGIN', 'BUAT', 'UBAH', 'NONAKTIF', 'KEPUTUSAN_PRODUK', 'SETUJUI_IZIN', 'TOLAK_IZIN', 'PERPANJANG_IZIN', 'SELESAI_IZIN', 'STATUS_NCR', 'STATUS_CAPA', 'VERIFIKASI_CAPA', 'TUTUP_CAPA', 'BUAT_SN', 'EDIT_SN', 'STATUS_SN', 'HAPUS_SN', 'QR_EXTERNAL', 'EKSPOR', 'IMPOR', 'UNGGAH', 'UBAH_PENGATURAN', 'UBAH_RAHASIA', 'GANTI_SANDI_DARURAT', 'SINKRON_CRM', 'BLAST_WA', 'MIGRASI', 'CADANGAN'];
  const tone = function (a) { return /HAPUS|TOLAK|NONAKTIF|RAHASIA|SANDI|MIGRASI/.test(a) ? 'bad' : /UBAH|EDIT|IMPOR|EKSPOR|STATUS|PERPANJANG/.test(a) ? 'warn' : /LOGIN/.test(a) ? 'gray' : 'ok'; };
  window.Pages.audit = {
    mount: function (el) {
      let rows = [], next = null, f = { q: '', aksi: '', from: '', to: '' };
      el.innerHTML = '<div class="pagehead"><div><h1>Jejak Audit</h1><p>Catatan append-only seluruh aktivitas penting — siap diperiksa auditor.</p></div><span class="badge teal">' + ic('lock', 'sm') + 'Tidak dapat diubah dari aplikasi</span></div><div class="card flush"><div class="toolbar"><div class="search"><input class="input" id="q" style="padding-left:38px" placeholder="Cari pengguna, ID data, sheet…">' + ic('search', 'sm').replace('class="i sm"', 'class="i sm" style="position:absolute;left:12px;top:12px;color:var(--tx3)"') + '</div><select class="select" id="ak" style="width:auto"><option value="">Semua aksi</option>' + AKSI.map(function (a) { return '<option>' + a + '</option>'; }).join('') + '</select><input class="input" type="date" id="df" style="width:auto" title="Dari"><input class="input" type="date" id="dt" style="width:auto" title="Sampai"></div><div class="tablewrap" id="tb">' + U.skeleton(6) + '</div><div class="pager" id="more" style="justify-content:center"></div></div>';
      const draw = function () {
        const tb = $('#tb', el);
        tb.innerHTML = rows.length ? '<table class="t cards"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Data</th><th>Perubahan</th></tr></thead><tbody>' + rows.map(function (r, i) { const a = r.Nilai_Sebelum && r.Nilai_Sebelum !== '""' ? cut(r.Nilai_Sebelum) + ' → ' : ''; return '<tr class="click" data-i="' + i + '"><td data-l="Waktu" class="small" style="white-space:nowrap">' + esc(U.fmtDate(r.Waktu)) + ' ' + esc(U.fmtTime(r.Waktu) + ':' + r.Waktu.slice(17, 19)) + '</td><td data-l="Pengguna" class="small">' + esc(r.Pengguna) + '</td><td data-l="Aksi"><span class="badge ' + tone(r.Aksi) + '">' + esc(r.Aksi) + '</span></td><td data-l="Data"><b class="small">' + esc(r.ID_Data) + '</b><div class="tiny muted">' + esc(r.Sheet) + '</div></td><td data-l="Perubahan" class="small muted" style="max-width:340px">' + esc(a + cut(r.Nilai_Sesudah)) + '</td></tr>'; }).join('') + '</tbody></table>' : U.empty('audit', 'Tidak ada catatan', 'Ubah filter pencarian.');
        $('#more', el).innerHTML = next ? '<button class="btn" id="mb">Muat lebih banyak</button>' : '<span class="small muted">' + rows.length + ' catatan ditampilkan</span>';
      };
      const cut = function (s) { s = String(s || '').replace(/^"|"$/g, ''); return s.length > 120 ? s.slice(0, 118) + '…' : s; };
      const load = async function (more) {
        try { const r = await API.call('audit.list', Object.assign({ limit: 50 }, f, more ? { cursor: next } : {})); rows = more ? rows.concat(r.rows) : r.rows; next = r.next; draw(); } catch (e) { $('#tb', el).innerHTML = U.empty('cloud', 'Gagal memuat', e.message); }
      };
      el.addEventListener('click', function (e) {
        if (e.target.closest('#mb')) { e.target.closest('#mb').disabled = true; return load(true); }
        const tr = e.target.closest('tr[data-i]'); if (!tr) return; const r = rows[tr.dataset.i];
        U.modal({ title: r.Aksi, size: 'lg', footer: false, body: '<dl class="dl" style="grid-template-columns:120px 1fr"><dt>Waktu</dt><dd>' + esc(r.Waktu.replace('T', ' ')) + ' WIB</dd><dt>Pengguna</dt><dd>' + esc(r.Pengguna) + '</dd><dt>Sheet / ID</dt><dd>' + esc(r.Sheet) + ' / ' + esc(r.ID_Data) + '</dd></dl><div class="grid g2 mt"><div><b>Sebelum</b><pre class="card small" style="white-space:pre-wrap;word-break:break-word;background:var(--bg);margin:6px 0 0;box-shadow:none">' + esc(pretty(r.Nilai_Sebelum)) + '</pre></div><div><b>Sesudah</b><pre class="card small" style="white-space:pre-wrap;word-break:break-word;background:var(--bg);margin:6px 0 0;box-shadow:none">' + esc(pretty(r.Nilai_Sesudah)) + '</pre></div></div>' });
      });
      const pretty = function (s) { try { return JSON.stringify(JSON.parse(s), null, 2); } catch (e) { return s || '—'; } };
      $('#q', el).addEventListener('input', U.debounce(function (e) { f.q = e.target.value.trim(); load(); }, 350)); $('#ak', el).onchange = function (e) { f.aksi = e.target.value; load(); }; $('#df', el).onchange = function (e) { f.from = e.target.value; load(); }; $('#dt', el).onchange = function (e) { f.to = e.target.value; load(); };
      load(); return { onShow: function () { load(); }, refresh: function () { return load(); } };
    }
  };
})();
