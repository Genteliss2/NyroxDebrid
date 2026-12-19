// ---------- Compagnon iPhone : sert l'interface de NyroxDebrid sur le réseau local ----------
// Principe : l'interface (src/) est servie telle quelle au téléphone ; seul window.api change
// (pont-client.js) : chaque appel passe par HTTP au lieu de l'IPC d'Electron, et les événements
// arrivent par un flux SSE. Les gestionnaires ipcMain de main.js sont réutilisés sans copie.
// Sécurité : désactivé par défaut, appairage par code à 6 chiffres (5 min, 5 essais),
// puis clé secrète par appareil (seule son empreinte SHA-256 est enregistrée).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.env.NYROXDEBRID_PONT_PORT) || 47823; // autre port possible pour les tests
const TAB_CHANNELS = new Set(['chat:event', 'chat:stderr', 'chat:exit', 'pty:data', 'pty:exit']);
const NO_BROADCAST = new Set(['app:visibility', 'app:command']); // propres à la fenêtre du PC
const BLOCKED = new Set(['open-path', 'open-url', 'theme:titlebar', 'flash', 'notify']); // sans effet depuis le téléphone
const PC_ONLY = { // fenêtres Windows : réponse « annulé » pour le téléphone
  'dialog:folder': null, 'dialog:images': null,
  'ia:open': { ok: false, error: 'disponible seulement sur le PC' },
};
// Invité : seuls ces canaux sont permis (tout le reste est refusé, ou reçoit une réponse neutre ci-dessous)
const GUEST_ALLOWED = new Set(['chat:start', 'chat:send', 'chat:stop', 'sessions:list', 'sessions:search', 'sessions:load', 'sessions:delete',
  'config:get', 'config:set', 'session:new', 'session:cleanup', 'ephemeral:new', 'ephemeral:track', 'ephemeral:destroy',
  'local:list', 'local:last', 'local:warm', 'local:hw', 'legal:read', 'title:make', 'title:save', 'firstrun:status', 'hw:recommend',
  'vision:has', 'vision:describe', 'file:read', 'fs:exists', 'library:search', 'library:tags']);
const OWNER_ONLY = 'Réservé au propriétaire du PC.';
const GUEST_SOFT = { // réponses neutres (l'interface continue de fonctionner normalement)
  'recents:add': [], 'recents:remove': [], 'local:release': null, 'library:cancel': null, 'pty:kill': null,
  'firstrun:run': { ok: false, error: OWNER_ONLY }, 'setup:install': { ok: false, error: OWNER_ONLY },
  'library:pull': { ok: false, error: OWNER_ONLY }, 'pty:start': { ok: false, error: OWNER_ONLY }, 'ia:open': { ok: false, error: OWNER_ONLY },
};
const GUEST_NO_BROADCAST = new Set(['config:changed', 'mobile:changed']); // réglages du propriétaire
const STATIC = [/^\/src\/[\w.-]+$/, /^\/assets\/[\w.-]+$/,
  /^\/node_modules\/(marked|dompurify|@xterm|@highlightjs)\/[\w./@-]+$/];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const MAX_BODY = 60 * 1024 * 1024; // images jointes en base64
const CLIENT_TTL = 10 * 60 * 1000; // appareil silencieux depuis 10 min : ses conversations sont arrêtées

const handlers = new Map(), listeners = new Map();
const clients = new Map(); // id -> { res, queue, seq, tabs:Set, seen }
let opts = null, server = null, pairing = null, sweepTimer = null;

// À appeler juste après require('electron'), avant toute déclaration de gestionnaire
// trusted(e) : vérifie que la requête vient bien de la page de l'application (les appels du téléphone, eux, sont
// authentifiés par sa clé et passent par handlers/listeners directement)
function capture(ipcMain, trusted = () => true) {
  const h = ipcMain.handle.bind(ipcMain), o = ipcMain.on.bind(ipcMain);
  ipcMain.handle = (ch, fn) => { handlers.set(ch, fn); return h(ch, (e, ...a) => trusted(e) ? fn(e, ...a) : Promise.reject(new Error('origine refusée'))); };
  ipcMain.on = (ch, fn) => { listeners.set(ch, fn); return o(ch, (e, ...a) => { if (trusted(e)) fn(e, ...a); }); };
}

