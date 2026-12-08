/* report.js — Laporan cepat Hazard / Near-Miss / Insiden / Patroli (≤3 ketukan), foto terkompres, antrean offline. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, C = window.Common, $ = U.$, ic = U.ic, esc = U.esc, S = function () { return window.App.S; };
  const PATROLI = ['APD digunakan sesuai ketentuan', 'Jalur evakuasi bebas hambatan', 'APAR terpasang & segel utuh', 'Penerangan area memadai', 'Housekeeping baik (tidak licin/berserakan)', 'Rambu K3 terpasang & terbaca'];
  window.Pages.report = {
    mount: function (el, params) {
      const patroli = S().user.role === 'INSPEKTOR';
      const jenisList = ['Hazard', 'Near-Miss', 'Insiden'].concat(patroli ? ['Patroli'] : []);
      let jenis = jenisList.indexOf(params.jenis) > -1 ? params.jenis : 'Hazard', risiko = 'Rendah', photos;
      const form = function () {
        el.innerHTML = '<div class="pagehead"><div><h1>Laporan Cepat</h1><p>Catat temuan K3 dalam hitungan detik. Foto membantu penanganan lebih cepat.</p></div></div><div class="split"><div><div class="card col" id="fm">' +
          U.seg('jn', jenisList, jenis) + '<div id="hint" class="banner info small"></div><div class="form two">' + U.field('Area *', C.areaSel('area', ''), '', '') + U.field('Lokasi detail', '<input class="input" id="lok" maxlength="120" placeholder="mis. dekat jalur forklift, mezzanine">') + '</div>' +
          '<div class="field"><label>Tingkat risiko</label><div class="chips" id="rk">' + ['Rendah', 'Sedang', 'Tinggi'].map(function (r) { return '<button type="button" class="chip ' + (r === risiko ? 'on' : '') + '" data-v="' + r + '">' + r + '</button>'; }).join('') + '</div></div>' +
          '<div id="chk" class="hide"></div><div class="field"><label>Deskripsi *</label><textarea class="textarea" id="des" maxlength="600" placeholder="Apa yang terjadi / terlihat? Siapa atau apa yang berisiko?"></textarea></div>' +
          '<div class="field"><label>Foto (opsional)</label>' + C.photoDrop('Ambil foto kejadian') + '</div><button class="btn pri lg block" id="go">' + ic('send') + 'Kirim Laporan</button></div></div><aside class="sticky"><div class="card flush"><div style="padding:16px 18px"><h3>Laporan Terakhir</h3></div><div id="recent" style="padding:0 18px 12px">' + U.skeleton(3) + '</div></div></aside></div>';
        photos = C.photoPicker($('#fm', el), 3);
        U.bindSeg(el, 'jn', function (v) { jenis = v; sync(); });
        $('#rk', el).addEventListener('click', function (e) { const b = e.target.closest('.chip'); if (!b) return; risiko = b.dataset.v; U.$$('.chip', $('#rk', el)).forEach(function (x) { x.classList.toggle('on', x === b); }); });
        $('#go', el).onclick = submit; sync(); recent();
      };
      const sync = function () {
        const h = { Hazard: 'Kondisi atau tindakan tidak aman yang berpotensi menimbulkan celaka.', 'Near-Miss': 'Kejadian nyaris celaka — belum ada korban/kerusakan, tetapi nyaris terjadi.', Insiden: 'Kejadian yang sudah menimbulkan cedera, kerusakan, atau gangguan. Risiko tinggi memberi tahu Manajer QHSE seketika.', Patroli: 'Patroli K3 terjadwal. Isi checklist; temuan akan tercatat otomatis.' }[jenis];
        $('#hint', el).innerHTML = ic('info') + '<div>' + esc(h) + '</div>';
        const c = $('#chk', el); c.classList.toggle('hide', jenis !== 'Patroli');
        if (jenis === 'Patroli') c.innerHTML = '<div class="field"><label>Checklist patroli</label><div class="card flush">' + PATROLI.map(function (t, i) { return '<label class="cartrow"><span class="grow">' + esc(t) + '</span><span class="switch"><input type="checkbox" data-ck="' + i + '" checked><i></i></span></label>'; }).join('') + '</div></div>';
      };
      const recent = function () {
        API.swr('ent.list', { ent: 'hse', limit: 6 }, function (r) {
          const b = $('#recent', el); if (!b) return;
          b.innerHTML = r.rows.length ? r.rows.map(function (x) { return '<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="row between"><span class="idc small">' + esc(x.ID_HSE) + '</span>' + U.badge(x.Status) + '</div><div class="small" style="margin-top:2px"><b>' + esc(x.Jenis) + '</b> • ' + esc(x.Area) + '</div><div class="tiny muted">' + esc(U.fmtDT(x.Tanggal)) + ' • risiko ' + esc(x.Tingkat_Risiko) + '</div></div>'; }).join('') : U.empty('report', 'Belum ada laporan');
        }, { ttl: 15000 });
      };
      const submit = async function () {
        const btn = $('#go', el), area = U.val(el, 'area'), des = U.val(el, 'des');
        if (!area) return U.toast('Pilih area terlebih dahulu.', 'warn'); if (des.length < 5) return U.toast('Deskripsi minimal 5 karakter.', 'warn');
        if (photos.files.length && !API.online) return U.toast('Foto tidak dapat diunggah saat offline. Hapus foto atau tunggu koneksi.', 'warn');
        const row = { Jenis: jenis, Area: area, Lokasi: U.val(el, 'lok'), Deskripsi: des, Tingkat_Risiko: risiko };
        if (jenis === 'Patroli') { const cl = U.$$('[data-ck]', el).map(function (c, i) { return { item: PATROLI[i], ok: c.checked }; }), gagal = cl.filter(function (x) { return !x.ok; }).length; row.Checklist_JSON = JSON.stringify(cl); row.Tingkat_Risiko = gagal > 2 ? 'Tinggi' : gagal ? 'Sedang' : 'Rendah'; row.Deskripsi = des + (gagal ? ' [Temuan: ' + cl.filter(function (x) { return !x.ok; }).map(function (x) { return x.item; }).join('; ') + ']' : ''); }
        btn.disabled = true; btn.innerHTML = ic('refresh') + 'Mengirim…';
        try {
          if (photos.files.length) row.ID_Foto = (await photos.upload('foto')).join(',');
          const r = await API.write('ent.save', { ent: 'hse', row: row, idem: U.uid() }, { queue: true, label: 'Laporan ' + jenis });
          if (r.queued) { U.toast('Tersimpan di perangkat — akan dikirim otomatis saat tersambung.', 'warn', 5000); done(null); } else { done(r.row); }
        } catch (e) { U.toast(e.message, 'bad'); btn.disabled = false; btn.innerHTML = ic('send') + 'Kirim Laporan'; }
      };
      const done = function (row) {
        el.innerHTML = '<div class="pagehead"><div><h1>Laporan Cepat</h1></div></div><div class="card center" style="max-width:520px;margin:20px auto;padding:36px 24px"><div class="vres ok" style="padding:0"><div class="big">' + ic('check', 'xl') + '</div></div><h2>' + (row ? 'Laporan terkirim' : 'Laporan tersimpan offline') + '</h2><p class="muted mt-s">' + (row ? 'Nomor laporan: <b class="idc">' + esc(row.ID_HSE) + '</b>. Tim terkait telah diberi tahu.' : 'Akan terkirim otomatis begitu perangkat tersambung internet.') + '</p><div class="row mt" style="justify-content:center"><button class="btn teal" id="again">' + ic('plus') + 'Laporan lain</button><a class="btn" href="#/home">Beranda</a></div></div>';
        $('#again', el).onclick = form; API.swr('tasks.mine', {}, function () { }, { force: true }).catch(function () { });
      };
      form();
      return { onShow: function (p) { if (p.jenis && p.jenis !== jenis && jenisList.indexOf(p.jenis) > -1) { jenis = p.jenis; form(); } }, refresh: recent };
    }
  };
})();
