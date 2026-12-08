/* xlsx-mini.js — tulis/baca .xlsx & CSV tanpa dependensi (ZIP "store" untuk tulis; DecompressionStream untuk baca). */
(function () {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8');
  const CRC = (function () { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = function (u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const col = function (i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const colIdx = function (ref) { const m = /^([A-Z]+)/.exec(ref)[1]; let n = 0; for (let i = 0; i < m.length; i++) n = n * 26 + m.charCodeAt(i) - 64; return n - 1; };
  const xe = function (s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function zip(files) {
    const parts = [], cds = []; let off = 0;
    files.forEach(function (f) {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const cd = new DataView(new ArrayBuffer(46)); cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint16(10, 0, true); cd.setUint16(12, 0, true); cd.setUint16(14, 0x21, true);
      cd.setUint32(16, crc, true); cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true); cd.setUint16(28, name.length, true); cd.setUint32(42, off, true);
      cds.push(new Uint8Array(cd.buffer), name);
      off += 30 + name.length + data.length;
    });
    let cdSize = 0; cds.forEach(function (c) { cdSize += c.length; });
    const eo = new DataView(new ArrayBuffer(22)); eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, files.length, true); eo.setUint16(10, files.length, true); eo.setUint32(12, cdSize, true); eo.setUint32(16, off, true);
    return new Blob(parts.concat(cds, [new Uint8Array(eo.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function write(headers, rows, sheetName) {
    const widths = headers.map(function (h) { return Math.min(60, Math.max(String(h).length, 8)); });
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>';
    x += '<row r="1">' + headers.map(function (h, i) { return '<c r="' + col(i) + '1" t="inlineStr" s="1"><is><t>' + xe(h) + '</t></is></c>'; }).join('') + '</row>';
    rows.forEach(function (r, ri) {
      x += '<row r="' + (ri + 2) + '">';
      headers.forEach(function (h, i) {
        const v = Array.isArray(r) ? r[i] : r[h];
        if (v === undefined || v === null || v === '') return;
        widths[i] = Math.min(60, Math.max(widths[i], String(v).length + 2));
        x += typeof v === 'number' && isFinite(v) ? '<c r="' + col(i) + (ri + 2) + '"><v>' + v + '</v></c>' : '<c r="' + col(i) + (ri + 2) + '" t="inlineStr"><is><t xml:space="preserve">' + xe(String(v).slice(0, 32000)) + '</t></is></c>';
      });
      x += '</row>';
    });
    x += '</sheetData></worksheet>';
    x = x.replace('<sheetData>', '<cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>');
    const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    return zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8"?><workbook ' + NS + ' xmlns:r="' + R + '"><sheets><sheet name="' + xe((sheetName || 'Data').replace(/[\\\/?*\[\]:]/g, '').slice(0, 31)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + R + '/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8"?><styleSheet ' + NS + '><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F766E"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', data: x }
    ]);
  }

  async function unzip(buf) {
    const dv = new DataView(buf); let p = buf.byteLength - 22;
    while (p >= 0 && dv.getUint32(p, true) !== 0x06054b50) p--;
    if (p < 0) throw new Error('Berkas bukan XLSX yang valid.');
    const n = dv.getUint16(p + 10, true); let o = dv.getUint32(p + 16, true); const files = {};
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(o, true) !== 0x02014b50) break;
      const nl = dv.getUint16(o + 28, true), el = dv.getUint16(o + 30, true), cl = dv.getUint16(o + 32, true);
      files[dec.decode(new Uint8Array(buf, o + 46, nl))] = { method: dv.getUint16(o + 10, true), csize: dv.getUint32(o + 20, true), lho: dv.getUint32(o + 42, true) };
      o += 46 + nl + el + cl;
    }
    return {
      names: Object.keys(files),
      get: async function (name) {
        const f = files[name]; if (!f) return null;
        const nl = dv.getUint16(f.lho + 26, true), el = dv.getUint16(f.lho + 28, true), data = new Uint8Array(buf, f.lho + 30 + nl + el, f.csize);
        if (f.method === 0) return dec.decode(data);
        if (typeof DecompressionStream === 'undefined') throw new Error('Peramban ini tidak mendukung baca XLSX. Simpan sebagai CSV lalu impor.');
        const st = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return dec.decode(await new Response(st).arrayBuffer());
      }
    };
  }
  async function readXlsx(buf) {
    const z = await unzip(buf), P = new DOMParser();
    const xml = async function (n) { const t = await z.get(n); return t ? P.parseFromString(t, 'application/xml') : null; };
    const ss = []; const sd = await xml('xl/sharedStrings.xml');
    if (sd) Array.prototype.forEach.call(sd.getElementsByTagName('si'), function (si) { ss.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
    let target = 'xl/worksheets/sheet1.xml';
    const wb = await xml('xl/workbook.xml'), rel = await xml('xl/_rels/workbook.xml.rels');
    if (wb && rel) { const sh = wb.getElementsByTagName('sheet')[0], rid = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')); Array.prototype.forEach.call(rel.getElementsByTagName('Relationship'), function (r) { if (r.getAttribute('Id') === rid) target = 'xl/' + r.getAttribute('Target').replace(/^\/?(xl\/)?/, ''); }); }
    const doc = await xml(target); if (!doc) throw new Error('Lembar kerja pertama tidak ditemukan.');
    const grid = [];
    Array.prototype.forEach.call(doc.getElementsByTagName('row'), function (row) {
      const r = Number(row.getAttribute('r')) - 1, arr = grid[r] = grid[r] || [];
      Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c) {
        const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]; let val = '';
        if (t === 's') val = ss[Number(v && v.textContent)] || '';
        else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join('');
        else if (v) val = v.textContent;
        arr[colIdx(c.getAttribute('r'))] = val;
      });
    });
    return grid;
  }
  function parseCsv(text) {
    text = text.replace(/^\uFEFF/, ''); const first = text.split(/\r?\n/)[0] || '', d = [',', ';', '\t'].map(function (x) { return [x, first.split(x).length]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0];
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === d) { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  const toObjects = function (grid) {
    grid = grid.filter(function (r) { return r && r.some(function (x) { return String(x === undefined ? '' : x).trim() !== ''; }); });
    if (!grid.length) return { headers: [], rows: [] };
    const headers = grid[0].map(function (h) { return String(h === undefined ? '' : h).trim(); });
    return { headers: headers, rows: grid.slice(1).map(function (r) { const o = {}; headers.forEach(function (h, i) { if (h) o[h] = r[i] === undefined ? '' : String(r[i]).trim(); }); return o; }) };
  };
  const toCsv = function (headers, rows) {
    const q = function (v) { v = v === undefined || v === null ? '' : String(v); return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\uFEFF' + [headers.map(q).join(',')].concat(rows.map(function (r) { return headers.map(function (h) { return q(Array.isArray(r) ? r[headers.indexOf(h)] : r[h]); }).join(','); })).join('\r\n');
  };
  async function read(file) {
    if (file.size > 10 * 1048576) throw new Error('Ukuran berkas maksimal 10 MB.');
    if (/\.xlsx$/i.test(file.name)) return toObjects(await readXlsx(await file.arrayBuffer()));
    if (/\.(csv|txt|tsv)$/i.test(file.name)) return toObjects(parseCsv(await file.text()));
    throw new Error('Format harus .xlsx atau .csv');
  }
  window.XLSXMini = { write: write, read: read, toCsv: toCsv, parseCsv: parseCsv, readXlsx: readXlsx };
})();