const hash = (k) => crypto.createHash('sha256').update(String(k)).digest('hex');
const mobileCfg = () => opts.getConfig() || {};
// shortcut: partage invité désactivé (audit de sécurité) : appareils invités refusés partout ; à réactiver après passage en HTTPS et revue
const GUESTS_ENABLED = false;
const authorized = (k) => !!k && (mobileCfg().devices || []).some(d => d.hash === hash(k) && (GUESTS_ENABLED || roleOf(d) !== 'guest'));
// identifiant de l'appareil (ses conversations sont rangées à part sur le PC) ; anciens appareils : tiré de l'empreinte
const devId = (d) => d.id || d.hash.slice(0, 12);
const findByKey = (k) => (k && (mobileCfg().devices || []).find(x => x.hash === hash(k))) || null;
function deviceOf(k) { const d = findByKey(k); return d ? devId(d) : null; }
// rôle : « owner » (propriétaire, accès complet) ou « guest » (invité) ; anciens appareils sans rôle = propriétaire
const roleOf = (d) => (d && d.role === 'guest') ? 'guest' : 'owner';
const lastSeen = new Map(); // appareil -> date de dernière activité (en mémoire ; enregistrée à chaque ouverture de l'app)
// Identité du PC : chaque installation a son identifiant (liens et clés de l'iPhone propres à ce PC)
const pcId = () => mobileCfg().pcId || '';
const pcName = () => os.hostname();
const COOKIE = () => `nyrox_${pcId()}`;
function cookieKey(req) {
  const m = String(req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE() + '='));
  return m ? decodeURIComponent(m.slice(COOKIE().length + 1)) : '';
}

// ---------- Envoi des événements ----------
// Retourne true si l'événement appartient à un onglet du téléphone (à ne pas envoyer à la fenêtre du PC)
function route(channel, args) {
  if (TAB_CHANNELS.has(channel) && typeof args[0] === 'string' && args[0][0] === 'm') {
    const id = args[0].slice(1, args[0].indexOf(':'));
    const c = clients.get(id);
    if (c) push(c, channel, args);
    return true;
  }
  return false;
}
function broadcast(channel, args) {
  if (!server || TAB_CHANNELS.has(channel) || NO_BROADCAST.has(channel)) return;
  for (const c of clients.values()) if (!(c.guest && GUEST_NO_BROADCAST.has(channel))) push(c, channel, args);
}
// Événement pour tous les appareils propriétaires (ils partagent les sessions du PC)
function toOwners(channel, args) { for (const c of clients.values()) if (!c.guest) push(c, channel, args); }
// Événement pour un seul appareil (ex. son historique a changé)
function toDevice(dev, channel, args) {
  for (const c of clients.values()) if (c.dev === dev) push(c, channel, args);
}
function push(c, channel, args) {
  const ev = { id: ++c.seq, data: JSON.stringify([channel, ...args]) };
  c.queue.push(ev);
  if (c.queue.length > 5000) c.queue.splice(0, c.queue.length - 5000); // reprise après une coupure (Last-Event-ID)
  if (c.res) c.res.write(`id: ${ev.id}\ndata: ${ev.data}\n\n`);
}

