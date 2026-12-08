/* env.js — Lingkungan (baku mutu otomatis) & Kalibrasi Alat (sertifikat Drive, status jatuh tempo). */
(function () {
  'use strict';
  const U = window.UI, API = window.API, C = window.Common, $ = U.$, ic = U.ic, esc = U.esc, S = function () { return window.App.S; };
  window.Pages.env = {
    prefetch: function () { API.swr('ent.list', { ent: 'lingkungan', page: 1, q: '', f: {}, limit: 15 }, function () { }, { ttl: 30000 }).catch(function () { }); },
    mount: function (el) {
      const r = S().user.role, mgmt = ['ADMIN', 'STAF_QA'].indexOf(r) > -1; let tab = 'lingkungan', ctl = {};
      el.innerHTML = '<div class="pagehead"><div><h1>Lingkungan & Alat Ukur</h1><p>Catat pengukuran lingkungan terhadap baku mutu dan pantau jadwal kalibrasi alat.</p></div></div><div class="tabs" id="tb"><button class="on" data-t="lingkungan">Pemantauan Lingkungan</button><button data-t="kalibrasi">Kalibrasi Alat</button></div><div id="bd"></div>';
      const show = function () {
        const bd = $('#bd', el);
        if (tab === 'lingkungan') ctl.l = C.crud(bd, { ent: 'lingkungan', key: 'ID_Log', limit: 12, newLabel: 'Catat pengukuran', canCreate: r === 'INSPEKTOR', canEdit: ['ADMIN', 'MANAJER', 'STAF_QA', 'INSPEKTOR'].indexOf(r) > -1, defaults: { Tanggal: U.today() },
          cols: [{ k: 'Tanggal', l: 'Tanggal', fn: function (x) { return esc(U.fmtDate(x.Tanggal)); } }, { k: 'Jenis_Parameter', l: 'Parameter' }, { k: 'Nilai', l: 'Nilai', fn: function (x) { return '<b>' + esc(x.Nilai) + '</b> ' + esc(x.Satuan); } }, { k: 'Baku_Mutu', l: 'Baku mutu (maks)' }, { k: 'Area', l: 'Area' }, { k: 'Status', l: 'Status', fn: function (x) { return U.badge(x.Status); } }],
          fields: [{ k: 'Tanggal', l: 'Tanggal', t: 'date', req: true }, { k: 'Jenis_Parameter', l: 'Parameter', req: true, hint: 'mis. Kebisingan, Debu PM10, COD' }, { k: 'Nilai', l: 'Nilai terukur', t: 'number', req: true }, { k: 'Satuan', l: 'Satuan' }, { k: 'Baku_Mutu', l: 'Baku mutu (batas maksimum)', t: 'number', req: true }, { k: 'Area', l: 'Area', t: 'area', req: true }, { k: 'Catatan', l: 'Catatan', t: 'textarea', full: true }] });
        else ctl.k = C.crud(bd, { ent: 'kalibrasi', key: 'ID_Alat', limit: 12, newLabel: 'Tambah alat', canCreate: mgmt, canEdit: mgmt,
          cols: [{ k: 'ID_Alat', l: 'ID', fn: function (x) { return '<span class="idc">' + esc(x.ID_Alat) + '</span>'; } }, { k: 'Nama_Alat', l: 'Alat' }, { k: 'Nomor_Seri', l: 'No. seri' }, { k: 'Tanggal_Kalibrasi', l: 'Terakhir', fn: function (x) { return esc(U.fmtDate(x.Tanggal_Kalibrasi)); } }, { k: 'Jatuh_Tempo', l: 'Jatuh tempo', fn: function (x) { return esc(U.fmtDate(x.Jatuh_Tempo)); } }, { k: 'ID_Sertifikat', l: 'Sertifikat', fn: function (x) { return x.ID_Sertifikat ? '<span class="badge ok">' + ic('file') + 'Ada</span>' : '<span class="muted small">—</span>'; } }, { k: 'Status', l: 'Status', fn: function (x) { return U.badge(x.Status); } }],
          fields: [{ k: 'Nama_Alat', l: 'Nama alat', req: true }, { k: 'Nomor_Seri', l: 'Nomor seri' }, { k: 'Tanggal_Kalibrasi', l: 'Tanggal kalibrasi', t: 'date' }, { k: 'Jatuh_Tempo', l: 'Jatuh tempo', t: 'date', req: true }, { k: 'ID_Sertifikat', l: 'Sertifikat kalibrasi (PDF/JPG)', t: 'file', kind: 'sertifikat', full: true }] });
      };
      $('#tb', el).addEventListener('click', function (e) { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; U.$$('button', $('#tb', el)).forEach(function (x) { x.classList.toggle('on', x === b); }); show(); });
      show(); return { onShow: function () { if (ctl.l && tab === 'lingkungan') ctl.l.reload(); }, refresh: function () { return (tab === 'lingkungan' ? ctl.l : ctl.k).reload(); } };
    }
  };
})();
