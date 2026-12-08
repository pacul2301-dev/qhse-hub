/* api.js — klien REST GAS: SWR cache (memori + localStorage), dedupe, batcher, retry, antrean offline (outbox). */
(function () {
  'use strict';
  const CFG = window.QHSE_CONFIG || {};
  const LS = {
    get: function (k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  const READ = ['boot', 'ent.list', 'ent.get', 'dash.get', 'queue.list', 'tasks.mine', 'trace.search', 'settings.get', 'audit.list', 'data.export', 'sn.next', 'sn.draft.get', 'notif.list', 'crm.list', 'crm.blastList', 'crm.interaksi', 'secrets.get', 'file.get', 'import.validate', 'doc.payload'];
  const PERSIST = ['dash.get', 'tasks.mine', 'queue.list', 'ent.list', 'boot'];
  const mem = {}, inflight = {}, handlers = {};
  let outbox = LS.get('qhse.outbox', []), flushing = false;

  const API = {
    url: CFG.GAS_URL, token: LS.get('qhse.token', ''), email: LS.get('qhse.email', ''), ms: 0, online: navigator.onLine, LS: LS,
    on: function (ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); },
    emit: function (ev, a) { (handlers[ev] || []).forEach(function (f) { try { f(a); } catch (e) { console.error(e); } }); },
    setSession: function (token, email) { API.token = token; API.email = email; LS.set('qhse.token', token); LS.set('qhse.email', email); },
    clearSession: function () { API.token = ''; LS.del('qhse.token'); Object.keys(mem).forEach(function (k) { delete mem[k]; }); },
    configured: function () { return !!API.url && !/GANTI_DENGAN/.test(API.url); },

    raw: async function (body, opt) {
      opt = opt || {};
      const tries = (opt.retries === undefined ? 0 : opt.retries) + 1;
      let lastErr;
      for (let i = 0; i < tries; i++) {
        const ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, opt.timeout || 45000), t0 = performance.now();
        try {
          const r = await fetch(API.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl.signal });
          const txt = await r.text(); let j;
          try { j = JSON.parse(txt); } catch (e) { throw Object.assign(new Error('Server tidak merespons dengan benar. Coba lagi.'), { net: true }); }
          API.ms = Math.round(performance.now() - t0); API.online = true; API.emit('net', true);
          return j;
        } catch (e) {
          lastErr = e.net ? e : Object.assign(new Error(e.name === 'AbortError' ? 'Koneksi lambat (waktu habis).' : 'Tidak ada koneksi internet.'), { net: true });
          if (i < tries - 1) await new Promise(function (r) { setTimeout(r, 500 * (i + 1)); });
        } finally { clearTimeout(to); }
      }
      API.online = false; API.emit('net', false);
      throw lastErr;
    },
    get: async function (params) {
      const qs = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
      const r = await fetch(API.url + (API.url.indexOf('?') > -1 ? '&' : '?') + qs);
      return r.json();
    },
    call: async function (action, data, opt) {
      const res = await API.raw({ action: action, data: data || {}, token: API.token }, Object.assign({ retries: READ.indexOf(action) > -1 ? 2 : 0 }, opt));
      if (res.code === 'AUTH') { API.emit('auth', res.message); }
      if (!res.success) throw Object.assign(new Error(res.message || 'Terjadi kesalahan.'), { res: res });
      if (READ.indexOf(action) < 0) API.dirty();
      return res;
    },
    /** Tulis dengan antrean offline: bila jaringan putus, simpan di outbox dan kirim ulang otomatis. */
    write: async function (action, data, opt) {
      try { return await API.call(action, data, opt); }
      catch (e) {
        if (e.net && opt && opt.queue) { outbox.push({ action: action, data: data, ts: Date.now(), label: opt.label || action, email: API.email }); LS.set('qhse.outbox', outbox); API.emit('outbox', outbox.length); return { success: true, queued: true }; }
        throw e;
      }
    },
    flush: async function () {
      if (flushing || !outbox.length || !API.token) return;
      flushing = true;
      try {
        while (outbox.length) {
          const it = outbox[0];
          if (it.email && it.email !== API.email) { outbox.shift(); API.emit('flushfail', { item: it, err: new Error('Antrean milik akun lain dibuang.') }); continue; }
          try { await API.call(it.action, it.data); outbox.shift(); API.emit('flushed', it); }
          catch (e) { if (e.net) break; outbox.shift(); API.emit('flushfail', { item: it, err: e }); }
          LS.set('qhse.outbox', outbox); API.emit('outbox', outbox.length);
        }
      } finally { flushing = false; LS.set('qhse.outbox', outbox); API.emit('outbox', outbox.length); }
    },
    pending: function () { return outbox.length; },

    /** Stale-while-revalidate: panggil onData segera dari cache, lalu lagi bila data segar berbeda. */
    swr: function (action, data, onData, opt) {
      opt = opt || {};
      const key = action + ':' + JSON.stringify(data || {}), ttl = opt.ttl === undefined ? 20000 : opt.ttl;
      let c = mem[key];
      if (!c && PERSIST.indexOf(action) > -1) { const p = LS.get('qhse.c.' + API.email + '.' + key, null); if (p) c = mem[key] = p; }
      if (c) onData(c.d, { stale: Date.now() - c.t > ttl });
      if (c && !opt.force && Date.now() - c.t <= ttl) return Promise.resolve(c.d);
      if (inflight[key]) return inflight[key];
      const p = API.call(action, data).then(function (res) {
        const old = c ? JSON.stringify(c.d) : null;
        mem[key] = { d: res, t: Date.now() };
        if (PERSIST.indexOf(action) > -1) { LS.set('qhse.c.' + API.email + '.' + key, mem[key]); }
        if (old !== JSON.stringify(res)) onData(res, { stale: false });
        return res;
      }).catch(function (e) { if (opt.onError) opt.onError(e, !!c); else if (!c) throw e; }).finally(function () { delete inflight[key]; });
      return (inflight[key] = p);
    },
    dirty: function () { Object.keys(mem).forEach(function (k) { mem[k].t = 0; }); },
    cached: function (action, data) { const c = mem[action + ':' + JSON.stringify(data || {})]; return c ? c.d : null; },
    /** Gabungkan banyak panggilan baca dalam 1 permintaan dan isi cache (prefetch). */
    batch: async function (calls) {
      const res = await API.raw({ action: 'batch', token: API.token, calls: calls.map(function (c) { return { action: c[0], data: c[1] || {} }; }) }, { retries: 1 });
      if (res.code === 'AUTH') API.emit('auth', res.message);
      (res.results || []).forEach(function (r, i) {
        if (r && r.success) { const k = calls[i][0] + ':' + JSON.stringify(calls[i][1] || {}); mem[k] = { d: r, t: Date.now() }; if (PERSIST.indexOf(calls[i][0]) > -1) LS.set('qhse.c.' + API.email + '.' + k, mem[k]); }
      });
      return res.results || [];
    },
    files: {},
    file: async function (id) {
      if (API.files[id]) return API.files[id];
      const r = await API.call('file.get', { id: id });
      return (API.files[id] = 'data:' + r.mime + ';base64,' + r.b64);
    }
  };
  window.addEventListener('online', function () { API.online = true; API.emit('net', true); API.flush(); });
  window.addEventListener('offline', function () { API.online = false; API.emit('net', false); });
  window.API = API;
})();