// ---------- Serveur ----------
function init(o) {
  opts = o;
  if (!pcId()) opts.setConfig({ ...mobileCfg(), pcId: crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').toLowerCase() });
}
// ---------- Accès sécurisé par Tailscale (HTTPS) ----------
// Le serveur n'écoute que sur ce PC (127.0.0.1) ; « tailscale serve » le publie en HTTPS sur le réseau privé Tailscale
// de l'utilisateur, avec un vrai certificat (https://<pc>.<réseau>.ts.net) : chiffré de bout en bout, sans alerte sur l'iPhone.
// Erreurs connues (code) : absent (Tailscale non installé), off (déconnecté), https (certificats HTTPS non activés), serve.
const { execFile } = require('child_process');
const TS_EXE = () => [path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Tailscale', 'tailscale.exe')].find(f => fs.existsSync(f)) || 'tailscale';
const ts = (args) => new Promise((res) => execFile(TS_EXE(), args, { windowsHide: true, timeout: 20000 }, (e, so, se) => res({ ok: !e, so: String(so || ''), out: `${so || ''}${se || ''}`, missing: !!(e && e.code === 'ENOENT') })));
let tsUrl = null, tsError = null;
async function tailscaleUp() {
  const st = await ts(['status', '--json']);
  if (st.missing) throw Object.assign(new Error('Tailscale n’est pas installé sur ce PC.'), { code: 'absent' });
  let j = {}; try { j = JSON.parse(st.so); } catch {}
  if (j.BackendState !== 'Running') throw Object.assign(new Error('Tailscale n’est pas connecté sur ce PC.'), { code: 'off' });
  const dns = String((j.Self && j.Self.DNSName) || '').replace(/\.$/, '');
  if (!dns || !(j.CertDomains || []).length) throw Object.assign(new Error('Les certificats HTTPS ne sont pas activés sur ton réseau Tailscale.'), { code: 'https' });
  const r = await ts(['serve', '--bg', '--https=443', `http://127.0.0.1:${PORT}`]);
  if (!r.ok) throw Object.assign(new Error('Tailscale n’a pas pu publier NyroxDebrid : ' + r.out.trim().split(/\r?\n/).slice(-2).join(' ')), { code: 'serve' });
  return `https://${dns}`;
}
const tailscaleDown = () => ts(['serve', '--https=443', 'off']);
// État de Tailscale pour la fenêtre « Prérequis » (lecture seule)
async function tailscaleInfo() {
  const st = await ts(['status', '--json']);
  if (st.missing) return { installed: false };
  let j = {}; try { j = JSON.parse(st.so); } catch {}
  const phones = Object.values(j.Peer || {}).filter(p => /ios|android/i.test(p.OS || ''));
  return { installed: true, connected: j.BackendState === 'Running', https: !!(j.CertDomains || []).length, phone: phones.length > 0, phoneOnline: phones.some(p => p.Online) };
}
function start(o) {
  if (o) opts = o;
  if (server) return Promise.resolve(status());
  return new Promise((resolve) => {
    server = http.createServer((req, res) => handle(req, res).catch((e) => {
      if (!res.headersSent) json(res, 500, { ok: false, error: e.message });
    }));
    server.on('error', (e) => { console.error('pont-mobile', e.message); server = null; resolve({ ...status(), error: e.message }); });
    server.listen(PORT, '127.0.0.1', async () => {
      try { tsUrl = await tailscaleUp(); tsError = null; resolve(status()); }
      catch (e) { tsError = { code: e.code || 'serve', message: e.message }; stop(); resolve(status()); }
    });
    sweepTimer = setInterval(sweep, 60 * 1000);
  });
}
function stop() {
  if (sweepTimer) clearInterval(sweepTimer), sweepTimer = null;
  for (const id of [...clients.keys()]) dropClient(id);
  if (server) { try { server.close(); server.closeAllConnections(); } catch {} server = null; }
  if (tsUrl) { tailscaleDown(); tsUrl = null; } // retire la publication HTTPS (seulement la nôtre, port 443)
  pairing = null;
}
function sweep() {
  const now = Date.now();
  for (const [id, c] of clients) if (!c.res && now - c.seen > CLIENT_TTL) dropClient(id);
}
function dropClient(id) {
  const c = clients.get(id);
  if (!c) return;
  clients.delete(id);
  try { c.res && c.res.end(); } catch {}
  for (const t of c.tabs) {
    try { handlers.get('chat:stop')?.({ mobile: true }, t); } catch {}
    try { handlers.get('pty:kill')?.({ mobile: true }, t); } catch {}
  }
}

function status() {
  return { running: !!server && !!tsUrl, port: PORT, remote: server ? tsUrl : null, tsError,
    devices: (mobileCfg().devices || []).map(d => ({ id: devId(d), name: d.name, role: roleOf(d), date: d.date,
      last: lastSeen.get(devId(d)) || d.last || null, online: [...clients.values()].some(c => c.res && c.dev === devId(d)) })),
    connected: [...clients.values()].filter(c => c.res).length };
}
// Code d'appairage + liens (avec le code : ouverture = appairage automatique) + QR codes
function newCode(role = 'guest') {
  pairing = { code: String(crypto.randomInt(0, 1e6)).padStart(6, '0'), until: Date.now() + 5 * 60 * 1000, tries: 0, role: role === 'owner' ? 'owner' : 'guest' };
  const st = status();
  const link = (base) => base ? `${base}/src/index.html?pc=${pcId()}&code=${pairing.code}` : null;
  const links = { remote: link(st.remote) };
  const qr = {};
  for (const [k, v] of Object.entries(links)) if (v) qr[k] = qrDataUrl(v);
  return { code: pairing.code, until: pairing.until, links, qr, pcName: pcName(), role: pairing.role };
}
function qrDataUrl(text) {
  try { const q = require('qrcode-generator')(0, 'M'); q.addData(text); q.make(); return q.createDataURL(5, 2); }
  catch { return null; }
}
function removeDevice(id) {
  const m = mobileCfg();
  opts.setConfig({ ...m, devices: (m.devices || []).filter(d => devId(d) !== id) });
  for (const [cid, c] of [...clients]) if (c.dev === id) dropClient(cid);
}
function setRole(id, role) {
  if (role === 'guest' && !GUESTS_ENABLED) return;
  const m = mobileCfg();
  opts.setConfig({ ...m, devices: (m.devices || []).map(d => devId(d) === id ? { ...d, role: role === 'guest' ? 'guest' : 'owner' } : d) });
  for (const [cid, c] of [...clients]) if (c.dev === id) dropClient(cid); // reconnexion avec ses nouveaux droits
}
function forgetDevices() {
  opts.setConfig({ ...mobileCfg(), devices: [] });
  for (const id of [...clients.keys()]) dropClient(id);
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj === undefined ? null : obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const parts = [];
    req.on('data', (d) => { size += d.length; if (size > MAX_BODY) { reject(new Error('trop volumineux')); req.destroy(); } else parts.push(d); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch { reject(new Error('JSON invalide')); } });
    req.on('error', reject);
  });
}
// Préfixe des onglets du téléphone : « m<appareil>:<onglet> » (évite toute collision avec les onglets du PC)
function trackTab(cid, ch, args) {
  const c = clients.get(cid);
  if (!c) return;
  const t = (ch === 'chat:start' || ch === 'pty:start') ? args[0]?.tabId : null;
  if (typeof t === 'string' && t.startsWith(`m${cid}:`)) c.tabs.add(t);
}
const ownsTabs = (cid, ch, args) => {
  // un téléphone ne peut agir que sur ses propres onglets
  const needs = { 'chat:start': args[0]?.tabId, 'pty:start': args[0]?.tabId, 'chat:send': args[0], 'chat:stop': args[0],
    'pty:kill': args[0], 'pty:write': args[0], 'pty:resize': args[0] };
  return !(ch in needs) || (typeof needs[ch] === 'string' && needs[ch].startsWith(`m${cid}:`));
};

// Le serveur n'écoute que sur 127.0.0.1 (tailscale serve relaie) : défense supplémentaire, toute autre adresse est refusée
const LOCAL_ADDR = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)|^(::1$|fe[89ab][0-9a-f]:|f[cd][0-9a-f]{2}:)/i;
const isLocal = (a) => LOCAL_ADDR.test(String(a || '').replace(/^::ffff:/i, ''));
async function handle(req, res) {
  if (!isLocal(req.socket.remoteAddress)) { res.writeHead(403); return res.end(); }
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  if (req.method === 'GET') {
    if (p === '/' || p === '/index.html') { res.writeHead(302, { Location: '/src/index.html' + url.search }); return res.end(); }
    if (p === '/pont/info') return json(res, 200, { app: 'NyroxDebrid', pcId: pcId(), name: pcName(), ...uiVersion() });
    if (p.startsWith('/pont/fichier/')) return serveDownload(res, p.split('/')[3] || '');
    if (p === '/manifest.webmanifest') return manifest(res);
    if (p === '/pont/events') return events(req, res, url);
    if (p === '/pont-client.js') return serveFile(res, path.join(opts.root, 'pont-client.js'));
    if (STATIC.some(r => r.test(p)) && !p.includes('..')) {
      const file = path.join(opts.root, ...p.split('/').filter(Boolean));
      if (p === '/src/index.html') return serveIndex(res, file);
      return serveFile(res, file);
    }
    return json(res, 404, { ok: false, error: 'introuvable' });
  }
  if (req.method !== 'POST') return json(res, 405, { ok: false });
  if ((req.headers['content-type'] || '').split(';')[0] !== 'application/json') return json(res, 415, { ok: false });
  const body = await readBody(req);

  if (p === '/pont/appairer') {
    const ok = pairing && Date.now() < pairing.until && String(body.code || '') === pairing.code;
    if (!ok) {
      if (pairing && ++pairing.tries >= 5) pairing = null; // trop d'essais : nouveau code nécessaire
      return json(res, 403, { ok: false, error: pairing ? 'Code incorrect.' : 'Code expiré : affiche un nouveau code sur le PC.' });
    }
    const role = pairing.role || 'guest';
    if (role === 'guest' && !GUESTS_ENABLED) { pairing = null; return json(res, 403, { ok: false, error: 'Le partage invité est désactivé sur ce PC.' }); }
    pairing = null;
    const key = crypto.randomBytes(32).toString('base64url');
    const name = String(body.name || 'iPhone').slice(0, 40);
    const m = mobileCfg();
    opts.setConfig({ ...m, devices: [...(m.devices || []), { id: crypto.randomBytes(6).toString('hex'), name, role, hash: hash(key), date: new Date().toISOString() }] });
    opts.onPaired?.(name, role);
    setKeyCookie(res, key);
    return json(res, 200, { ok: true, key, pcId: pcId(), name: pcName(), role });
  }

  // Vérification au lancement de l'interface : la clé de l'iPhone (ou, si iOS l'a effacée, le cookie de secours)
  if (p === '/pont/verifier') {
    const header = req.headers['x-nyrox-cle'];
    const key = authorized(header) ? header : authorized(cookieKey(req)) ? cookieKey(req) : null;
    if (!key) return json(res, 401, { ok: false, error: 'Cet appareil n’est plus autorisé sur ce PC.' });
    setKeyCookie(res, key); // prolonge le cookie de secours
    const d = findByKey(key);
    if (d) { const m = mobileCfg(); lastSeen.set(devId(d), new Date().toISOString());
      opts.setConfig({ ...m, devices: (m.devices || []).map(x => x === d ? { ...x, last: lastSeen.get(devId(d)) } : x) }); }
    return json(res, 200, { ok: true, pcId: pcId(), name: pcName(), role: roleOf(d), key: key === header ? undefined : key });
  }

  if (req.headers['x-nyrox-pc'] && req.headers['x-nyrox-pc'] !== pcId()) return json(res, 409, { ok: false, error: 'autre PC' });
  if (!authorized(req.headers['x-nyrox-cle'])) return json(res, 401, { ok: false, error: 'non autorisé' });
  const dv = findByKey(req.headers['x-nyrox-cle']);
  const ev = { mobile: true, device: devId(dv), guest: roleOf(dv) === 'guest', deviceName: dv.name, client: clientInfo(req) }; // le PC sait quel appareil appelle, et avec quels droits
  lastSeen.set(devId(dv), new Date().toISOString());
  if (p === '/pont/lien') return downloadLink(res, ev, body);
  const cid = String(req.headers['x-nyrox-appareil'] || '');
  const ch = String(body.ch || ''), args = Array.isArray(body.args) ? body.args : [];
  if (ch.startsWith('mobile:') || !ownsTabs(cid, ch, args)) return json(res, 403, { ok: false, error: 'interdit' });
  const c = clients.get(cid); if (c) c.seen = Date.now();

  if (p === '/pont/invoke') {
    if (ch in PC_ONLY) return json(res, 200, { ok: true, result: PC_ONLY[ch] });
    if (ev.guest) {
      if (ch in GUEST_SOFT) return json(res, 200, { ok: true, result: GUEST_SOFT[ch] });
      if (!GUEST_ALLOWED.has(ch)) return json(res, 403, { ok: false, error: OWNER_ONLY });
      const bad = guestArgs(ev, ch, args);
      if (bad !== undefined) return json(res, 200, { ok: true, result: bad });
    }
    const fn = handlers.get(ch);
    if (!fn) return json(res, 404, { ok: false, error: `canal inconnu : ${ch}` });
    trackTab(cid, ch, args);
    try { return json(res, 200, { ok: true, result: await fn(ev, ...args) }); }
    catch (e) { return json(res, 200, { ok: false, error: e.message }); }
  }
  if (p === '/pont/send') {
    if (!BLOCKED.has(ch) && !ev.guest) { const fn = listeners.get(ch); if (fn) try { fn(ev, ...args); } catch {} } // invité : aucun (terminal…)
    return json(res, 200, { ok: true });
  }
  return json(res, 404, { ok: false });
}

