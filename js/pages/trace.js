/* trace.js — Penelusuran produk: cari SN / batch / PN / operator → linimasa terpadu SN, inspeksi, NCR, CAPA, izin kerja. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, C = window.Common, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc;
  const TIPE = { SN: ['qr', 'var(--info-bg)', 'var(--info-tx)', 'sn'], Inspeksi: ['inspect', 'var(--teal-l)', 'var(--teal)', 'inspeksi'], NCR: ['ncr', 'var(--bad-bg)', 'var(--bad-tx)', 'ncr'], CAPA: ['wrench', 'var(--warn-bg)', 'var(--warn-tx)', 'capa'], 'Izin Kerja': ['ptw', 'var(--orange-l)', 'var(--orange-d)', 'izin'] };
  window.Pages.trace = {
    mount: function (el, params) {
      let res = null, tab = 'tl', q = '';
      el.innerHTML = '<div class="pagehead"><div><h1>Penelusuran Produk</h1><p>Telusuri riwayat lengkap dari satu nomor SN, batch, PN, atau nama operator.</p></div><a class="btn" href="#/verify">' + ic('scan') + 'Pindai / verifikasi QR</a></div><div class="card"><div class="row wrap"><div class="search grow" style="position:relative;min-width:240px"><input class="input" id="q" style="min-height:52px;padding-left:44px;font-size:16px" placeholder="Contoh: SN-20261206-001, B-2026-904, PN-VLV-409-HX, Budi" autocomplete="off">' + ic('search').replace('class="i "', 'class="i" style="position:absolute;left:14px;top:16px;color:var(--tx3)"') + '</div><button class="btn teal lg" id="go">Telusuri</button></div><div class="chips mt-s" id="hints"></div></div><div id="out" class="mt"></div>';
      const run = async function (txt) {
        q = (txt || $('#q', el).value).trim(); $('#q', el).value = q; if (q.length < 2) return U.toast('Ketik minimal 2 karakter.', 'warn');
        API.LS.set('qhse.lastq', q); $('#out', el).innerHTML = '<div class="card">' + U.skeleton(5) + '</div>';
        try { res = await API.call('trace.search', { q: q }); tab = 'tl'; draw(); } catch (e) { $('#out', el).innerHTML = '<div class="card">' + U.empty('bad', 'Pencarian gagal', e.message) + '</div>'; }
      };
      const rowsOf = function (k) {
        if (k === 'sn') return [['SN', 'PN', 'Batch', 'Tanggal', 'Status'], res.sn.map(function (r) { return [r.SN, r.PN, r.Batch, U.fmtDate(r.Tanggal_Dibuat), U.badge(r.Status), 'sn', r.SN]; })];
        if (k === 'inspeksi') return [['ID', 'Jenis/PN', 'Batch', 'Inspektor', 'Tanggal', 'Status'], res.inspeksi.map(function (r) { return [r.ID_Inspeksi, r.Jenis + ' ' + r.PN, r.Nomor_Batch, r.Nama_Inspektor, U.fmtDate(r.Tanggal), U.badge(r.Status), 'inspeksi', r.ID_Inspeksi]; })];
        if (k === 'ncr') return [['ID', 'Judul', 'Area', 'Tenggat', 'Status'], res.ncr.map(function (r) { return [r.ID_NCR, r.Judul, r.Area, U.fmtDate(r.Tenggat), U.badge(r.Status), 'ncr', r.ID_NCR]; })];
        if (k === 'capa') return [['ID', 'Uraian', 'Rujukan', 'Tenggat', 'Status'], res.capa.map(function (r) { return [r.ID_CAPA, r.Uraian, r.ID_Rujukan, U.fmtDate(r.Tenggat), U.badge(r.Status), 'capa', r.ID_CAPA]; })];
        return [['ID', 'Pekerjaan', 'Pemohon', 'Mulai', 'Status'], res.izin.map(function (r) { return [r.ID_Izin, r.Jenis_Pekerjaan + ' — ' + r.Lokasi, r.Nama_Pemohon, U.fmtDT(r.Mulai), U.badge(r.Status_Persetujuan), 'izin', r.ID_Izin]; })];
      };
      const draw = function () {
        const out = $('#out', el), n = { sn: res.sn.length, inspeksi: res.inspeksi.length, ncr: res.ncr.length, capa: res.capa.length, izin: res.izin.length };
        if (!res.total) { out.innerHTML = '<div class="card">' + U.empty('search', 'Tidak ada hasil untuk “' + q + '”', 'Coba SN, nomor batch, PN, atau nama operator yang lain.') + '</div>'; return; }
        let body;
        if (tab === 'tl') body = '<div class="card"><div class="tl">' + res.timeline.map(function (t) { const m = TIPE[t.tipe]; return '<div class="it" style="cursor:pointer" data-open="' + m[3] + '|' + esc(t.id) + '"><div class="row between wrap"><div class="row gap-s"><span class="avatar sm" style="background:' + m[1] + ';color:' + m[2] + ';border-radius:8px">' + ic(m[0], 'sm') + '</span><b>' + esc(t.tipe) + '</b><span class="idc small">' + esc(t.id) + '</span></div><span class="row gap-s">' + U.badge(t.status) + '<span class="small muted">' + esc(U.fmtDate(t.waktu)) + '</span></span></div><div class="small muted" style="margin:3px 0 0 36px">' + esc(t.judul) + '</div></div>'; }).join('') + '</div></div>';
        else { const d = rowsOf(tab); body = '<div class="card flush"><div class="tablewrap"><table class="t"><thead><tr>' + d[0].map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + (d[1].map(function (r) { return '<tr class="click" data-open="' + r[r.length - 2] + '|' + esc(r[r.length - 1]) + '">' + r.slice(0, d[0].length).map(function (c, i) { return '<td>' + (i === 0 ? '<span class="idc">' + esc(c) + '</span>' : i === d[0].length - 1 ? c : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') || '<tr><td colspan="9">' + U.empty('info', 'Tidak ada data') + '</td></tr>') + '</tbody></table></div></div>'; }
        out.innerHTML = '<div class="row between wrap mb"><b>' + res.total + ' kejadian ditemukan untuk “' + esc(q) + '”</b></div><div class="tabs">' + [['tl', 'Linimasa', res.total], ['sn', 'SN', n.sn], ['inspeksi', 'Inspeksi', n.inspeksi], ['ncr', 'NCR', n.ncr], ['capa', 'CAPA', n.capa], ['izin', 'Izin Kerja', n.izin]].map(function (t) { return '<button class="' + (t[0] === tab ? 'on' : '') + '" data-t="' + t[0] + '">' + t[1] + ' <span class="badge gray">' + t[2] + '</span></button>'; }).join('') + '</div>' + body;
      };
      el.addEventListener('click', function (e) {
        const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; return draw(); }
        const o = e.target.closest('[data-open]'); if (o) { const p = o.dataset.open.split('|'); if (p[0] === 'sn') return window.Pages.sn.openSN(p[1]); if (p[0] === 'izin') return window.Pages.ptw.openDetail(p[1]); if (p[0] === 'ncr') return window.Pages.ncr.openNcr(p[1]); if (p[0] === 'capa') return window.Pages.ncr.openCapa(p[1]); return C.openRecord(p[0], p[1]); }
        const h = e.target.closest('[data-hint]'); if (h) run(h.dataset.hint);
      });
      $('#go', el).onclick = function () { run(); }; $('#q', el).addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
      const last = API.LS.get('qhse.lastq', ''); $('#hints', el).innerHTML = (last ? '<button class="chip" data-hint="' + esc(last) + '">' + ic('clock', 'sm') + ' ' + esc(last) + '</button>' : '') + '<span class="small muted" style="align-self:center">Hasil dibatasi sesuai hak akses peran Anda.</span>';
      if (params.q) run(params.q); else $('#out', el).innerHTML = '<div class="card">' + U.empty('trace', 'Mulai penelusuran', 'Masukkan nomor SN, batch, PN, atau nama operator untuk melihat riwayatnya.') + '</div>';
      return { onShow: function (p) { if (p.q) { run(p.q); location.hash = '#/trace'; } } };
    }
  };
})();
