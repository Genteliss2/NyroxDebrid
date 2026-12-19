// ---------- Compagnon iPhone : window.api côté téléphone ----------
// Chargé avant app.js quand l'interface est servie par pont-mobile.js. Reproduit preload.js :
// les appels passent par HTTP (POST /pont/invoke, /pont/send), les événements par SSE (/pont/events).
// Au lancement : identification du PC (/pont/info), puis vérification de la clé (/pont/verifier).
// Une fois appairé, l'iPhone n'a plus jamais besoin de code (clé gardée par PC + cookie de secours).
(() => {
  'use strict';
  const cid = Math.random().toString(36).slice(2, 12).padEnd(8, '0');
  const P = `m${cid}:`; // préfixe des onglets de cet appareil
  let PC = '', NAME = '', KEY = '', cle = '', ROLE = 'owner';
  let setReady;
  const ready = new Promise((r) => { setReady = r; });
  const root = document.documentElement;

  // ---------- Caractéristiques de l'appareil (transmises à l'IA : elle sait d'où on lui écrit) ----------
  function deviceInfo() {
    const ua = navigator.userAgent;
    const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const ios = ua.match(/OS (\d+)[_.](\d+)(?:[_.](\d+))?/), android = ua.match(/Android ([\d.]+)/);
    const w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height);
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
    return {
      type: ipad ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : android ? 'Android' : 'appareil mobile',
      os: ios ? `${ipad ? 'iPadOS' : 'iOS'} ${ios[1]}.${ios[2]}${ios[3] ? '.' + ios[3] : ''}` : android ? `Android ${android[1]}` : '',
      screen: `${w}x${h}`, dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100,
      standalone: !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches),
      lang: navigator.language || '', tz, host: location.hostname,
    };
  }
  const CLIENT = encodeURIComponent(JSON.stringify(deviceInfo()));

  // ---------- Appels vers le PC ----------
  const headers = () => ({ 'Content-Type': 'application/json', 'X-Nyrox-Cle': cle, 'X-Nyrox-PC': PC, 'X-Nyrox-Appareil': cid, 'X-Nyrox-Client': CLIENT });
  const post = async (url, body) => {
    await ready;
    const r = await fetch(url, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
    if (r.status === 401 || r.status === 409) { if (r.status === 401) localStorage.removeItem(KEY); location.reload(); return new Promise(() => {}); }
    return r.json();
  };
  const invoke = async (ch, args) => {
    const r = await post('/pont/invoke', { ch, args });
    if (!r.ok) throw new Error(r.error || 'erreur du PC');
    return r.result;
  };
  const sendMsg = (ch, args) => { post('/pont/send', { ch, args }).catch(() => {}); };

  // onglets : préfixés à l'envoi, préfixe retiré à la réception
  const pre = (t) => P + t;
  const I = (ch) => (...a) => invoke(ch, a);
  const subs = {};
  const on = (ch) => (cb) => { (subs[ch] = subs[ch] || new Set()).add(cb); return () => subs[ch].delete(cb); };
  const TAB = new Set(['chat:event', 'chat:stderr', 'chat:exit', 'pty:data', 'pty:exit']);

  window.api = {
    isTest: false,
    mobile: true,
    chatStart: (o) => invoke('chat:start', [{ ...o, tabId: pre(o.tabId) }]),
    chatSend: (t, obj) => invoke('chat:send', [pre(t), obj]),
    chatStop: (t) => invoke('chat:stop', [pre(t)]),
    onChatEvent: on('chat:event'), onChatStderr: on('chat:stderr'), onChatExit: on('chat:exit'),
    ptyStart: (o) => invoke('pty:start', [{ ...o, tabId: pre(o.tabId) }]),
    ptyWrite: (t, d) => sendMsg('pty:write', [pre(t), d]),
    ptyResize: (t, c, r) => sendMsg('pty:resize', [pre(t), c, r]),
    ptyKill: (t) => invoke('pty:kill', [pre(t)]),
    onPtyData: on('pty:data'), onPtyExit: on('pty:exit'),
    sessionsList: I('sessions:list'), sessionsSearch: I('sessions:search'), sessionsLoad: I('sessions:load'), sessionsDelete: I('sessions:delete'),
    getConfig: I('config:get'), setConfig: I('config:set'),
    addRecent: I('recents:add'), removeRecent: I('recents:remove'),
    pickFolder: I('dialog:folder'),
    newSession: I('session:new'), cleanupSession: I('session:cleanup'),
    newEphemeral: I('ephemeral:new'), trackEphemeral: I('ephemeral:track'), destroyEphemeral: I('ephemeral:destroy'),
    pickImages: () => pickPhotos(),
    localModels: I('local:list'), localLast: I('local:last'), localWarm: I('local:warm'), localRelease: I('local:release'), localHw: I('local:hw'),
    openUrl: (u) => { try { window.open(u, '_blank'); } catch {} },
    installComponent: I('setup:install'), openIaMa: I('ia:open'), legalRead: I('legal:read'),
    makeTitle: I('title:make'), saveTitle: I('title:save'),
    onSetupProgress: on('setup:progress'),
    firstRunStatus: I('firstrun:status'), hwRecommend: I('hw:recommend'), firstRun: I('firstrun:run'),
    onFirstRunProgress: on('firstrun:progress'),
    visionHas: I('vision:has'), visionDescribe: I('vision:describe'), readFile: I('file:read'),
    librarySearch: I('library:search'), libraryTags: I('library:tags'), libraryPull: I('library:pull'), libraryCancel: I('library:cancel'),
    onLibraryProgress: on('library:progress'),
    onEngine: on('local:engine'), onVisibility: on('app:visibility'),
    setTitlebar: () => {}, dirExists: I('fs:exists'),
    notify: () => {}, flash: () => {}, openPath: () => {},
    pathForFile: () => '',
    // fichier créé par l'IA → téléchargé sur le téléphone (lien à usage unique)
    downloadFile: async (file) => {
      const r = await post('/pont/lien', { path: file });
      if (!r.ok) throw new Error(r.error || 'Téléchargement impossible.');
      const a = document.createElement('a'); a.href = r.url; a.download = ''; document.body.appendChild(a); a.click(); a.remove();
    },
    onConfigChanged: on('config:changed'),
    onSessionsChanged: on('sessions:changed'),
    onSessionDeleted: on('session:deleted'),
    onChatLive: on('chat:live'),
    onCommand: on('app:command'), onHotkey: on('app:hotkey'),
  };

  // ---------- Bouton image : photothèque / appareil photo de l'iPhone ----------
  // Même résultat que dialog:images sur le PC : [{ name, mime, data (base64) }]
  function pickPhotos() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*'; input.multiple = true;
      input.style.cssText = 'position:fixed;left:-9999px;opacity:0';
      document.body.appendChild(input);
      let done = false;
      const finish = (v) => { if (done) return; done = true; input.remove(); window.removeEventListener('focus', onFocus); resolve(v); };
      input.onchange = async () => finish(await Promise.all([...input.files].map(fileToImage)));
      input.addEventListener('cancel', () => finish([]));
      // anciens iOS sans événement « cancel » : retour sur la page sans aucune photo choisie
      const onFocus = () => setTimeout(() => { if (!input.files || !input.files.length) finish([]); }, 1500);
      window.addEventListener('focus', onFocus);
      input.click(); // appelé pendant le toucher : obligatoire pour iOS
    });
  }
  const readB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
  async function fileToImage(f) {
    const name = f.name || 'photo.jpg';
    try {
      if (['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(f.type) && f.size < 6 * 1048576) return { name, mime: f.type, data: await readB64(f) };
      // HEIC (format des photos d'iPhone) ou très grande image : convertie en JPEG de 2048 px maximum
      const url = URL.createObjectURL(f);
      try {
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const k = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        return { name: name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.9).split(',')[1] };
      } finally { URL.revokeObjectURL(url); }
    } catch { return { name, error: 'format d’image non pris en charge' }; }
  }

  // ---------- Flux d'événements (reprise automatique après une coupure) ----------
  function listen() {
    const es = new EventSource(`/pont/events?c=${cid}`); // authentifié par le cookie protégé : la clé ne passe jamais dans l'adresse
    let lost = null;
    es.onopen = () => { clearTimeout(lost); banner(false); recheck(); }; // reconnexion (le PC a peut-être été relancé à jour)
    es.onerror = () => { clearTimeout(lost); lost = setTimeout(() => banner(true), 1500); }; // petite coupure : rien n'est affiché
    es.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      const [ch, ...args] = m;
      if (TAB.has(ch)) { if (typeof args[0] !== 'string' || !args[0].startsWith(P)) return; args[0] = args[0].slice(P.length); }
      (subs[ch] || []).forEach((cb) => { try { cb(...args); } catch (err) { console.error(err); } });
    };
  }
  function banner(show) {
    let b = document.getElementById('pont-banner');
    if (!b) {
      b = document.createElement('div'); b.id = 'pont-banner';
      b.innerHTML = '<i></i><span>Reconnexion au PC…</span>';
      document.body.appendChild(b);
    }
    b.classList.toggle('on', !!show);
  }

  // ---------- Écrans de connexion (plein écran, au-dessus de l'interface) ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function screen(html) {
    let el = document.getElementById('pont-ecran');
    if (!html) { if (el) el.remove(); return null; }
    if (!el) { el = document.createElement('div'); el.id = 'pont-ecran'; document.body.appendChild(el); }
    el.innerHTML = `<div class="pe-card"><img src="/assets/icon.png" alt="">${html}</div>`;
    return el;
  }
  const showConnecting = () => screen(`<h2>NyroxDebrid</h2><p class="pe-sub"><span class="pe-spin"></span>Connexion${NAME ? ` à « ${esc(NAME)} »` : ' à ton PC'}…</p>`);
  // PC injoignable : nouvel essai automatique toutes les 5 s (ou tout de suite au retour du réseau)
  function waitRetry() {
    return new Promise((resolve) => {
      const el = screen(`<h2>PC injoignable</h2>
        <p class="pe-sub">${NAME ? `« ${esc(NAME)} » ne répond pas.` : 'Ton PC ne répond pas.'} Vérifie que :</p>
        <ul class="pe-list"><li>le PC est allumé et NyroxDebrid est ouvert ;</li><li>l'accès iPhone est activé dans ses Paramètres ;</li><li>Tailscale est connecté sur l'iPhone et sur le PC.</li></ul>
        <button class="pe-btn">Réessayer</button><p class="pe-hint">Nouvel essai automatique…</p>`);
      let done = false;
      const go = () => { if (done) return; done = true; clearTimeout(t); window.removeEventListener('online', go); document.removeEventListener('visibilitychange', vis); showConnecting(); resolve(); };
      const vis = () => { if (!document.hidden) go(); };
      const t = setTimeout(go, 5000);
      el.querySelector('.pe-btn').onclick = go;
      window.addEventListener('online', go); document.addEventListener('visibilitychange', vis);
    });
  }
  async function getInfo() {
    for (;;) {
      try {
        const r = await fetch('/pont/info', { cache: 'no-store' });
        if (r.ok) { const j = await r.json(); if (j && j.pcId) return j; }
      } catch {}
      await waitRetry();
    }
  }
  async function pairWith(code) {
    const r = await fetch('/pont/appairer', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: String(code).trim(), name: /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : 'Appareil mobile' }) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) return j.error || 'Échec de l’appairage.';
    cle = j.key; localStorage.setItem(KEY, cle);
    return true;
  }
  // Appairage (une seule fois par PC) : code à 6 chiffres, ou lien / QR code contenant le code
  function showPair(note) {
    return new Promise((resolve) => {
      const el = screen(`<h2>Connecter cet iPhone</h2>
        <p class="pe-sub">à « ${esc(NAME)} »</p>${note ? `<p class="pe-warn">${note}</p>` : ''}
        <p class="pe-text">Sur ce PC : Paramètres → Compagnon iPhone → « Appairer un appareil ». Tape le code affiché, ou scanne le QR code.</p>
        <input class="pe-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000">
        <button class="pe-btn">Connecter</button><p class="pe-err"></p>
        <p class="pe-hint">À faire une seule fois : ensuite, cet iPhone se reconnecte tout seul, même à distance.</p>`);
      const input = el.querySelector('.pe-code'), err = el.querySelector('.pe-err');
      const go = async () => {
        err.textContent = '';
        try { const r = await pairWith(input.value); if (r === true) resolve(); else err.textContent = r; }
        catch { err.textContent = 'PC injoignable : NyroxDebrid est-il ouvert ?'; }
      };
      el.querySelector('.pe-btn').onclick = go;
      input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
      input.oninput = () => { if (input.value.trim().length === 6) go(); };
    });
  }
  // Le lien (ou l'app de l'écran d'accueil) visait un autre PC que celui qui répond à cette adresse
  function confirmOtherPc() {
    return new Promise((resolve) => {
      const el = screen(`<h2>Autre PC détecté</h2>
        <p class="pe-text">Cette adresse mène maintenant à « ${esc(NAME)} », qui n'est pas le PC de ce lien.
        Cela arrive quand l'adresse d'un PC change sur le réseau. Pour retrouver ton PC, utilise son adresse Tailscale.</p>
        <button class="pe-btn">Continuer avec « ${esc(NAME)} »</button><button class="pe-btn ghost">Réessayer</button>`);
      const [ok, again] = el.querySelectorAll('.pe-btn');
      ok.onclick = () => resolve(true);
      again.onclick = () => location.reload();
    });
  }

  // ---------- Même version que le PC ----------
  // La page connaît sa version (balise ajoutée par le PC). Si le PC en a une autre (mise à jour faite sur le PC),
  // la page se recharge pour charger la nouvelle interface — jamais pendant une réponse de l'IA.
  const PAGE = (() => { const m = document.querySelector('meta[name="nyrox-version"]'); return m ? { version: m.content, build: m.dataset.build } : null; })();
  const busy = () => { try { return typeof S !== 'undefined' && S.tabs.some(t => t.queued > 0 || t.waiting > 0 || t.starting); } catch { return false; } };
  async function checkVersion(info) {
    if (!PAGE || !info || !info.build || info.build === PAGE.build) { sessionStorage.removeItem('nyrox-maj'); return false; }
    // garde-fou : au plus 2 rechargements d'affilée (cache récalcitrant), puis on continue avec la page actuelle
    const tries = Number(sessionStorage.getItem('nyrox-maj') || 0);
    if (tries >= 2) return false;
    if (busy()) { setTimeout(() => recheck(), 5000); return false; }
    sessionStorage.setItem('nyrox-maj', String(tries + 1));
    screen(`<h2>Mise à jour</h2><p class="pe-sub"><span class="pe-spin"></span>NyroxDebrid ${esc(info.version || '')} : chargement de la nouvelle version…</p>`);
    setTimeout(() => location.reload(), 600);
    return true;
  }
  let lastCheck = 0;
  async function recheck() {
    if (Date.now() - lastCheck < 3000) return;
    lastCheck = Date.now();
    try { const r = await fetch('/pont/info', { cache: 'no-store' }); if (r.ok) await checkVersion(await r.json()); } catch {}
  }
  // retour sur l'app (iOS la garde en mémoire en arrière-plan) : nouvelle vérification
  document.addEventListener('visibilitychange', () => { if (!document.hidden && cle) recheck(); });

  async function boot() {
    showConnecting();
    const info = await getInfo();
    if (await checkVersion(info)) return; // version du PC plus récente : la page se recharge
    PC = info.pcId; NAME = info.name; KEY = `nyroxdebrid-cle:${PC}`;
    const legacy = localStorage.getItem('nyroxdebrid-cle'); // clé de la première version (avant l'identifiant du PC)
    if (legacy) { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, legacy); localStorage.removeItem('nyroxdebrid-cle'); }
    cle = localStorage.getItem(KEY) || '';
    const q = new URLSearchParams(location.search);
    const wanted = q.get('pc'), code = q.get('code');
    history.replaceState(null, '', `${location.pathname}?pc=${PC}`); // le code ne reste jamais dans l'adresse
    if (wanted && wanted !== PC) await confirmOtherPc();
    if (code && /^\d{6}$/.test(code)) { try { await pairWith(code); } catch {} }
    for (;;) {
      showConnecting();
      let r = null;
      try { r = await fetch('/pont/verifier', { method: 'POST', headers: headers(), body: '{}' }); } catch {}
      if (r && r.ok) {
        const j = await r.json();
        if (j.key) { cle = j.key; localStorage.setItem(KEY, cle); } // clé retrouvée grâce au cookie de secours
        ROLE = j.role === 'guest' ? 'guest' : 'owner';
        break;
      }
      if (r && r.status === 401) { localStorage.removeItem(KEY); cle = ''; await showPair(code ? 'Ce code a expiré ou a déjà servi.' : ''); continue; }
      await waitRetry();
    }
    if (ROLE === 'guest') guestMode();
    screen(null);
    listen();
    setReady();
  }

  // ---------- Mode invité : ce qui ne le concerne pas est masqué (les droits sont, eux, vérifiés par le PC) ----------
  function guestMode() {
    root.classList.add('guest');
    window.api.guest = true;
    // « Sans restriction » : retiré des listes (modèle des onglets et Paramètres)
    const tpl = document.getElementById('tpl-chat');
    if (tpl) tpl.content.querySelectorAll('option[value="bypassPermissions"]').forEach(o => o.remove());
    document.querySelectorAll('option[value="bypassPermissions"]').forEach(o => o.remove());
  }

  // ---------- Disposition téléphone (styles dans src/mobile.css) ----------
  function mobileLayout() {
    // bouton ☰ : ouvre la barre latérale par-dessus le chat
    const btn = document.createElement('button');
    btn.id = 'm-menu'; btn.title = 'Menu';
    btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    const bar = document.getElementById('titlebar');
    if (bar) bar.insertBefore(btn, bar.firstChild);
    // moniteur de performances : bouton déplacé en haut à droite, à côté du « + » (relaie celui de l'onglet actif)
    const perf = document.createElement('button');
    perf.id = 'm-perf'; perf.title = 'Performances de l’IA'; perf.disabled = true;
    perf.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M6.5 12l2.5-3 2.5 2 3-4 3 3"/></svg>';
    if (bar) bar.insertBefore(perf, bar.querySelector('.new-tab-wrap'));
    const activePerf = () => document.querySelector('.pane.active .perf-btn');
    perf.onclick = (e) => { e.stopPropagation(); const b = activePerf(); if (b && !b.disabled) b.click(); };
    let syncing = false;
    const syncPerf = () => { if (syncing) return; syncing = true; requestAnimationFrame(() => {
      syncing = false; const b = activePerf(); perf.disabled = !b || b.disabled; perf.classList.toggle('open', !!(b && b.classList.contains('open'))); }); };
    const ws = document.getElementById('workspace');
    if (ws) new MutationObserver(syncPerf).observe(ws, { subtree: true, attributes: true, attributeFilter: ['disabled', 'class'] });
    const backdrop = document.createElement('div');
    backdrop.id = 'm-backdrop';
    document.body.appendChild(backdrop);
    const close = () => root.classList.remove('m-side-open');
    btn.onclick = () => root.classList.toggle('m-side-open');
    backdrop.onclick = close;
    // un choix dans la barre latérale (conversation, projet, nouvelle conversation, paramètres) la referme
    const side = document.getElementById('sidebar');
    if (side) side.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('input, .search, .side-label')) return;
      if (t.closest('#history, #recents, .project-btn, .plus-btn, #btn-settings')) setTimeout(close, 120);
    });
    if (side) swipes(side, backdrop);
    // clavier de l'iPhone : la page suit la zone visible, la zone de saisie reste au-dessus du clavier
    const vv = window.visualViewport;
    if (vv) {
      const fit = () => { root.style.setProperty('--vvh', `${Math.round(vv.height)}px`); window.scrollTo(0, 0); };
      vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
    }
    if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) root.classList.add('standalone');
  }
  // Gestes : glisser depuis le bord gauche ouvre le menu, glisser vers la gauche le referme (le menu suit le doigt)
  function swipes(side, backdrop) {
    let g = null;
    const width = () => side.getBoundingClientRect().width || 300;
    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || document.getElementById('pont-ecran')) return;
      const t = e.touches[0], open = root.classList.contains('m-side-open');
      if (!open && t.clientX > 30) return; // fermé : seulement depuis le bord gauche
      if (open && !(side.contains(e.target) || e.target === backdrop)) return;
      g = { x: t.clientX, y: t.clientY, open, decided: false, drag: false, dx: 0, lastX: t.clientX, lastT: Date.now(), v: 0 };
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      if (!g) return;
      const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.decided) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        g.decided = true;
        g.drag = Math.abs(dx) > Math.abs(dy) * 1.2 && (g.open ? dx < 0 : dx > 0);
        if (!g.drag) { g = null; return; } // geste vertical : défilement normal
        root.classList.add('m-dragging');
      }
      e.preventDefault();
      const now = Date.now();
      g.v = (t.clientX - g.lastX) / Math.max(1, now - g.lastT); g.lastX = t.clientX; g.lastT = now; g.dx = dx;
      const w = width(), pos = g.open ? Math.min(0, dx) : Math.min(0, -w + dx);
      side.style.transform = `translateX(${pos}px)`;
      backdrop.style.opacity = String(Math.max(0, 1 + pos / w));
    }, { passive: false });
    const end = () => {
      if (!g) return;
      if (g.drag) {
        const w = width();
        const open = g.open ? !(g.dx < -w / 3 || g.v < -0.4) : (g.dx > w / 3 || g.v > 0.4);
        root.classList.remove('m-dragging');
        side.style.transform = ''; backdrop.style.opacity = '';
        root.classList.toggle('m-side-open', open);
      }
      g = null;
    };
    document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
  }

  root.classList.add('mobile');
  mobileLayout();
  boot();
})();
