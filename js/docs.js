/* docs.js — QR (kanvas/PNG/vektor PDF), ekspor tabel (CSV/XLSX/PDF), label SN 50×25 mm, dokumen resmi ber-QR (Izin Kerja, NCR). */
(function () {
  'use strict';
  const U = window.UI;
  const lib = async function () { if (!window.PDFLib) await U.loadScript('js/vendor/pdf-lib.min.js'); if (!window.QR) await U.loadScript('js/vendor/qr.js'); return window.PDFLib; };
  const safe = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '?'); };
  const hex = function (h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; };

  /* ----- QR ----- */
  const qrMatrix = function (text) { return window.QR.matrix(text, 'M'); };
  const qrCanvas = async function (text, px) {
    await lib(); const m = qrMatrix(text), n = m.length, q = 2, tot = n + q * 2, c = document.createElement('canvas'), k = Math.max(1, Math.floor((px || 220) / tot));
    c.width = c.height = tot * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let cc = 0; cc < n; cc++) if (m[r][cc]) x.fillRect((cc + q) * k, (r + q) * k, k, k);
    return c;
  };
  const qrDraw = function (page, PL, matrix, x, y, size) { // y = tepi bawah
    const n = matrix.length, q = 2, k = size / (n + q * 2);
    page.drawRectangle({ x: x, y: y, width: size, height: size, color: PL.rgb(1, 1, 1) });
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (matrix[r][c]) page.drawRectangle({ x: x + (c + q) * k, y: y + size - (r + q + 1) * k, width: k + 0.05, height: k + 0.05, color: PL.rgb(0, 0, 0) });
  };

  /* ----- Kerangka PDF ----- */
  async function newDoc(landscape) {
    const PL = await lib(), doc = await PL.PDFDocument.create(), F = await doc.embedFont(PL.StandardFonts.Helvetica), B = await doc.embedFont(PL.StandardFonts.HelveticaBold);
    return { PL: PL, doc: doc, F: F, B: B, W: landscape ? 841.89 : 595.28, H: landscape ? 595.28 : 841.89 };
  }
  const wrap = function (font, text, size, max) {
    const words = safe(text).split(' '), lines = []; let cur = '';
    words.forEach(function (w) { const t = cur ? cur + ' ' + w : w; if (font.widthOfTextAtSize(t, size) > max && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines.length ? lines : [''];
  };
  const clip = function (font, text, size, max) { let t = safe(text); if (font.widthOfTextAtSize(t, size) <= max) return t; while (t.length > 1 && font.widthOfTextAtSize(t + '...', size) > max) t = t.slice(0, -1); return t + '...'; };
  function kop(d, page, S, title, sub) {
    const PL = d.PL, T = hex('#0f766e'), m = 40;
    page.drawRectangle({ x: 0, y: d.H - 70, width: d.W, height: 70, color: PL.rgb(T[0], T[1], T[2]) });
    page.drawText(safe(S.perusahaan || 'QHSE Hub'), { x: m, y: d.H - 34, size: 16, font: d.B, color: PL.rgb(1, 1, 1) });
    page.drawText(safe(S.alamat || 'Sistem Manajemen Mutu, K3 & Lingkungan'), { x: m, y: d.H - 52, size: 8.5, font: d.F, color: PL.rgb(0.8, 0.95, 0.93) });
    page.drawText(safe(title), { x: m, y: d.H - 100, size: 15, font: d.B, color: PL.rgb(0.06, 0.09, 0.16) });
    if (sub) page.drawText(safe(sub), { x: m, y: d.H - 116, size: 9, font: d.F, color: PL.rgb(0.28, 0.33, 0.41) });
  }
  const footer = function (d, page, i, n, extra) {
    page.drawText(safe('Dicetak ' + new Date().toLocaleString('id-ID') + ' - QHSE Hub' + (extra ? ' - ' + extra : '')), { x: 40, y: 22, size: 7.5, font: d.F, color: d.PL.rgb(0.45, 0.5, 0.58) });
    page.drawText('Halaman ' + i + ' / ' + n, { x: d.W - 100, y: 22, size: 7.5, font: d.F, color: d.PL.rgb(0.45, 0.5, 0.58) });
  };
  const toBlob = async function (d) { const b = await d.doc.save(); return new Blob([b], { type: 'application/pdf' }); };

  /* ----- Tabel PDF ----- */
  async function tablePDF(o) {
    const d = await newDoc(true), PL = d.PL, m = 36, size = 8, rowH = 18, hdrH = 22, perPage = Math.floor((d.H - 150 - 40) / rowH);
    const H = o.headers, tw = d.W - m * 2;
    const wts = H.map(function (h, i) { let mx = h.length; o.rows.slice(0, 80).forEach(function (r) { mx = Math.max(mx, String(Array.isArray(r) ? r[i] : r[h]).length); }); return Math.min(Math.max(mx, 6), 34); });
    const sum = wts.reduce(function (a, b) { return a + b; }, 0), ws = wts.map(function (w) { return w / sum * tw; });
    const pages = Math.max(1, Math.ceil(o.rows.length / perPage)), T = hex('#0f766e');
    for (let p = 0; p < pages; p++) {
      const page = d.doc.addPage([d.W, d.H]); kop(d, page, o.S || {}, o.title, o.subtitle);
      let y = d.H - 150;
      page.drawRectangle({ x: m, y: y - 4, width: tw, height: hdrH, color: PL.rgb(0.94, 0.98, 0.97) });
      let x = m; H.forEach(function (h, i) { page.drawText(clip(d.B, h, size, ws[i] - 8), { x: x + 4, y: y + 3, size: size, font: d.B, color: PL.rgb(T[0], T[1], T[2]) }); x += ws[i]; });
      y -= hdrH;
      o.rows.slice(p * perPage, (p + 1) * perPage).forEach(function (r, ri) {
        if (ri % 2) page.drawRectangle({ x: m, y: y - 5, width: tw, height: rowH, color: PL.rgb(0.98, 0.99, 0.99) });
        let cx = m; H.forEach(function (h, i) { page.drawText(clip(d.F, Array.isArray(r) ? r[i] : r[h], size, ws[i] - 8), { x: cx + 4, y: y, size: size, font: d.F, color: PL.rgb(0.1, 0.13, 0.2) }); cx += ws[i]; });
        y -= rowH;
      });
      footer(d, page, p + 1, pages, o.rows.length + ' baris');
    }
    return toBlob(d);
  }

  /* ----- Label SN 50x25 mm (1 label per halaman) ----- */
  async function labelsPDF(items, S) {
    const PL = await lib(), mm = 2.8346, W = 50 * mm, H = 25 * mm, doc = await PL.PDFDocument.create(), F = await doc.embedFont(PL.StandardFonts.Helvetica), B = await doc.embedFont(PL.StandardFonts.HelveticaBold);
    items.forEach(function (it) {
      const pg = doc.addPage([W, H]), m = qrMatrix(it.payload), qs = H - 4 * mm;
      qrDraw(pg, PL, m, 2 * mm, 2 * mm, qs);
      const x = 2 * mm + qs + 2 * mm, mw = W - x - 2 * mm, ext = it.qr === 'External', c = ext ? hex('#c2410c') : hex('#0f766e');
      pg.drawText(clip(B, 'QHSE HUB - ' + (ext ? 'EXTERNAL' : 'INTERNAL'), 5.5, mw), { x: x, y: H - 6 * mm, size: 5.5, font: B, color: PL.rgb(c[0], c[1], c[2]) });
      const l1 = clip(B, it.sn, 8, mw); pg.drawText(l1, { x: x, y: H - 10.5 * mm, size: 8, font: B, color: PL.rgb(0, 0, 0) });
      pg.drawText(clip(F, it.pn, 6, mw), { x: x, y: H - 14 * mm, size: 6, font: F, color: PL.rgb(0.25, 0.3, 0.4) });
      if (it.batch) pg.drawText(clip(F, 'Batch ' + it.batch, 6, mw), { x: x, y: H - 17 * mm, size: 6, font: F, color: PL.rgb(0.25, 0.3, 0.4) });
      pg.drawText('QA Passed', { x: x, y: 3 * mm, size: 5.5, font: B, color: PL.rgb(0.09, 0.4, 0.2) });
    });
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }
  async function labelsPNG(items) {
    await lib(); const cw = 600, ch = 300, cols = Math.min(2, items.length), rows = Math.ceil(items.length / cols), c = document.createElement('canvas');
    c.width = cols * cw; c.height = rows * ch; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < items.length; i++) {
      const it = items[i], ox = (i % cols) * cw, oy = Math.floor(i / cols) * ch, q = await qrCanvas(it.payload, 260), ext = it.qr === 'External';
      x.strokeStyle = '#cbd5e1'; x.setLineDash([6, 6]); x.strokeRect(ox + 4, oy + 4, cw - 8, ch - 8); x.setLineDash([]);
      x.drawImage(q, ox + 20, oy + 20, 260, 260);
      x.fillStyle = ext ? '#c2410c' : '#0f766e'; x.font = 'bold 22px sans-serif'; x.fillText('QHSE HUB - ' + (ext ? 'EXTERNAL' : 'INTERNAL'), ox + 300, oy + 60);
      x.fillStyle = '#000'; x.font = 'bold 34px sans-serif'; x.fillText(it.sn, ox + 300, oy + 115, 280);
      x.fillStyle = '#475569'; x.font = '24px sans-serif'; x.fillText(it.pn, ox + 300, oy + 155, 280); if (it.batch) x.fillText('Batch ' + it.batch, ox + 300, oy + 190, 280);
      x.fillStyle = '#166534'; x.font = 'bold 22px sans-serif'; x.fillText('QA Passed', ox + 300, oy + 262);
    }
    return new Promise(function (r) { c.toBlob(r, 'image/png'); });
  }

  /* ----- Dokumen resmi ber-QR ----- */
  function kv(d, page, x, y, w, pairs) {
    pairs.forEach(function (p) {
      page.drawText(safe(p[0]), { x: x, y: y, size: 8.5, font: d.F, color: d.PL.rgb(0.4, 0.45, 0.55) });
      const lines = wrap(d.B, p[1] || '-', 9.5, w - 110); lines.forEach(function (l, i) { page.drawText(l, { x: x + 110, y: y - i * 12, size: 9.5, font: d.B, color: d.PL.rgb(0.06, 0.09, 0.16) }); });
      y -= Math.max(1, lines.length) * 12 + 5;
    });
    return y;
  }
  const section = function (d, page, y, t) { const T = hex('#0f766e'); page.drawRectangle({ x: 40, y: y - 4, width: d.W - 80, height: 18, color: d.PL.rgb(0.94, 0.98, 0.97) }); page.drawText(safe(t), { x: 46, y: y + 1, size: 9.5, font: d.B, color: d.PL.rgb(T[0], T[1], T[2]) }); return y - 26; };
  async function izinPDF(i, payload, S) {
    const d = await newDoc(false), PL = d.PL, page = d.doc.addPage([d.W, d.H]);
    kop(d, page, S, 'IZIN KERJA (PERMIT TO WORK)', i.ID_Izin + '  |  Risiko ' + i.Tingkat_Risiko);
    qrDraw(page, PL, qrMatrix(payload), d.W - 40 - 96, d.H - 70 - 20 - 96, 96);
    page.drawText('Pindai untuk verifikasi', { x: d.W - 40 - 96, y: d.H - 70 - 20 - 106, size: 7, font: d.F, color: PL.rgb(0.4, 0.45, 0.55) });
    const sc = { Disetujui: '#16a34a', Diajukan: '#ca8a04', Ditolak: '#dc2626', Kedaluwarsa: '#dc2626', Selesai: '#475569' }[i.Status_Persetujuan] || '#475569', c = hex(sc);
    page.drawRectangle({ x: 40, y: d.H - 150, width: 110, height: 22, color: PL.rgb(c[0], c[1], c[2]) }); page.drawText(safe(i.Status_Persetujuan.toUpperCase()), { x: 48, y: d.H - 143, size: 10, font: d.B, color: PL.rgb(1, 1, 1) });
    let y = section(d, page, d.H - 185, 'Detail Pekerjaan');
    y = kv(d, page, 46, y, d.W - 80 - 110, [['Jenis pekerjaan', i.Jenis_Pekerjaan], ['Lokasi', i.Lokasi + ' (' + i.Area + ')'], ['Uraian', i.Uraian], ['Pemohon', i.Nama_Pemohon], ['Pengawas', i.Pengawas], ['Berlaku mulai', U.fmtDT(i.Mulai)], ['Berlaku hingga', U.fmtDT(i.Berakhir)]]);
    y = section(d, page, y - 6, 'Verifikasi Checklist Keselamatan');
    (JSON.parse(i.Checklist_JSON || '[]')).forEach(function (c2) { page.drawText((c2.ok ? '[x]  ' : '[ ]  ') + safe(c2.item), { x: 50, y: y, size: 9.5, font: d.F, color: PL.rgb(0.1, 0.13, 0.2) }); y -= 14; });
    y = section(d, page, y - 8, 'Rantai Persetujuan (Tanda Tangan Digital)');
    (JSON.parse(i.Rantai_TTD || '[]')).forEach(function (t) { page.drawText(safe(t.nama + ' - ' + t.peran), { x: 50, y: y, size: 9.5, font: d.B, color: PL.rgb(0.06, 0.09, 0.16) }); page.drawText(safe(U.fmtDT(t.waktu) + (t.catatan ? '  |  ' + t.catatan : '')), { x: 50, y: y - 12, size: 8, font: d.F, color: PL.rgb(0.4, 0.45, 0.55) }); y -= 30; });
    page.drawText('Dokumen sah apabila QR terverifikasi dan berstatus Disetujui pada saat pekerjaan dilakukan.', { x: 40, y: 48, size: 8, font: d.F, color: PL.rgb(0.45, 0.5, 0.58) });
    footer(d, page, 1, 1, i.ID_Izin); return toBlob(d);
  }
  async function ncrPDF(n, capas, payload, S) {
    const d = await newDoc(false), PL = d.PL, page = d.doc.addPage([d.W, d.H]);
    kop(d, page, S, 'LAPORAN KETIDAKSESUAIAN (NCR)', n.ID_NCR + '  |  Status ' + n.Status);
    qrDraw(page, PL, qrMatrix(payload), d.W - 40 - 96, d.H - 70 - 20 - 96, 96);
    page.drawText('Pindai untuk verifikasi', { x: d.W - 40 - 96, y: d.H - 70 - 20 - 106, size: 7, font: d.F, color: PL.rgb(0.4, 0.45, 0.55) });
    let y = section(d, page, d.H - 160, 'Ringkasan Temuan');
    y = kv(d, page, 46, y, d.W - 80 - 110, [['Judul', n.Judul], ['Deskripsi', n.Deskripsi], ['Area', n.Area], ['Sumber', n.Sumber + (n.ID_Sumber ? ' (' + n.ID_Sumber + ')' : '')], ['Tanggal', U.fmtDate(n.Tanggal)], ['Penanggung jawab', n.Penanggung_Jawab], ['Tenggat', U.fmtDate(n.Tenggat)]]);
    y = section(d, page, y - 6, 'Tindakan Korektif & Preventif (CAPA)');
    if (!capas.length) { page.drawText('Belum ada CAPA terkait.', { x: 50, y: y, size: 9.5, font: d.F, color: PL.rgb(0.4, 0.45, 0.55) }); y -= 16; }
    capas.forEach(function (c) {
      page.drawText(safe(c.ID_CAPA + ' - ' + c.Jenis + ' - ' + c.Status + ' (verifikasi: ' + c.Verifikasi_Efektivitas + ')'), { x: 50, y: y, size: 9.5, font: d.B, color: PL.rgb(0.06, 0.09, 0.16) }); y -= 13;
      wrap(d.F, c.Uraian, 9, d.W - 110).forEach(function (l) { page.drawText(l, { x: 56, y: y, size: 9, font: d.F, color: PL.rgb(0.2, 0.25, 0.33) }); y -= 12; });
      page.drawText(safe('Tenggat ' + U.fmtDate(c.Tenggat) + ' | PJ ' + c.Penanggung_Jawab), { x: 56, y: y, size: 8, font: d.F, color: PL.rgb(0.4, 0.45, 0.55) }); y -= 18;
    });
    footer(d, page, 1, 1, n.ID_NCR); return toBlob(d);
  }
  const pdfFromTable = function (title, headers, rows, S, subtitle) { return tablePDF({ title: title, subtitle: subtitle, headers: headers, rows: rows, S: S }); };

  window.Docs = { lib: lib, qrCanvas: qrCanvas, qrMatrix: qrMatrix, tablePDF: pdfFromTable, labelsPDF: labelsPDF, labelsPNG: labelsPNG, izinPDF: izinPDF, ncrPDF: ncrPDF, safe: safe };
})();
