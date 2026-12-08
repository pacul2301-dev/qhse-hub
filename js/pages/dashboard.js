/* dashboard.js — Dasbor QHSE: KPI berwarna, tren Pass/Fail, Pareto cacat, near-miss per area, CAPA tepat waktu, status area (SVG tanpa pustaka). */
(function () {
  'use strict';
  const U = window.UI, API = window.API, $ = U.$, $$ = U.$$, ic = U.ic, esc = U.esc, S = function () { return window.App.S; };
  const SHIFTS = ['Shift 1', 'Shift 2', 'Shift 3'], PER = [['today', 'Hari ini'], ['7d', '7H'], ['30d', '30H'], ['90d', '90H']];
  const lineChart = function (tren) {
    const w = 560, h = 230, L = 40, R = 14, T = 14, B = 30, iw = w - L - R, ih = h - T - B, n = tren.length;
    if (!n) return U.empty('act', 'Belum ada data');
    const x = function (i) { return L + (n === 1 ? iw / 2 : iw * i / (n - 1)); }, y = function (v) { return T + ih - ih * v / 100; };
    const path = function (key, color) {
      let d = '', pen = false, dots = '';
      tren.forEach(function (t, i) { const v = t[key]; if (v === null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1) + ' '; pen = true; dots += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3.5" fill="' + color + '"><title>' + esc(t.tgl) + ': ' + v + '%</title></circle>'; });
      return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' + dots;
    };
    let g = '';[0, 25, 50, 75, 100].forEach(function (v) { g += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)" stroke-dasharray="3 4"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="var(--tx3)">' + v + '%</text>'; });
    const step = Math.ceil(n / 8);
    tren.forEach(function (t, i) { if (i % step === 0 || i === n - 1) g += '<text x="' + x(i) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" fill="var(--tx3)">' + esc(t.tgl.slice(8) + '/' + t.tgl.slice(5, 7)) + '</text>'; });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;max-height:260px" role="img" aria-label="Tren Pass dan Fail">' + g + path('passPct', '#16a34a') + path('gagalPct', '#dc2626') + '</svg><div class="row gap-l small" style="justify-content:center"><span class="row gap-s"><i style="width:14px;height:3px;background:#16a34a;border-radius:2px"></i>Pass Rate (%)</span><span class="row gap-s"><i style="width:14px;height:3px;background:#dc2626;border-radius:2px"></i>Fail / Hold (%)</span></div>';
  };
  const pareto = function (p, tot) {
    if (!p.length) return U.empty('ok', 'Tidak ada cacat pada periode ini');
    const mx = p[0].jumlah;
    return '<div class="row gap-l small mb"><span class="row gap-s"><i style="width:12px;height:12px;background:var(--teal);border-radius:3px"></i>Jumlah cacat</span><span class="row gap-s"><i style="width:12px;height:12px;background:var(--orange);border-radius:3px"></i>Kumulatif %</span></div>' + p.map(function (x) { return '<div style="margin-bottom:12px"><div class="row between small"><b>' + esc(x.nama) + '</b><span>' + x.jumlah + ' <span class="muted">(' + x.kumulatif + '% kum.)</span></span></div><div style="height:10px;background:var(--line);border-radius:99px;margin-top:5px;position:relative;overflow:hidden"><i style="position:absolute;inset:0 auto 0 0;width:' + Math.round(x.jumlah / mx * 100) + '%;background:var(--teal);border-radius:99px"></i></div><div style="height:4px;background:var(--line);border-radius:99px;margin-top:3px;overflow:hidden"><i style="display:block;height:100%;width:' + x.kumulatif + '%;background:var(--orange)"></i></div></div>'; }).join('') + '<div class="small" style="color:var(--orange-d);font-weight:600">Pareto 80/20: ' + (p[1] ? 'dua cacat teratas = ' + p[1].kumulatif + '%' : 'cacat teratas = ' + p[0].kumulatif + '%') + ' dari total ' + tot + '</div>';
  };
  const bars = function (a) {
    if (!a.length) return U.empty('ok', 'Tidak ada near-miss / insiden bulan ini');
    a = a.slice(0, 6); const mx = Math.max.apply(null, a.map(function (x) { return Math.max(x.nearMiss, x.insiden); }).concat([1])), w = 520, h = 220, T = 24, B = 44, ih = h - T - B, gw = (w - 20) / a.length;
    let s = '<line x1="10" x2="' + (w - 10) + '" y1="' + (T + ih) + '" y2="' + (T + ih) + '" stroke="var(--line2)"/>';
    a.forEach(function (x, i) {
      const cx = 10 + gw * i + gw / 2, bw = Math.min(30, gw / 3);
      [[x.nearMiss, '#2563eb', -bw - 2], [x.insiden, '#dc2626', 2]].forEach(function (b) { const bh = Math.max(b[0] ? 4 : 0, ih * b[0] / mx); s += '<rect x="' + (cx + b[2]) + '" y="' + (T + ih - bh) + '" width="' + bw + '" height="' + bh + '" rx="4" fill="' + b[1] + '"/>' + (b[0] ? '<text x="' + (cx + b[2] + bw / 2) + '" y="' + (T + ih - bh - 6) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--tx)">' + b[0] + '</text>' : ''); });
      s += '<text x="' + cx + '" y="' + (h - 18) + '" text-anchor="middle" font-size="11" fill="var(--tx2)">' + esc(x.area.length > 14 ? x.area.slice(0, 13) + '…' : x.area) + '</text>';
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;max-height:250px" role="img" aria-label="Near-miss dan insiden per area">' + s + '</svg><div class="row gap-l small" style="justify-content:center"><span class="row gap-s"><i style="width:12px;height:12px;background:#2563eb;border-radius:3px"></i>Near-Miss</span><span class="row gap-s"><i style="width:12px;height:12px;background:#dc2626;border-radius:3px"></i>Insiden</span></div>';
  };
  const donut = function (c) {
    const tot = c.tepat + c.telat + c.lewatTenggat, r = 62, cc = 2 * Math.PI * r; let off = 0, segs = '';
    [[c.tepat, '#16a34a'], [c.telat, '#f59e0b'], [c.lewatTenggat, '#dc2626']].forEach(function (s) { if (!s[0]) return; const len = cc * s[0] / tot; segs += '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + s[1] + '" stroke-width="18" stroke-dasharray="' + len + ' ' + (cc - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 80 80)"/>'; off += len; });
    if (!tot) segs = '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="18"/>';
    return '<div class="row wrap" style="justify-content:center;gap:22px"><svg viewBox="0 0 160 160" width="170" height="170" role="img" aria-label="CAPA tepat waktu">' + segs + '<text x="80" y="82" text-anchor="middle" font-size="28" font-weight="800" fill="var(--tx)" font-family="Plus Jakarta Sans,sans-serif">' + (c.persen === null ? '—' : c.persen + '%') + '</text><text x="80" y="100" text-anchor="middle" font-size="11" fill="var(--tx2)">Tepat waktu</text></svg><div class="col" style="gap:8px;min-width:190px">' + [['#16a34a', 'Ditutup tepat waktu', c.tepat], ['#f59e0b', 'Ditutup terlambat', c.telat], ['#dc2626', 'Terbuka & lewat tenggat', c.lewatTenggat]].map(function (x) { return '<div class="row between card" style="padding:9px 12px;box-shadow:none"><span class="row gap-s"><i style="width:10px;height:10px;border-radius:50%;background:' + x[0] + '"></i><span class="small">' + x[1] + '</span></span><b>' + x[2] + '</b></div>'; }).join('') + '</div></div>';
  };
  const KPI = [['inspeksiHariIni', 'Inspeksi Hari Ini', 'inspect', function (k) { return k.nilai + (k.delta !== null ? '<span class="d" style="color:' + (k.delta >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + (k.delta >= 0 ? '▲ +' : '▼ ') + k.delta + '%</span>' : ''); }], ['passRate', 'Pass Rate', 'ok', function (k) { return U.fmtNum(k.nilai, 1) + '%'; }], ['holdReject', 'Hold / Reject', 'warn', function (k) { return k.nilai; }], ['nearMiss', 'Near-Miss Bulan Ini', 'info', function (k) { return k.nilai; }], ['ncrCapaTerbuka', 'NCR / CAPA Terbuka', 'ncr', function (k) { return k.nilai + '<span class="d" style="color:var(--tx2)">' + k.ncr + ' NCR • ' + k.capa + ' CAPA</span>'; }], ['capaLewat', 'CAPA Lewat Tenggat', 'clock', function (k) { return k.nilai; }]];
  window.Pages.dashboard = {
    prefetch: function () { API.swr('dash.get', { periode: '7d', pn: '', area: '', shift: '' }, function () { }, { ttl: 30000 }).catch(function () { }); },
    mount: function (el) {
      const me = S().user, f = { periode: '7d', pn: '', area: '', shift: '' }; let data = null, timer = null, tables = {};
      const areaOpts = me.role === 'AREA_OWNER' ? String(me.area).split(';').filter(Boolean) : S().areas.map(function (a) { return a.nama; });
      const shell = function () {
        el.innerHTML = '<div class="pagehead"><div><h1>Dasbor QHSE</h1><p id="sub">Ringkasan operasional mutu, K3, dan lingkungan.</p></div><span class="badge ok" id="sync" style="font-size:13px">' + ic('ok') + 'Siap audit</span></div><div class="card row wrap" style="padding:12px 14px;gap:10px">' + U.seg('per', PER.map(function (p) { return { v: p[0], l: p[1] }; }), f.periode) + (me.role === 'INSPEKTOR' ? '' : '<select class="select" id="fpn" style="width:auto;min-height:40px">' + U.opts(S().produk.map(function (p) { return { v: p.pn, l: 'PN: ' + p.pn }; }), f.pn, 'PN: Semua') + '</select><select class="select" id="far" style="width:auto;min-height:40px">' + U.opts(areaOpts, f.area, 'Area: Semua') + '</select><select class="select" id="fsh" style="width:auto;min-height:40px">' + U.opts(SHIFTS, f.shift, 'Shift: Semua') + '</select>') + '<span class="grow"></span><button class="btn sm" id="reset">' + ic('refresh', 'sm') + 'Reset</button></div><div id="body" class="mt">' + U.skeleton(5, 60) + '</div>';
        U.bindSeg(el, 'per', function (v) { f.periode = v; load(true); });
        ['fpn:pn', 'far:area', 'fsh:shift'].forEach(function (s) { const k = s.split(':'), n = $('#' + k[0], el); if (n) n.onchange = function () { f[k[1]] = n.value; load(true); }; });
        $('#reset', el).onclick = function () { f.periode = '7d'; f.pn = f.area = f.shift = ''; shell(); load(true); };
      };
      const card = function (id, title, sub, inner) { return '<div class="card" data-c="' + id + '"><div class="row between wrap" style="align-items:flex-start"><div><h3>' + title + '</h3><div class="sub" style="margin-bottom:8px">' + sub + '</div></div></div><div class="row gap-s mb"><button class="btn sm" data-tab="' + id + '">' + ic('list', 'sm') + 'Lihat tabel data</button><button class="btn sm" data-pdf="' + id + '">' + ic('file', 'sm') + 'Ekspor PDF</button></div><div data-v>' + inner + '</div></div>'; };
      const tabledata = function (id) {
        const d = data;
        if (id === 'tren') return [['Periode', 'Total', 'Pass', 'Gagal/Hold', 'Pass %'], d.tren.map(function (t) { return [t.tgl, t.total, t.pass, t.gagal, t.passPct === null ? '-' : t.passPct]; })];
        if (id === 'pareto') return [['Cacat', 'Jumlah', 'Kumulatif %'], d.pareto.map(function (x) { return [x.nama, x.jumlah, x.kumulatif]; })];
        if (id === 'hse') return [['Area', 'Near-Miss', 'Insiden'], d.hseArea.map(function (x) { return [x.area, x.nearMiss, x.insiden]; })];
        return [['Kategori', 'Jumlah'], [['Ditutup tepat waktu', d.capaTepat.tepat], ['Ditutup terlambat', d.capaTepat.telat], ['Terbuka & lewat tenggat', d.capaTepat.lewatTenggat]]];
      };
      const title = { tren: 'Tren Pass / Fail', pareto: 'Pareto Cacat', hse: 'Near-Miss & Insiden per Area', capa: 'CAPA Tepat Waktu' };
      const draw = function (res) {
        data = res; const b = $('#body', el); if (!b) return;
        const kp = KPI.map(function (k) { const v = res.kpi[k[0]]; return '<div class="card kpi ' + (v.status === 'kuning' ? 'kuning' : v.status === 'merah' ? 'merah' : '') + '"><div class="lbl"><span>' + k[1] + '</span>' + ic(k[2], 'sm') + '</div><div class="val">' + k[3](v) + '</div></div>'; }).join('');
        let h = '<div class="grid g6">' + kp + '</div>';
        if (!res.ringkas) {
          h += '<div class="grid g2 mt">' + card('tren', 'Tren Pass / Fail' + (res.trenMingguan ? ' Mingguan' : ' Harian'), 'Persentase hasil inspeksi pada periode terpilih', lineChart(res.tren)) + card('pareto', 'Pareto Cacat', 'Kategori cacat teratas dengan persentase kumulatif', pareto(res.pareto, res.totalCacat)) + card('hse', 'Near-Miss & Insiden per Area', 'Laporan K3 bulan berjalan', bars(res.hseArea)) + card('capa', 'CAPA Tepat Waktu', 'Kinerja penutupan terhadap tenggat (SLA)', donut(res.capaTepat)) + '</div>' +
            '<div class="row between mt" style="margin-top:26px"><h2>Status Area</h2><span class="small muted">Ringkasan kepatuhan lantai produksi</span></div><div class="grid g3 mt-s">' + (res.kartu.length ? res.kartu.map(function (k) { const c = k.status === 'Aman' ? 'ok' : k.status === 'Perlu Perhatian' ? 'warn' : 'bad'; return '<div class="card"><div class="row between"><h3>' + esc(k.area) + '</h3>' + U.badge(k.status) + '</div><div class="small muted mb">' + k.inspeksi + ' inspeksi • ' + k.temuanHse + ' temuan HSE terbuka</div><div class="grid g2" style="gap:10px;border-top:1px solid var(--line);padding-top:12px"><div><div class="tiny muted">Pass Rate</div><b style="font:700 22px var(--head)">' + (k.passRate === null ? '—' : U.fmtNum(k.passRate, 1) + '%') + '</b></div><div><div class="tiny muted">CAPA terbuka</div><b style="font:700 22px var(--head);color:' + (k.capaLewat ? 'var(--bad)' : k.capaBuka ? 'var(--warn-tx)' : 'var(--ok)') + '">' + k.capaBuka + (k.capaLewat ? ' <span class="small">(' + k.capaLewat + ' lewat)</span>' : '') + '</b></div><div><div class="tiny muted">Hold aktif</div><b style="font:700 22px var(--head);color:' + (k.hold ? 'var(--warn-tx)' : 'var(--ok)') + '">' + k.hold + '</b></div></div></div>'; }).join('') : '<div class="card">' + U.empty('building', 'Belum ada area aktif') + '</div>') + '</div>';
        }
        b.innerHTML = h; $('#sub', el).textContent = 'Periode ' + U.fmtDate(res.dari) + ' – ' + U.fmtDate(res.sampai) + (res.ms ? ' • server ' + res.ms + ' ms' : '');
        tables = {};
      };
      el.addEventListener('click', function (e) {
        const t = e.target.closest('[data-tab]'), p = e.target.closest('[data-pdf]');
        if (t) { const id = t.dataset.tab, c = $('[data-c="' + id + '"] [data-v]', el), td = tabledata(id); tables[id] = !tables[id]; if (tables[id]) { c.dataset.orig = c.innerHTML; c.innerHTML = '<div class="tablewrap"><table class="t"><thead><tr>' + td[0].map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + td[1].map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; t.innerHTML = ic('act', 'sm') + 'Lihat grafik'; } else { c.innerHTML = c.dataset.orig; t.innerHTML = ic('list', 'sm') + 'Lihat tabel data'; } }
        if (p) { const id = p.dataset.pdf, td = tabledata(id); p.disabled = true; window.Docs.tablePDF(title[id], td[0], td[1], { perusahaan: S().config.NAMA_PERUSAHAAN, alamat: S().config.ALAMAT_PERUSAHAAN }, 'Periode ' + data.dari + ' s/d ' + data.sampai).then(function (b) { U.downloadBlob(b, 'dasbor-' + id + '-' + U.today() + '.pdf'); API.call('data.exportLog', { ent: 'inspeksi', format: 'pdf-dasbor', jumlah: td[1].length, filter: id }).catch(function () { }); }).catch(function (er) { U.toast(er.message, 'bad'); }).finally(function () { p.disabled = false; }); }
      });
      const load = function (force) { return API.swr('dash.get', f, draw, { force: force, ttl: 30000, onError: function (e) { const b = $('#body', el); if (b && !data) b.innerHTML = '<div class="card">' + U.empty('cloud', 'Gagal memuat dasbor', e.message) + '</div>'; } }); };
      shell(); load();
      return { onShow: function () { load(false); clearInterval(timer); timer = setInterval(function () { if (!document.hidden && window.App.cur === 'dashboard') load(true).catch(function () { }); }, 60000); }, refresh: function () { return load(true); } };
    }
  };
})();
