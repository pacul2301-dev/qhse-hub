/* verify.js — Verifikasi QR publik (tanpa login): tempel/pindai kamera/unggah gambar → cek tanda tangan HMAC di server. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, $ = U.$, ic = U.ic, esc = U.esc;
  window.Pages.verify = {
    mount: function (el, params) {
      let stream = null, timer = null;
      el.innerHTML = '<div class="vwrap"><div class="row between mb"><div class="row"><div class="avatar" style="border-radius:10px;width:40px;height:40px">' + ic('shield', 'lg') + '</div><div><b style="font:700 17px var(--head)">QHSE Hub</b><div class="small muted">Verifikasi keaslian QR</div></div></div><a href="#/home" class="small" style="font-weight:600">Masuk aplikasi →</a></div><div class="card"><h2>Verifikasi Sertifikat / Label QR</h2><p class="muted mt-s small">Pindai QR pada label produk atau dokumen izin kerja, atau tempel isi QR di bawah. Pemeriksaan dilakukan di server dengan tanda tangan digital.</p><div class="field mt"><label>Isi QR</label><textarea class="textarea" id="p" style="min-height:70px" placeholder="QHSE|SN-20261206-001|PN-VLV-409-HX|B-2026-904|abcd…"></textarea></div><div class="row wrap mt-s" style="gap:8px"><button class="btn teal" id="go">' + ic('ok') + 'Verifikasi</button><button class="btn" id="cam">' + ic('camera') + 'Pindai kamera</button><button class="btn" id="img">' + ic('upload') + 'Dari gambar</button><input type="file" accept="image/*" id="fi" hidden></div><video class="scan hide mt" id="vid" playsinline muted></video><div id="camnote" class="small muted mt-s hide"></div></div><div id="res" class="mt"></div></div>';
      const show = function (r) {
        const ok = r.valid, box = $('#res', el);
        const rows = r.jenis === 'DOC' ? [['Jenis dokumen', { PTW: 'Izin Kerja (PTW)', NCR: 'Laporan Ketidaksesuaian (NCR)', HSE: 'Laporan HSE', INS: 'Inspeksi Mutu' }[r.tipe] || r.tipe], ['Nomor', r.id], ['Status', r.status], ['Pekerjaan', r.pekerjaan], ['Lokasi', r.lokasi], ['Berlaku mulai', r.mulai && U.fmtDT(r.mulai)], ['Berlaku hingga', r.berakhir && U.fmtDT(r.berakhir)]] : [['Serial Number', r.sn], ['Produk', r.produk], ['Nomor Produk (PN)', r.pn], ['Batch', r.batch], ['Tanggal dibuat', r.tanggal && U.fmtDate(r.tanggal)], ['Status', r.status]];
        box.innerHTML = '<div class="card vres ' + (ok ? 'ok' : 'bad') + '"><div class="big">' + ic(ok ? 'check' : 'x', 'xl') + '</div><h2>' + (ok ? 'QR VALID' : 'QR TIDAK VALID') + '</h2><p class="muted mt-s">' + esc(ok ? 'Tanda tangan digital sah dan data cocok dengan sistem' + (r.perusahaan ? ' ' + r.perusahaan : '') + '.' : r.pesan || 'Verifikasi gagal.') + '</p>' + (rows.filter(function (x) { return x[1]; }).length && (r.sn || r.id) ? '<dl class="dl">' + rows.filter(function (x) { return x[1]; }).map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' : '') + '</div>';
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
      const verify = async function (p) {
        p = String(p || '').trim(); if (!p) return U.toast('Isi QR masih kosong.', 'warn');
        if (!API.configured()) return U.toast('URL backend belum dikonfigurasi.', 'bad');
        $('#res', el).innerHTML = '<div class="card">' + U.skeleton(3) + '</div>';
        try { show(await API.get({ action: 'verify', p: p })); } catch (e) { $('#res', el).innerHTML = '<div class="card">' + U.empty('cloud', 'Tidak dapat menghubungi server', 'Periksa koneksi internet Anda.') + '</div>'; }
      };
      const stop = function () { clearInterval(timer); if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } $('#vid', el).classList.add('hide'); };
      const detector = function () { if (!('BarcodeDetector' in window)) { U.toast('Peramban ini belum mendukung pemindaian QR. Tempel isi QR atau unggah gambar.', 'warn', 6000); return null; } return new BarcodeDetector({ formats: ['qr_code'] }); };
      $('#go', el).onclick = function () { verify($('#p', el).value); };
      $('#cam', el).onclick = async function () {
        if ($('#vid', el).classList.contains('hide') === false) return stop();
        const d = detector(); if (!d) return;
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); const v = $('#vid', el); v.srcObject = stream; v.classList.remove('hide'); await v.play(); timer = setInterval(async function () { try { const c = await d.detect(v); if (c.length) { const t = c[0].rawValue; stop(); $('#p', el).value = t; verify(t); } } catch (e) { } }, 350); } catch (e) { U.toast('Kamera tidak dapat diakses: ' + e.message, 'bad'); }
      };
      $('#img', el).onclick = function () { $('#fi', el).click(); };
      $('#fi', el).onchange = async function (e) { const f = e.target.files[0]; if (!f) return; const d = detector(); if (!d) return; try { const bmp = await createImageBitmap(f), c = await d.detect(bmp); if (!c.length) return U.toast('QR tidak terbaca pada gambar.', 'warn'); $('#p', el).value = c[0].rawValue; verify(c[0].rawValue); } catch (er) { U.toast('Gambar tidak dapat dibaca.', 'bad'); } };
      window.addEventListener('hashchange', stop, { once: true });
      if (params.p) { $('#p', el).value = params.p; verify(params.p); }
      return {};
    }
  };
})();
