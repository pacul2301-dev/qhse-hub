/* approvals.js — Antrean persetujuan: izin kerja, keputusan produk, verifikasi/penutupan CAPA, tinjau NCR & insiden. */
(function () {
  'use strict';
  const U = window.UI, API = window.API, C = window.Common, $ = U.$, ic = U.ic, esc = U.esc, P = window.Pages, S = function () { return window.App.S; };
  const T = { PTW: ['ptw', 'Izin Kerja', 'var(--warn-bg)', 'var(--warn-tx)'], PRODUK: ['inspect', 'Keputusan Produk', 'var(--info-bg)', 'var(--info-tx)'], CAPA_VERIF: ['ncr', 'Verifikasi CAPA', 'var(--teal-l)', 'var(--teal)'], CAPA_TUTUP: ['ok', 'Tutup CAPA', 'var(--ok-bg)', 'var(--ok-tx)'], NCR: ['ncr', 'Tinjau NCR', 'var(--orange-l)', 'var(--orange-d)'], INSIDEN: ['flame', 'Insiden', 'var(--bad-bg)', 'var(--bad-tx)'] };
  P.approvals = {
    prefetch: function () { API.swr('queue.list', {}, function () { }, { ttl: 30000 }).catch(function () { }); },
    mount: function (el) {
      let items = [];
      const draw = function (res) {
        items = res.items; window.App.updateBadges(items.length);
        el.innerHTML = '<div class="pagehead"><div><h1>Antrean Persetujuan</h1><p>Keputusan yang menunggu peran Anda. Urut dari risiko tertinggi.</p></div><span class="badge ' + (items.length ? 'warn' : 'ok') + '" style="font-size:14px">' + items.length + ' menunggu</span></div>' +
          (items.length ? '<div class="col">' + items.map(function (it, i) { const m = T[it.tipe] || ['info', it.tipe, 'var(--line)', 'var(--tx2)'], d = U.due(it.due); return '<div class="card row wrap" style="gap:14px"><span class="avatar" style="background:' + m[2] + ';color:' + m[3] + ';width:46px;height:46px;border-radius:12px">' + ic(m[0] === 'ok' ? 'check' : m[0], 'lg') + '</span><div class="grow" style="min-width:220px"><div class="row gap-s wrap"><span class="badge gray">' + esc(m[1]) + '</span><span class="mono small muted">' + esc(it.id) + '</span>' + U.badge(it.risiko, 'Risiko ' + it.risiko) + '</div><b style="display:block;margin:4px 0 2px">' + esc(it.judul) + '</b><span class="small muted">' + esc(it.sub) + ' • ' + esc(it.area) + ' • ' + esc(d.t) + '</span></div><button class="btn teal" data-i="' + i + '">Tinjau ' + ic('right', 'sm') + '</button></div>'; }).join('') + '</div>' : '<div class="card">' + U.empty('ok', 'Semua beres!', 'Tidak ada keputusan yang menunggu Anda.') + '</div>');
      };
      const load = function (force) { return API.swr('queue.list', {}, draw, { force: force, ttl: 15000 }); };
      const after = function () { API.dirty(); load(true); API.swr('tasks.mine', {}, function (r) { S().tugas = r.tugas.slice(0, 12); window.App.updateBadges(r.antrean, r.tugas.length); }, { force: true }).catch(function () { }); };
      el.addEventListener('click', function (e) {
        const b = e.target.closest('[data-i]'); if (!b) return; const it = items[b.dataset.i];
        if (it.tipe === 'PTW') P.ptw.openDetail(it.id, after); else if (it.tipe === 'PRODUK') C.openRecord('inspeksi', it.id);
        else if (it.tipe === 'CAPA_VERIF' || it.tipe === 'CAPA_TUTUP') P.ncr.openCapa(it.id, after); else if (it.tipe === 'NCR') P.ncr.openNcr(it.id, after);
        else if (it.tipe === 'INSIDEN') C.openRecord('hse', it.id, function (m) {
          const box = document.createElement('div'); box.className = 'mt'; box.innerHTML = '<b>Perbarui status penanganan</b><div class="row wrap mt-s">' + ['Ditinjau', 'Ditindak', 'Selesai'].map(function (s) { return '<button class="btn sm" data-s="' + s + '">' + s + '</button>'; }).join('') + '</div>'; m.el.querySelector('.bd').appendChild(box);
          box.onclick = async function (ev) { const x = ev.target.closest('[data-s]'); if (!x) return; try { await API.call('hse.status', { id: it.id, status: x.dataset.s }); U.toast('Status diperbarui.'); m.close(); after(); } catch (er) { U.toast(er.message, 'bad'); } };
        });
      });
      el.innerHTML = '<div class="pagehead"><div><h1>Antrean Persetujuan</h1></div></div>' + U.skeleton(4, 60); load();
      return { onShow: function () { load(false); }, refresh: function () { return load(true); } };
    }
  };
})();