// authentifié par le cookie HttpOnly (posé à l'appairage et à chaque vérification) : la clé n'apparaît jamais dans l'adresse
function events(req, res, url) {
  const ck = cookieKey(req);
  if (!authorized(ck)) return json(res, 401, { ok: false });
  const cid = String(url.searchParams.get('c') || '');
  if (!/^[a-z0-9]{6,16}$/.test(cid)) return json(res, 400, { ok: false });
  let c = clients.get(cid);
  const dk = findByKey(ck);
  if (!c) clients.set(cid, c = { res: null, queue: [], seq: 0, tabs: new Set(), seen: Date.now(), dev: devId(dk), guest: roleOf(dk) === 'guest' });
  if (c.res) try { c.res.end(); } catch {}
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
  res.write('retry: 1500\n\n');
  const last = Number(req.headers['last-event-id'] || 0);
  for (const ev of c.queue) if (ev.id > last) res.write(`id: ${ev.id}\ndata: ${ev.data}\n\n`);
  c.res = res; c.seen = Date.now();
  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch {} }, 20000);
  req.on('close', () => { clearInterval(ping); if (c.res === res) { c.res = null; c.seen = Date.now(); } });
}

// Caractéristiques envoyées par le téléphone (en-tête X-Nyrox-Client) : texte court, champs connus seulement
function clientInfo(req) {
  try {
    const raw = decodeURIComponent(String(req.headers['x-nyrox-client'] || '')).slice(0, 600);
    const o = JSON.parse(raw || '{}'), str = (v) => String(v == null ? '' : v).replace(/[^\w .:\/+-]/g, '').slice(0, 40);
    return { type: str(o.type), os: str(o.os), screen: str(o.screen), dpr: Number(o.dpr) || 0, standalone: !!o.standalone,
      lang: str(o.lang), tz: str(o.tz), host: str(o.host) };
  } catch { return null; }
}
const inBox = (ev, p) => { try { return require('./moteur.js').insideDir(String(p || ''), opts.sandboxOf(ev.device)); } catch { return false; } };
// undefined = appel permis ; sinon réponse neutre renvoyée à la place
function guestArgs(ev, ch, args) {
  if (ch === 'file:read' && !inBox(ev, args[0])) return { ok: false, error: 'Fichier hors de ton dossier.' };
  if (ch === 'fs:exists' && !inBox(ev, args[0])) return false;
  if (ch === 'chat:send') {
    const o = args[1] || {}, r = o.request || {};
    if (r.subtype === 'set_permission_mode' && r.mode === 'bypassPermissions') return false;
  }
  return undefined;
}
// ---------- Téléchargement d'un fichier vers le téléphone ----------
// Lien à usage unique, valable 2 minutes. Invité : seulement les fichiers de son dossier.
const downloads = new Map(); // jeton -> { file, until }
async function downloadLink(res, ev, body) {
  const file = String(body.path || '');
  if (!path.isAbsolute(file)) return json(res, 400, { ok: false, error: 'chemin invalide' });
  if (ev.guest && !inBox(ev, file)) return json(res, 403, { ok: false, error: 'Fichier hors de ton dossier.' });
  try { const st = await fs.promises.stat(file); if (!st.isFile()) throw new Error(); } catch { return json(res, 404, { ok: false, error: 'Fichier introuvable.' }); }
  const token = crypto.randomBytes(18).toString('base64url');
  downloads.set(token, { file, until: Date.now() + 120000 });
  for (const [t, d] of downloads) if (d.until < Date.now()) downloads.delete(t);
  return json(res, 200, { ok: true, url: `/pont/fichier/${token}/${encodeURIComponent(path.basename(file))}` });
}
function serveDownload(res, token) {
  const d = downloads.get(token);
  downloads.delete(token);
  if (!d || d.until < Date.now()) return json(res, 410, { ok: false, error: 'Lien expiré.' });
  const name = path.basename(d.file), ext = path.extname(name).toLowerCase();
  res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}`, 'Cache-Control': 'no-store' });
  fs.createReadStream(d.file).on('error', () => res.end()).pipe(res);
}
function setKeyCookie(res, key) {
  res.setHeader('Set-Cookie', `${COOKIE()}=${encodeURIComponent(key)}; Max-Age=34560000; Path=/; HttpOnly; Secure; SameSite=Strict`);
}
// Web app (écran d'accueil de l'iPhone) : nom, icône, plein écran, ouverture sur ce PC
function manifest(res) {
  res.writeHead(200, { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify({
    id: `/nyroxdebrid-${pcId()}`, name: 'NyroxDebrid', short_name: 'NyroxDebrid', lang: 'fr',
    start_url: `/src/index.html?pc=${pcId()}`, scope: '/', display: 'standalone',
    background_color: '#000000', theme_color: '#000000',
    icons: [{ src: '/assets/icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
  }));
}
function serveFile(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) return json(res, 404, { ok: false, error: 'introuvable' });
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}
// index.html : pont-client.js est chargé avant tout autre script (il crée window.api)
// Version de l'interface servie au téléphone : numéro (package.json) + empreinte des fichiers de l'interface.
// Toute modification (même sans changer de numéro) donne une nouvelle empreinte : le téléphone se met à jour.
const UI_FILES = ['package.json', 'pont-client.js', 'src/index.html', 'src/i18n.js', 'src/app.js', 'src/styles.css', 'src/mobile.css'];
let uiCache = null;
function uiVersion() {
  const files = UI_FILES.map(f => path.join(opts.root, f));
  const stamp = files.map(f => { try { const st = fs.statSync(f); return st.size + ':' + st.mtimeMs; } catch { return '-'; } }).join('|');
  if (!uiCache || uiCache.stamp !== stamp) {
    const h = crypto.createHash('sha256');
    for (const f of files) { try { h.update(fs.readFileSync(f)); } catch {} }
    let number = '';
    try { const pj = JSON.parse(fs.readFileSync(files[0], 'utf8')); number = pj.displayVersion || pj.version || ''; } catch {}
    uiCache = { stamp, version: number, build: h.digest('hex').slice(0, 12) };
  }
  return { version: uiCache.version, build: uiCache.build };
}
function serveIndex(res, file) {
  fs.readFile(file, 'utf8', (err, html) => {
    if (err) return json(res, 404, { ok: false });
    const v = uiVersion();
    html = html.replace('<head>', `<head>\n  <meta name="nyrox-version" content="${v.version}" data-build="${v.build}">`);
    // web app de l'écran d'accueil : plein écran, icône, nom, barre d'état transparente
    html = html.replace('<head>', ['<head>',
      '  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">',
      '  <meta name="apple-mobile-web-app-capable" content="yes">',
      '  <meta name="mobile-web-app-capable" content="yes">',
      '  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
      '  <meta name="apple-mobile-web-app-title" content="NyroxDebrid">',
      '  <meta name="theme-color" content="#000000">',
      '  <link rel="manifest" href="/manifest.webmanifest">',
      '  <link rel="apple-touch-icon" href="/assets/icon.png">'].join('\n'))
      .replace('<link rel="stylesheet" href="styles.css">', '<link rel="stylesheet" href="styles.css">\n  <link rel="stylesheet" href="mobile.css">')
      .replace(/<script /,'<script src="/pont-client.js"></script>\n  <script ');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(html);
  });
}

module.exports = { capture, init, start, stop, tailscaleInfo, toOwners, route, broadcast, toDevice, removeDevice, setRole, status, newCode, forgetDevices, PORT };
