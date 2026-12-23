'use strict';
/* global marked, DOMPurify, hljs, Terminal, FitAddon */

// Mode test : enregistre l'intervalle entre images pendant les 2,5 premières secondes
if (window.api && window.api.isTest) {
  window.__frames = []; let last = performance.now();
  window.__slow = [];
  const rec = (t) => { const g = t - last; window.__frames.push(g); if (g > 24) window.__slow.push(Math.round(last) + '→' + Math.round(t)); last = t; if (t < 2500) requestAnimationFrame(rec); };
  requestAnimationFrame(rec);
}

// ======================================================================
// Utilitaires
// ======================================================================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function svg(name) { const t = document.createElement('template'); t.innerHTML = ICONS[name] || ICONS.dot; return t.content.firstChild; }
const basename = (p) => (p || '').replace(/[\\/]+$/, '').split(/[\\/]/).pop() || p;
const rid = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtTokens = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'k' : String(n);
const fmtCost = (c) => '$' + (c < 0.01 && c > 0 ? c.toFixed(4) : c.toFixed(2));
function relTime(ms) {
  const d = (Date.now() - ms) / 1000;
  if (d < 60) return "à l'instant";
  if (d < 3600) return `il y a ${Math.floor(d / 60)} min`;
  if (d < 86400) return `il y a ${Math.floor(d / 3600)} h`;
  if (d < 172800) return 'hier';
  return new Date(ms).toLocaleDateString(cfgVal('uiLang') === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: d > 31536000 ? 'numeric' : undefined });
}
function toast(msg, isErr) {
  const t = h('div', 'toast' + (isErr ? ' err' : ''), msg);
  $('#toasts').appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 4200);
}

const ICONS = {
  dot: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/></svg>',
  term: '<svg viewBox="0 0 24 24"><path d="M5 7l5 5-5 5M12 18h7"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3zM12 10v4M12 17.5v.01"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  bot: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><path d="M9 4h6v3H9zM7 5H5v15h14V5h-2M8 11h8M8 15h5"/></svg>',
  tool: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-2.5z"/></svg>',
  question: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.7-2.5 2-2.5 4M12 17.5v.01"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/></svg>',
  brain: '<svg viewBox="0 0 24 24"><path d="M12 5a3 3 0 00-5.6 1.5A3 3 0 004 11a3 3 0 001.5 5A3 3 0 0012 18zM12 5a3 3 0 015.6 1.5A3 3 0 0120 11a3 3 0 01-1.5 5A3 3 0 0112 18z"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v4h4M12 8v4l3 2"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/></svg>',
  brush: '<svg viewBox="0 0 24 24"><path d="M18.4 3.6a2 2 0 012.9 2.9l-8.6 8.6-2.9-2.9zM9.8 12.2l2 2c0 2.7-2 4.8-4.8 4.8H3.5c1.3-1 1.6-2.3 1.6-3.5 0-1.9 1.6-3.4 3.4-3.4z"/></svg>',
  incognito: '<svg viewBox="0 0 24 24"><path d="M3 11h18M5 11l1.5-5h11L19 11M8 15a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM16 15a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM10.5 17.5h3"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 2l2 7h7l-5.5 4 2 7L12 16l-5.5 4 2-7L3 9h7z"/></svg>',
  brain: '<svg viewBox="0 0 24 24"><path d="M9.5 3A3.5 3.5 0 006 6.5 3.5 3.5 0 003.5 10a3.5 3.5 0 001 6.2A3.5 3.5 0 008 21h1.5V3zM14.5 3A3.5 3.5 0 0118 6.5a3.5 3.5 0 012.5 3.5 3.5 3.5 0 01-1 6.2A3.5 3.5 0 0116 21h-1.5V3z"/></svg>',
};

const TOOL_META = {
  Bash: ['Commande', 'term'], PowerShell: ['PowerShell', 'term'], Read: ['Lecture', 'file'], Write: ['Écriture', 'file'],
  Edit: ['Modification', 'edit'], MultiEdit: ['Modifications', 'edit'], NotebookEdit: ['Notebook', 'edit'],
  Glob: ['Fichiers', 'search'], Grep: ['Recherche', 'search'], WebFetch: ['Page web', 'globe'], WebSearch: ['Recherche web', 'globe'],
  TodoWrite: ['Tâches', 'list'], Task: ['Sous-agent', 'bot'], Agent: ['Sous-agent', 'bot'], ExitPlanMode: ['Plan', 'plan'],
  AskUserQuestion: ['Question', 'question'], Skill: ['Skill', 'tool'], ToolSearch: ['Outils', 'search'],
  memoire_chercher: ['Mémoire', 'brain'], memoire_noter: ['Mémoriser', 'brain'], memoire_oublier: ['Oublier', 'brain'],
};
const MEM_LABEL = { erreur: 'Erreur à ne pas refaire', preference: 'Préférence', projet: 'Projet', savoir: 'Savoir' };
function toolMeta(name) {
  if (TOOL_META[name]) return TOOL_META[name];
  if (name && name.startsWith('mcp__')) { const p = name.split('__'); return [`${p[2] || name} · ${p[1]}`, 'tool']; }
  return [name, 'tool'];
}

// ---------- Chargement différé des bibliothèques lourdes ----------
const idle = (fn, timeout = 1500) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 60));
const scriptCache = {};
function loadScript(src) {
  if (!scriptCache[src]) scriptCache[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  return scriptCache[src];
}
const NM = '../node_modules/';
const loadHljs = () => loadScript(NM + '@highlightjs/cdn-assets/highlight.min.js');
const loadXterm = () => Promise.all([loadScript(NM + '@xterm/xterm/lib/xterm.js'), loadScript(NM + '@xterm/addon-fit/lib/addon-fit.js')]);

// Coloration du code : faite pendant les temps morts, bloc par bloc (aucun gel de l'interface)
const hlQueue = [];
let hlScheduled = false;
function queueHighlight(code) {
  hlQueue.push(code);
  if (hlScheduled) return;
  hlScheduled = true;
  loadHljs().then(() => idle(function work(deadline) {
    while (hlQueue.length && (!deadline || deadline.timeRemaining() > 4)) {
      const c = hlQueue.shift();
      if (!c.isConnected || c.dataset.hl) continue;
      c.dataset.hl = '1';
      const lang = (c.className.match(/language-([\w+#-]+)/) || [])[1] || '';
      try { if ((lang && hljs.getLanguage(lang)) || c.textContent.length < 20000) hljs.highlightElement(c); } catch {}
    }
    if (hlQueue.length) idle(work); else hlScheduled = false;
  })).catch(() => { hlScheduled = false; });
}

// ---------- Markdown ----------
marked.use({ gfm: true, breaks: true });
function renderMd(target, text, final) {
  target.innerHTML = DOMPurify.sanitize(marked.parse(text || ''));
  if (final) enhanceCode(target);
}
function enhanceCode(root) {
  for (const code of $$('pre > code', root)) {
    const pre = code.parentElement;
    if (pre.dataset.enh) continue;
    pre.dataset.enh = '1';
    const lang = (code.className.match(/language-([\w+#-]+)/) || [])[1] || '';
    queueHighlight(code);
    const head = h('div', 'code-head');
    head.appendChild(h('span', '', lang || 'code'));
    const btn = h('button', 'copy-btn');
    btn.append(svg('copy'), document.createTextNode('Copier'));
    btn.onclick = () => { navigator.clipboard.writeText(code.textContent); btn.lastChild.textContent = 'Copié !'; setTimeout(() => (btn.lastChild.textContent = 'Copier'), 1400); };
    head.appendChild(btn);
    pre.insertBefore(head, code);
  }
}

// ---------- Diff ligne à ligne ----------
function lineDiff(a, b) {
  const n = a.length, m = b.length;
  if (n * m > 250000) return [...a.map(t => ['del', t]), ...b.map(t => ['add', t])];
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push(['ctx', a[i]]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push(['del', a[i++]]);
    else out.push(['add', b[j++]]);
  }
  while (i < n) out.push(['del', a[i++]]);
  while (j < m) out.push(['add', b[j++]]);
  return out;
}
function diffEl(oldStr, newStr) {
  const box = h('div', 'diff');
  for (const [k, t] of lineDiff((oldStr || '').split('\n'), (newStr || '').split('\n'))) box.appendChild(h('div', k, t));
  return box;
}
function patchEl(hunks) {
  const box = h('div', 'diff');
  for (const hk of hunks) {
    box.appendChild(h('div', 'hunk', `@@ -${hk.oldStart},${hk.oldLines} +${hk.newStart},${hk.newLines} @@`));
    for (const l of hk.lines || []) box.appendChild(h('div', l[0] === '+' ? 'add' : l[0] === '-' ? 'del' : 'ctx', l.slice(1)));
  }
  return box;
}

// ======================================================================
// État global
// ======================================================================
const S = { cfg: null, cwd: null, tabs: [], active: null, history: [], deepHits: null, hotkey: null };
let tabSeq = 0;

// ======================================================================
// Projet / barre latérale
// ======================================================================
const isQuick = () => !!S.cwd && S.cwd === S.cfg.sessionsDir;

async function setProject(cwd, { openTab = true } = {}) {
  S.cwd = cwd;
  S.cfg.recents = await api.addRecent(cwd);
  $('#project-name').textContent = basename(cwd);
  $('#project-path').textContent = cwd;
  $('#project-path').title = cwd;
  renderRecents();
  S.deepHits = null; $('#hist-search').value = '';
  if (openTab) createTab({ type: 'chat', cwd });
  idle(loadHistory); // l'historique se charge après l'ouverture de l'onglet
}
// Mode « sessions rapides » : chaque nouveau chat reçoit son propre dossier créé automatiquement
async function setQuickMode({ openTab = true } = {}) {
  S.cwd = S.cfg.sessionsDir;
  $('#project-name').textContent = 'Sessions rapides';
  $('#project-path').textContent = S.cwd;
  $('#project-path').title = 'Un dossier est créé automatiquement pour chaque session :\n' + S.cwd;
  renderRecents();
  S.deepHits = null; $('#hist-search').value = '';
  if (openTab) await newTab('chat');
  idle(loadHistory);
}
// Ouvre un onglet dans le projet courant, ou dans un nouveau dossier de session rapide
async function newTab(type, { forceQuick = false } = {}) {
  if (forceQuick && !isQuick()) await setQuickMode({ openTab: false });
  if (!S.cwd) await setQuickMode({ openTab: false });
  const cwd = isQuick() ? await api.newSession() : S.cwd;
  return createTab({ type, cwd });
}
async function pickProject() {
  const p = await api.pickFolder();
  if (p) setProject(p);
}
function renderRecents() {
  const box = $('#recents'); box.innerHTML = '';
  const wbox = $('#welcome-recents'); wbox.innerHTML = '';
  const recents = (S.cfg.recents || []).filter(r => r !== S.cwd).slice(0, 6);
  if (!recents.length) box.appendChild(h('div', 'empty', 'Aucun projet récent'));
  for (const r of recents) {
    const mk = (withX) => {
      const it = h('div', 'item'); it.title = r;
      it.appendChild(svg('folder'));
      const main = h('div', 'i-main');
      main.append(h('div', 'i-title', basename(r)), h('div', 'i-sub ellipsis', r));
      it.appendChild(main);
      it.onclick = () => setProject(r);
      if (withX) {
        const x = h('button', 'i-x'); x.title = 'Retirer'; x.appendChild(svg('x'));
        x.onclick = async (e) => { e.stopPropagation(); S.cfg.recents = await api.removeRecent(r); renderRecents(); };
        it.appendChild(x);
      }
      return it;
    };
    box.appendChild(mk(true));
    wbox.appendChild(mk(false));
  }
}
async function loadHistory() {
  if (!S.cwd) return;
  if (api.isTest) (window.__marks = window.__marks || []).push('hist@' + Math.round(performance.now()));
  S.history = await api.sessionsList(S.cwd);
  renderHistory();
  if (api.isTest) window.__marks.push('hist-ok@' + Math.round(performance.now()));
  if (S.history.some(s => s.needsTitle)) setTimeout(autoTitleOld, S.booted ? 2000 : 30000);
}

// ---------- Noms des sessions (donnés par l'IA) ----------
// Dès le premier message, l'IA de l'onglet donne à la session un nom d'après son sujet.
async function nameSession(tab, text) {
  if (tab.ephemeral || !text.trim()) return;
  const r = await api.makeTitle({ text, local: tab.local || null });
  if (!r.ok || !S.tabs.includes(tab)) return;
  setTabTitle(tab, r.title);
  tab.titleEl.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: APPLE_EASE });
  for (let i = 0; i < 90 && !tab.sessionId; i++) await new Promise(res => setTimeout(res, 1000)); // id connu au premier « init »
  if (tab.sessionId) { await api.saveTitle(tab.sessionId, r.title); S.renamed = tab.sessionId; loadHistory(); }
}
// Anciennes sessions encore nommées par leur première phrase : renommées en arrière-plan, une à la fois.
let titling = false;
async function autoTitleOld() {
  if (titling) return;
  // IA utilisée : l'IA locale chargée par un onglet
  const localTab = S.tabs.find(t => t.local);
  const local = localTab ? localTab.local : null;
  if (!local) return;
  titling = true;
  try {
    for (const s of S.history.filter(x => x.needsTitle).slice(0, 15)) {
      if (S.tabs.some(t => t.queued > 0)) break; // l'IA travaille pour l'utilisateur : on reprendra plus tard
      const r = await api.makeTitle({ id: s.id, text: s.firstText, local });
      if (!r.ok) break;
      s.title = r.title; s.needsTitle = false; S.renamed = s.id;
      renderHistory();
    }
  } finally { titling = false; }
}
function renderHistory() {
  const box = $('#history'); box.innerHTML = '';
  const q = $('#hist-search').value.trim().toLowerCase();
  let items = S.history;
  if (S.deepHits) items = items.filter(s => S.deepHits.has(s.id));
  else if (q) items = items.filter(s => s.title.toLowerCase().includes(q));
  if (!items.length) { box.appendChild(h('div', 'empty', S.cwd ? 'Aucune session' : 'Choisissez un projet')); return; }
  const openIds = new Set(S.tabs.map(t => t.sessionId).filter(Boolean));
  for (const s of items) {
    const it = h('div', 'item' + (openIds.has(s.id) ? ' active' : '') + (s.pinned ? ' pinned' : '')); it.title = s.title;
    const main = h('div', 'i-main');
    if (s.pinned) { const pi = h('span', 'i-pin'); pi.appendChild(svg('pin')); it.appendChild(pi); }
    const ti = h('div', 'i-title', s.title);
    // nom tout juste donné par l'IA : apparition en fondu
    if (S.renamed === s.id) { S.renamed = null; ti.animate([{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: APPLE_EASE }); }
    main.append(ti, h('div', 'i-sub', relTime(s.mtime)));
    it.appendChild(main);
    const acts = h('div', 'i-actions');
    const pb = h('button', 'i-x' + (s.pinned ? ' i-pinned' : '')); pb.title = s.pinned ? 'Désépingler' : 'Épingler'; pb.appendChild(svg('pin'));
    pb.onclick = async (e) => { e.stopPropagation(); await api.sessionsPin(s.id, !s.pinned); loadHistory(); };
    const rb = h('button', 'i-x'); rb.title = 'Renommer'; rb.appendChild(svg('edit'));
    rb.onclick = (e) => { e.stopPropagation(); renameSession(s, ti); };
    ti.ondblclick = (e) => { e.stopPropagation(); renameSession(s, ti); };
    const tb = h('button', 'i-x'); tb.title = 'Ouvrir dans le terminal'; tb.appendChild(svg('term'));
    tb.onclick = (e) => { e.stopPropagation(); createTab({ type: 'term', cwd: s.cwd || S.cwd, resume: s.id, title: s.title, back: { cwd: s.cwd || S.cwd, sessionId: s.id, title: s.title } }); };
    const del = h('button', 'i-x i-del'); del.title = 'Supprimer définitivement cette session'; del.appendChild(svg('trash'));
    del.onclick = (e) => { e.stopPropagation(); deleteSession(s, del); };
    acts.append(pb, rb, tb, del);
    it.appendChild(acts);
    it.onclick = () => {
      const ex = S.tabs.find(t => t.sessionId === s.id);
      if (ex) return activate(ex);
      createTab({ type: 'chat', cwd: s.cwd || S.cwd, resume: s.id, title: s.title, replay: true });
    };
    box.appendChild(it);
  }
}

// Renommer une session : le nom devient un champ (Entrée = valider, Échap = annuler, champ vide = nom automatique)
function renameSession(s, ti) {
  if (ti.querySelector('input')) return;
  const inp = h('input', 'i-rename'); inp.value = s.title; inp.maxLength = 120; inp.spellcheck = false;
  ti.textContent = ''; ti.appendChild(inp);
  inp.focus(); inp.select();
  let done = false;
  const finish = async (save) => {
    if (done) return; done = true;
    const v = inp.value.replace(/\s+/g, ' ').trim();
    if (!save || v === s.title) { ti.textContent = s.title; return; }
    const r = await api.sessionsRename(s.id, v);
    if (r && r.ok && r.title) { for (const t of S.tabs) if (t.sessionId === s.id) setTabTitle(t, r.title); S.renamed = s.id; }
    loadHistory();
  };
  inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); };
  inp.onclick = (e) => e.stopPropagation();
  inp.ondblclick = (e) => e.stopPropagation();
  inp.onblur = () => finish(true);
}

// Corbeille : 1er clic = armer (rouge), 2e clic dans les 3 s = suppression définitive
async function deleteSession(s, btn) {
  if (!btn.classList.contains('confirm')) {
    btn.classList.add('confirm'); btn.title = 'Cliquez à nouveau pour confirmer la suppression';
    btn.closest('.item').classList.add('deleting');
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.classList.remove('confirm'); btn.title = 'Supprimer définitivement cette session'; btn.closest('.item')?.classList.remove('deleting'); }, 3000);
    return;
  }
  clearTimeout(btn._t);
  const item = btn.closest('.item');
  item.classList.add('removing');
  const open = S.tabs.filter(t => t.sessionId === s.id);
  for (const t of open) closeTab(t);
  if (open.length) await new Promise(r => setTimeout(r, 900)); // laisse le moteur se terminer
  const r = await api.sessionsDelete(s.cwd || S.cwd, s.id);
  if (r.ok) toast(`Session « ${s.title.slice(0, 40)} » supprimée${r.folderRemoved ? ' (avec son dossier)' : ''}.`);
  else toast(`Suppression incomplète : ${r.error || r.errors.join(', ')}`, true);
  setTimeout(loadHistory, 250);
}

// ======================================================================
// Onglets
// ======================================================================
async function newEphemeralTab() {
  const cwd = await api.newEphemeral();
  return createTab({ type: 'chat', cwd, ephemeral: true });
}

function createTab({ type, cwd, resume = null, title = null, replay = false, ephemeral = false, local = null, back = null }) {
  if (!cwd) { newTab(type); return; }
  const id = 't' + (++tabSeq);
  const tab = {
    id, type, cwd, sessionId: resume, ephemeral, local, back, prevTab: S.active,
    title: title || (ephemeral ? 'Session éphémère' : type === 'term' ? 'Terminal' : 'Nouveau chat'),
    model: S.cfg.model || 'default', mode: (S.cfg.permissionMode === 'bypassPermissions' ? 'acceptEdits' : S.cfg.permissionMode) || 'auto', modelName: null,
    alive: false, queued: 0, waiting: 0, cost: 0, ctx: 0, group: null, cur: null,
    streamed: new Set(), tools: new Map(), atts: [], commands: [], stick: true, stderr: '', started: false,
  };
  // bouton d'onglet
  const tb = h('div', 'tab'); tab.tabEl = tb;
  const ic = svg(ephemeral ? 'incognito' : type === 'term' ? 'term' : 'chat'); ic.classList.add('t-icon');
  if (ephemeral) tb.classList.add('ephemeral');
  tab.titleEl = h('span', 't-title', tab.title);
  const busy = h('i', 't-busy');
  const close = h('button', 't-close'); close.title = 'Fermer (Ctrl+W)'; close.appendChild(svg('x'));
  close.onclick = (e) => { e.stopPropagation(); closeTab(tab); };
  tb.append(ic, tab.titleEl, busy, close);
  tb.onclick = () => activate(tab);
  tb.onauxclick = (e) => { if (e.button === 1) closeTab(tab); };
  tb.title = cwd;
  $('#tabs').appendChild(tb);

  const tpl = $(type === 'term' ? '#tpl-term' : '#tpl-chat').content.firstElementChild.cloneNode(true);
  tab.pane = tpl;
  if (ephemeral) tpl.classList.add('ephemeral');
  $('#workspace').appendChild(tpl);
  S.tabs.push(tab);
  $('#welcome').classList.add('hidden');
  activate(tab);
  if (type === 'term') setupTerm(tab); else setupChat(tab, replay);
  renderHistory();
  return tab;
}
// ---------- Animations à la Apple ----------
const APPLE_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const reducedMotion = () => !!(S.cfg && S.cfg.reduceMotion) || matchMedia('(prefers-reduced-motion: reduce)').matches;
function originFrom(el, fromEl) {
  const box = el.getBoundingClientRect(), r = fromEl.getBoundingClientRect();
  return `${r.left + r.width / 2 - box.left}px ${r.top + r.height / 2 - box.top}px`;
}

// ---------- Mentions légales et contrat de licence (Paramètres → Informations) ----------
async function showLegal(which) {
  const r = await api.legalRead(which);
  const back = h('div', 'bp-back');
  const card = h('div', 'bp-card legal-card'); card.setAttribute('role', 'dialog');
  const head = h('div', 'bp-head'); head.append(h('h3', '', which === 'licence' ? 'Contrat de licence' : 'Mentions légales et licences'));
  const body = h('pre', 'legal-text', r.ok ? r.text : `Fichier introuvable : ${r.error}`);
  const close = h('button', 'bp-cancel', 'Fermer');
  const actions = h('div', 'bp-actions'); actions.append(close);
  card.append(head, body, actions); back.appendChild(card); document.body.appendChild(back);
  const done = () => { document.removeEventListener('keydown', onKey, true); back.remove(); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(); } };
  document.addEventListener('keydown', onKey, true);
  close.onclick = done; back.onclick = (e) => { if (e.target === back) done(); };
  close.focus();
}
$('#btn-legal').onclick = () => showLegal('mentions');
$('#btn-eula').onclick = () => showLegal('licence');

// ---------- Listes de choix (remplacent l'apparence Windows des <select>) ----------
// Le <select> d'origine reste la source de vérité (value, onchange, options masquées ou désactivées) :
// seul son affichage est remplacé par un bouton + un menu animé (surbrillance qui glisse, coche, descriptions).
const SELECT_DESC = {
  default: 'IA choisie automatiquement',
  manual: 'L’IA demande avant chaque action', acceptEdits: 'Modifie les fichiers sans demander', plan: 'Propose un plan, ne modifie rien',
  auto: 'Les actions sûres passent seules', bypassPermissions: 'Aucune confirmation : à utiliser avec prudence',
};
const SELECT_VALUE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const CSEL = { open: null }; // menu ouvert : { sel, btn, menu, items, hl, active }
function enhanceSelect(sel) {
  if (sel.csel) return sel.csel;
  const btn = h('button', 'csel' + (sel.classList.contains('st-select') ? ' st' : ''));
  btn.type = 'button';
  const label = h('span', 'csel-label');
  btn.append(label);
  btn.insertAdjacentHTML('beforeend', '<svg class="csel-chev" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>');
  sel.classList.add('csel-native'); sel.tabIndex = -1;
  sel.after(btn);
  const refresh = () => {
    const o = sel.selectedOptions[0];
    label.textContent = o ? o.textContent : '';
    btn.title = sel.title || '';
    btn.classList.toggle('warn', sel.value === 'bypassPermissions');
  };
  // une valeur posée par le code (sel.value = …) met aussi le bouton à jour
  Object.defineProperty(sel, 'value', { configurable: true, get() { return SELECT_VALUE.get.call(sel); }, set(v) { SELECT_VALUE.set.call(sel, v); refresh(); } });
  sel.addEventListener('change', refresh);
  btn.onclick = (e) => { e.stopPropagation(); if (CSEL.open && CSEL.open.sel === sel) closeSelectMenu(); else openSelectMenu(sel, btn); };
  btn.onkeydown = (e) => { if (!CSEL.open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openSelectMenu(sel, btn); } };
  sel.csel = { btn, refresh };
  refresh();
  return sel.csel;
}
function openSelectMenu(sel, btn) {
  closeSelectMenu(true);
  const menu = h('div', 'csel-menu');
  const hl = h('div', 'csel-hl');
  menu.append(hl);
  const items = [];
  for (const o of sel.options) {
    if (o.hidden) continue;
    const it = h('div', 'csel-item');
    if (o.disabled) it.classList.add('disabled');
    if (o.value === sel.value) it.classList.add('on');
    if (o.value === 'bypassPermissions') it.classList.add('warn');
    const txt = h('div', 'csel-txt');
    txt.append(h('span', 'csel-name', o.textContent));
    const d = o.dataset.desc || SELECT_DESC[o.value];
    if (d && !sel.classList.contains('st-select')) txt.append(h('small', '', d));
    it.append(txt);
    it.insertAdjacentHTML('beforeend', '<svg class="csel-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>');
    it.dataset.value = o.value;
    it.onmousemove = () => setSelectActive(items.indexOf(it));
    it.onclick = (e) => { e.stopPropagation(); if (!o.disabled) chooseSelect(o.value); };
    items.push(it); menu.append(it);
  }
  document.body.append(menu);
  // position : sous le bouton, ou au-dessus s'il n'y a pas la place ; jamais hors de la fenêtre
  const r = btn.getBoundingClientRect(), fieldR = (btn.closest('.field') || btn).getBoundingClientRect();
  menu.style.minWidth = Math.max(fieldR.width, 200) + 'px';
  const mh = menu.offsetHeight, mw = menu.offsetWidth;
  const below = window.innerHeight - r.bottom - 10 >= mh || r.top < mh + 10;
  const top = below ? fieldR.bottom + 6 : fieldR.top - mh - 6;
  const left = Math.min(Math.max(8, fieldR.left), window.innerWidth - mw - 8);
  menu.style.top = Math.max(8, top) + 'px'; menu.style.left = left + 'px';
  menu.style.transformOrigin = `${r.left + r.width / 2 - left}px ${below ? '0' : mh + 'px'}`;
  btn.classList.add('open');
  CSEL.open = { sel, btn, menu, items, hl, active: -1 };
  const cur = Math.max(0, items.findIndex(i => i.classList.contains('on')));
  setSelectActive(cur, true);
  if (!reducedMotion()) {
    menu.animate([{ opacity: 0, transform: `translateY(${below ? -6 : 6}px) scale(.94)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: APPLE_EASE });
    items.forEach((it, i) => it.animate([{ opacity: 0, transform: `translateY(${below ? -4 : 4}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 25 + i * 22, easing: APPLE_EASE, fill: 'backwards' }));
  }
}
// surbrillance qui glisse d'une option à l'autre
function setSelectActive(i, instant) {
  const o = CSEL.open;
  if (!o || i < 0 || i >= o.items.length || i === o.active) return;
  o.active = i;
  const it = o.items[i];
  o.items.forEach(x => x.classList.toggle('active', x === it));
  if (instant) o.hl.style.transition = 'none';
  o.hl.style.height = it.offsetHeight + 'px';
  o.hl.style.transform = `translateY(${it.offsetTop}px)`;
  o.hl.classList.toggle('warn', it.classList.contains('warn'));
  o.hl.style.opacity = '1';
  if (instant) { void o.hl.offsetHeight; o.hl.style.transition = ''; }
  it.scrollIntoView({ block: 'nearest' });
}
function chooseSelect(value) {
  const o = CSEL.open;
  if (!o) return;
  const { sel, items } = o;
  const it = items.find(x => x.dataset.value === value);
  if (it) { items.forEach(x => x.classList.toggle('on', x === it)); }
  const changed = sel.value !== value;
  // petite pause : la coche apparaît avant que le menu se referme
  setTimeout(() => {
    closeSelectMenu();
    if (changed) { sel.value = value; sel.dispatchEvent(new Event('change')); }
  }, reducedMotion() ? 0 : 120);
}
function closeSelectMenu(instant) {
  const o = CSEL.open;
  if (!o) return;
  CSEL.open = null;
  o.btn.classList.remove('open');
  if (instant || reducedMotion()) { o.menu.remove(); return; }
  o.menu.style.pointerEvents = 'none';
  const a = o.menu.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 160, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  a.onfinish = () => o.menu.remove();
}
document.addEventListener('mousedown', (e) => {
  const o = CSEL.open;
  if (o && !o.menu.contains(e.target) && !o.btn.contains(e.target)) closeSelectMenu();
}, true);
document.addEventListener('keydown', (e) => {
  const o = CSEL.open;
  if (!o) return;
  const step = (d) => { let i = o.active; for (let n = 0; n < o.items.length; n++) { i = (i + d + o.items.length) % o.items.length; if (!o.items[i].classList.contains('disabled')) { setSelectActive(i); break; } } };
  if (e.key === 'ArrowDown') step(1);
  else if (e.key === 'ArrowUp') step(-1);
  else if (e.key === 'Enter' || e.key === ' ') { const it = o.items[o.active]; if (it && !it.classList.contains('disabled')) chooseSelect(it.dataset.value); }
  else if (e.key === 'Escape' || e.key === 'Tab') { closeSelectMenu(); o.btn.focus(); }
  else return;
  e.preventDefault(); e.stopPropagation();
}, true);
window.addEventListener('blur', () => closeSelectMenu(true));
window.addEventListener('resize', () => closeSelectMenu(true));
document.querySelectorAll('select.st-select').forEach(enhanceSelect);
// Ouvre un élément en le faisant grandir depuis un autre (ex. le bouton d'onglet) jusqu'à sa taille réelle
function zoomOpen(el, fromEl, duration = 560) {
  // pas d'animation pendant le tout premier affichage de la fenêtre (le contenu est simplement là)
  if (reducedMotion() || !fromEl || !S.booted) return;
  el.getAnimations().forEach(a => a.cancel());
  el.style.transformOrigin = originFrom(el, fromEl);
  // uniquement transform + opacity : animé par la carte graphique, sans redessin
  el.animate([
    { transform: 'scale(0.04)', opacity: 0 },
    { opacity: 1, offset: 0.3 },
    { transform: 'scale(1)', opacity: 1 },
  ], { duration, easing: APPLE_EASE });
}
function zoomClose(el, toEl, duration = 340) {
  if (reducedMotion() || !toEl) return Promise.resolve();
  el.style.transformOrigin = originFrom(el, toEl);
  const anim = el.animate([
    { transform: 'scale(1)', opacity: 1 },
    { transform: 'scale(0.04)', opacity: 0 },
  ], { duration, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' }).finished.catch(() => {});
  // sécurité : se termine même si la fenêtre est masquée pendant l'animation
  return Promise.race([anim, new Promise(r => setTimeout(r, duration + 80))]);
}

function activate(tab) {
  const prev = S.active;
  S.active = tab;
  if (PF.tab && PF.tab !== tab) closePerf();
  for (const t of S.tabs) { t.tabEl.classList.toggle('active', t === tab); t.pane.classList.toggle('active', t === tab); }
  if (prev !== tab) zoomOpen(tab.pane, tab.tabEl);
  tab.tabEl.classList.remove('attention');
  tab.tabEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  updateStatus();
  setTimeout(() => {
    if (tab.type === 'term') { tab.fit && tab.fit(); tab.term && tab.term.focus(); }
    else tab.ta && tab.ta.focus();
  }, 30);
}
function closeTab(tab) {
  if (tab.type === 'term') { api.ptyKill(tab.id); tab.ro && tab.ro.disconnect(); tab.term && tab.term.dispose(); }
  else { tab.closing = true; api.chatStop(tab.id); }
  // éphémère : tout est effacé ; session rapide restée vide et sans conversation : dossier supprimé
  if (tab.ephemeral) setTimeout(() => api.destroyEphemeral(tab.cwd, tab.sessionId), 1500);
  else setTimeout(() => { if (!S.tabs.some(t => t.cwd === tab.cwd)) api.cleanupSession(tab.cwd); }, 1500);
  // la page se referme vers son bouton d'onglet, puis disparaît
  const pane = tab.pane, tabEl = tab.tabEl;
  pane.classList.add('leaving'); pane.style.zIndex = 3;
  zoomClose(pane, tabEl).then(() => pane.remove());
  tabEl.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 220, easing: APPLE_EASE, fill: 'forwards' })
    .finished.then(() => tabEl.remove()).catch(() => tabEl.remove());
  const i = S.tabs.indexOf(tab);
  S.tabs.splice(i, 1);
  if (S.active === tab) {
    const next = S.tabs[i] || S.tabs[i - 1];
    if (next) activate(next);
    else {
      S.active = null;
      const w = $('#welcome'); w.classList.remove('hidden');
      if (!reducedMotion()) w.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 520, easing: APPLE_EASE });
      updateStatus();
    }
  }
  renderHistory();
}
function setTabTitle(tab, t) { tab.title = t; tab.titleEl.textContent = t; tab.tabEl.title = `${t}\n${tab.cwd}`; }
function cycleTabs(dir) {
  if (S.tabs.length < 2 || !S.active) return;
  const i = S.tabs.indexOf(S.active);
  activate(S.tabs[(i + dir + S.tabs.length) % S.tabs.length]);
}

// ======================================================================
// Barre d'état
// ======================================================================
function updateStatus() {
  const t = S.active;
  const pill = $('#sb-state');
  pill.className = 'pill';
  let label = 'Prêt';
  if (!t) label = 'Aucun onglet';
  else if (t.type === 'term') label = t.ptyAlive ? 'Terminal actif' : 'Terminal arrêté';
  else if (t.waiting > 0) { pill.classList.add('wait'); label = 'En attente de votre accord'; }
  else if (t.booting && t.queued <= 1) { pill.classList.add('busy'); label = 'Vérification de l’IA…'; }
  else if (t.queued > 0) { pill.classList.add('busy'); label = 'L’IA travaille…'; }
  else if (!t.alive && t.started) { pill.classList.add('off'); label = 'Session arrêtée'; }
  $('b', pill).textContent = label;
  $('#sb-cwd').textContent = t ? (t.ephemeral ? 'Session éphémère — rien ne sera conservé' : t.cwd) : (S.cwd || '');
  $('#sb-cwd').title = $('#sb-cwd').textContent;
  const chat = t && t.type === 'chat';
  $('#sb-model').textContent = chat && t.local ? aliasOf(t.local) : chat && t.modelName ? t.modelName : '';
  // statut Discord : modèle de l'onglet actif (nom donné par l'utilisateur s'il y en a un)
  const drp = chat && t.local ? aliasOf(t.local) : null;
  if (drp !== S.drpModel && api.discordActivity) { S.drpModel = drp; api.discordActivity(drp); }
  $('#sb-context').textContent = chat && t.ctx ? `Contexte ${fmtTokens(t.ctx)}${t.local ? ' / ' + Math.round((t.localCtx || S.cfg.localCtx || 32768) / 1024) + 'k' : ''}` : '';
  $('#sb-cost').textContent = chat && t.cost && !t.local ? fmtCost(t.cost) : (chat && t.local ? 'Gratuit (local)' : '');
  const lim = $('#sb-limit'); lim.innerHTML = '';
  const rl = chat && t.rate && t.rate.unifiedWindows;
  if (rl && rl.five_hour) {
    const pct = Math.round((rl.five_hour.utilization || 0) * 100);
    const m = h('span', 'meter'); const fill = h('i'); fill.style.width = Math.min(100, pct) + '%';
    if (pct > 80) fill.style.background = 'var(--red)'; else if (pct > 50) fill.style.background = 'var(--yellow)';
    m.appendChild(fill);
    lim.append(document.createTextNode('Limite 5 h'), m, document.createTextNode(`${pct}%`));
    lim.title = rl.seven_day ? `Limite 7 jours : ${Math.round(rl.seven_day.utilization * 100)}%` : '';
  }
  $('#sb-hotkey').textContent = S.hotkey ? `Raccourci global ${S.hotkey.replace('Control', 'Ctrl')}` : '';
  for (const tb of S.tabs) {
    tb.tabEl.classList.toggle('busy', tb.type === 'chat' && (tb.queued > 0 || tb.waiting > 0));
  }
}

// ======================================================================
// Chat
// ======================================================================
function setupChat(tab, replay) {
  const p = tab.pane;
  tab.thread = $('.thread', p);
  tab.scroller = $('.messages', p);
  tab.ta = $('textarea', p);
  tab.sendBtn = $('.send', p);
  tab.stopBtn = $('.stop', p);
  tab.attBox = $('.attachments', p);
  tab.slash = $('.slash-menu', p);
  const selModel = $('.sel-model', p), selMode = $('.sel-mode', p);
  tab.selMode = selMode;
  enhanceSelect(selModel); enhanceSelect(selMode);
  selModel.value = tab.model; selMode.value = tab.mode;

  tab.selModel = selModel;
  // Garder cette session : la session éphémère devient une session enregistrée (au cas où l'on change d'avis)
  const keepBtn = $('.keep-btn', p);
  if (!tab.ephemeral) keepBtn.classList.add('hidden');
  keepBtn.onclick = async () => {
    if (!tab.ephemeral) return;
    if (!tab.hasMessages) { toast('La session est encore vide : écrivez d’abord un message.'); return; }
    if (tab.queued > 0) { toast('Attendez que l’IA ait fini de répondre, puis réessayez.', true); return; }
    if (tab.starting) await tab.starting;
    const old = tab.cwd;
    const r = await api.keepEphemeral(tab.id, old);
    if (!r.ok) { toast(`Impossible d’enregistrer la session : ${r.error}.`, true); return; }
    tab.ephemeral = false; tab.cwd = r.cwd; tab.sessionId = r.sessionId;
    p.classList.remove('ephemeral'); const pane = p.closest && p.closest('.pane'); if (pane) pane.classList.remove('ephemeral');
    if (tab.tabEl) { tab.tabEl.classList.remove('ephemeral'); const ic = $('.t-icon', tab.tabEl); if (ic) { const n = svg('chat'); n.classList.add('t-icon'); ic.replaceWith(n); } }
    keepBtn.classList.add('hidden'); $('.btn-to-term', p).classList.remove('hidden');
    if (tab.title === 'Session éphémère') setTabTitle(tab, (r.firstText || 'Session').replace(/\s+/g, ' ').slice(0, 40));
    sysLine(tab, 'Session enregistrée : elle est gardée dans l’historique, et la suite de la conversation sera aussi enregistrée.');
    restartEngine(tab, true).then(() => api.destroyEphemeral(old, r.sessionId));
    if (r.firstText) nameSession(tab, r.firstText);
    updateStatus(); setTimeout(loadHistory, 800);
  };
  // Faire de la place : résumé manuel de la conversation (fait dès que l'IA a fini sa réponse en cours)
  $('.compact-btn', p).onclick = async () => {
    if (!tab.hasMessages) { toast('La conversation est encore vide : rien à résumer.'); return; }
    if (tab.starting) await tab.starting;
    if (!tab.alive) { const ok = await startChat(tab); if (!ok) return; }
    const busy = tab.queued > 0;
    const ok = await api.chatSend(tab.id, { type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/compact' }] }, parent_tool_use_id: null });
    if (!ok) { toast('Résumé impossible : la session est arrêtée.', true); return; }
    tab.queued++;
    if (busy) toast('Le résumé sera fait dès que l’IA aura fini sa réponse.');
    else showTyping(tab, 'Résumé de la conversation pour faire de la place…');
    updateSendBtn(tab); updateStatus();
  };
  tab.perfBtn = $('.perf-btn', p);
  tab.unloadBtn = $('.unload-btn', p);
  tab.unloadBtn.onclick = (e) => { e.stopPropagation(); toggleUnload(tab); };
  tab.perfBtn.onclick = (e) => { e.stopPropagation(); if (PF.tab === tab) closePerf(); else { closePerf(); openPerf(tab); } };
  tab.localBtn = $('.local-btn', p);
  const localMenu = $('.local-menu', p);
  tab.localBtn.onclick = (e) => { e.stopPropagation(); toggleLocalMenu(tab, localMenu); };
  localMenu.addEventListener('click', (e) => e.stopPropagation());
  selModel.onchange = () => { selModel.value = 'local'; }; // l'IA se choisit avec le bouton « IA »
  selMode.onchange = async () => {
    tab.mode = selMode.value;
    // « Sans restriction » ne devient jamais le mode par défaut des prochains onglets
    if (tab.mode !== 'bypassPermissions') { api.setConfig({ permissionMode: tab.mode }); S.cfg.permissionMode = tab.mode; }
    if (tab.alive) control(tab, { subtype: 'set_permission_mode', mode: tab.mode });
    sysLine(tab, `Mode : ${selMode.selectedOptions[0].textContent}`);
  };
  tab.pickFiles = async () => {
    const imgs = await api.pickImages();
    for (const im of imgs) {
      if (im.error) toast(`${im.name} : ${im.error}`, true);
      else if (im.doc) addDocAttachment(tab, im.path, im.name);
      else await addAttachmentData(tab, im.mime, im.data);
    }
    tab.ta.focus();
    return imgs.filter(im => !im.error).length;
  };
  $('.img-btn', p).onclick = () => tab.pickFiles();
  if (tab.ephemeral) $('.btn-to-term', p).classList.add('hidden');
  $('.btn-to-term', p).onclick = () => {
    const sid = tab.sessionId;
    const keep = sid && tab.hasMessages;
    createTab({ type: 'term', cwd: tab.cwd, resume: keep ? sid : null, title: tab.title, local: tab.local || null,
      back: keep ? { cwd: tab.cwd, sessionId: sid, title: tab.title, local: tab.local || null } : null });
    if (keep) closeTab(tab);
  };

  // Défilement : l'utilisateur garde toujours la main.
  // - Le moindre geste vers le haut (molette, pavé tactile, glisser, barre de défilement, touches) arrête le suivi
  //   automatique tout de suite : plus d'effet « aimant » qui ramène en bas pendant que l'IA écrit.
  // - Dès qu'il revient tout en bas (ou presque, en descendant), le suivi de la réponse reprend tout seul.
  {
    const s = tab.scroller;
    const gap = () => s.scrollHeight - s.scrollTop - s.clientHeight;
    const release = () => { tab.stick = false; };
    let lastTop = s.scrollTop, lastH = s.scrollHeight, touchY = null;
    s.addEventListener('wheel', (e) => { if (e.deltaY < 0) release(); else if (gap() - e.deltaY < 120) tab.stick = true; }, { passive: true });
    s.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
    s.addEventListener('touchmove', (e) => { if (touchY !== null && e.touches[0].clientY > touchY + 4) release(); touchY = e.touches[0].clientY; }, { passive: true });
    s.addEventListener('mousedown', (e) => { if (e.offsetX >= s.clientWidth) release(); }); // clic sur la barre de défilement
    s.addEventListener('keydown', (e) => { if (['PageUp', 'ArrowUp', 'Home'].includes(e.key)) release(); });
    s.addEventListener('scroll', () => {
      // remontée faite par l'utilisateur (le contenu n'a pas rétréci) : on lâche ; revenu en bas : on suit de nouveau
      if (s.scrollTop < lastTop - 2 && s.scrollHeight >= lastH) release();
      if (gap() < 40) tab.stick = true;
      lastTop = s.scrollTop; lastH = s.scrollHeight;
    }, { passive: true });
  }

  // Saisie
  const ta = tab.ta;
  const autosize = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 260) + 'px'; updateSendBtn(tab); };
  ta.addEventListener('input', () => { autosize(); updateSlash(tab); });
  ta.addEventListener('keydown', (e) => {
    if (!tab.slash.classList.contains('hidden')) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveSlash(tab, e.key === 'ArrowDown' ? 1 : -1); return; }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); pickSlash(tab); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tab.slash.classList.add('hidden'); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendPrompt(tab); }
  });
  tab.autosize = autosize;
  tab.sendBtn.onclick = () => sendPrompt(tab);
  tab.stopBtn.onclick = () => interrupt(tab);

  // Coller une image
  ta.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
    if (files.length) { e.preventDefault(); files.forEach(f => addAttachment(tab, f)); }
  });

  // Glisser-déposer
  const wrap = $('.composer-wrap', p), overlay = $('.drop-overlay', p);
  let depth = 0;
  p.addEventListener('dragenter', (e) => { if (e.dataTransfer?.types.includes('Files')) { depth++; overlay.classList.remove('hidden'); } });
  p.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) overlay.classList.add('hidden'); });
  p.addEventListener('dragover', (e) => e.preventDefault());
  p.addEventListener('drop', (e) => {
    e.preventDefault(); depth = 0; overlay.classList.add('hidden');
    const paths = [];
    for (const f of e.dataTransfer.files) {
      const fp = api.pathForFile(f);
      if (f.type.startsWith('image/')) addAttachment(tab, f); // aucune limite : réduite automatiquement si grande
      else if (fp && isDoc(f.name)) addDocAttachment(tab, fp, f.name);
      else if (fp) paths.push(/\s/.test(fp) ? `@"${fp}"` : `@${fp}`);
    }
    if (paths.length) { ta.value += (ta.value && !/\s$/.test(ta.value) ? ' ' : '') + paths.join(' ') + ' '; autosize(); }
    ta.focus();
  });
  void wrap;

  if (replay && tab.sessionId) replayHistory(tab).then(() => startChat(tab));
  else { showEmpty(tab); startChat(tab); }
  updateSendBtn(tab);
}

// ---------- Moniteur de performances (IA locale) ----------
function newPerf() {
  return { t0: performance.now(), calls: 0, think: 0, write: 0, firstText: null, total: null, done: false,
    engine: { promptTokens: 0, promptMs: 0, cached: 0, evalTokens: 0, evalMs: 0, draftAcc: 0, draftGen: 0, calls: 0 }, live: { phase: 'attente' } };
}
function perfMark(tab, kind) {
  const p = tab.perf; if (!p || p.done) return;
  const now = performance.now();
  if (kind === 'call') p.calls++;
  else if (kind === 'thinkStart') p.thinkT0 = now;
  else if (kind === 'thinkEnd' && p.thinkT0) { p.think += now - p.thinkT0; p.thinkT0 = null; }
  else if (kind === 'textStart') { if (p.firstText == null) p.firstText = now - p.t0; p.textT0 = now; }
  else if (kind === 'textEnd' && p.textT0) { p.write += now - p.textT0; p.textT0 = null; }
  else if (kind === 'end') { p.total = now - p.t0; p.done = true; p.live.phase = 'terminé'; }
  if (PF.tab === tab) renderPerf();
}
api.onEngine((ev) => {
  if (ev.kind === 'bench') { toast(ev.text); return; } // auto-benchmark du moteur (premier chargement d'un gros modèle)
  const tab = S.tabs.find(t => t.local && t.queued > 0) || (S.active && S.active.local ? S.active : null);
  if (!tab) return;
  if (!tab.perf) tab.perf = newPerf();
  const p = tab.perf, L = p.live;
  if (ev.kind === 'progress') Object.assign(L, { phase: 'lecture', progress: ev.progress, readTps: ev.tps, readN: ev.n, cached: ev.cached });
  else if (ev.kind === 'gen') Object.assign(L, { phase: 'écriture', genTps: ev.tps, genN: ev.n });
  else if (ev.kind === 'done') {
    const E = p.engine;
    E.calls++; E.cached += ev.cached || 0;
    if (ev.prompt) { E.promptTokens += ev.prompt.tokens; E.promptMs += ev.prompt.ms; }
    if (ev.eval) { E.evalTokens += ev.eval.tokens; E.evalMs += ev.eval.ms; }
    if (ev.draft) { E.draftAcc += ev.draft.accepted; E.draftGen += ev.draft.generated; }
    p.lastCall = ev; L.phase = p.done ? 'terminé' : 'outils';
  }
  if (PF.tab === tab) renderPerf();
});

const PF = { tab: null, hw: null, timer: 0 };
const pfPanel = $('#perf'), pfCatcher = $('#perf-catcher');
const sec = (ms) => ms == null ? '—' : (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + ' s';
const tps = (tokens, ms) => (ms > 0 ? (tokens / (ms / 1000)).toFixed(1) : '—');
function pfRow(label, value, small) { return `<div class="pf-row"><span>${label}</span><b>${value}${small ? `<small>${small}</small>` : ''}</b></div>`; }
function renderPerf() {
  const tab = PF.tab; if (!tab) return;
  const p = tab.perf || tab.lastPerfDone, hw = PF.hw || {};
  $('.pf-model', pfPanel).textContent = !tab.local ? '' : aliasOf(tab.local) !== tab.local ? `${aliasOf(tab.local)} · ${tab.local}` : tab.local;
  const busy = tab.queued > 0, loaded = (hw.models || []).some(m => m.name === tab.local);
  const st = $('.pf-state', pfPanel);
  st.className = 'pf-state ' + (busy ? 'live' : loaded ? 'ready' : '');
  $('b', st).textContent = busy ? (p && p.live.phase === 'lecture' ? 'Lecture du prompt' : p && p.live.phase === 'écriture' ? 'Écriture' : 'En cours') : loaded ? 'Chargé, prêt' : 'Déchargé';
  let html = '';
  if (p) {
    const L = p.live, E = p.engine;
    const total = p.total != null ? p.total : performance.now() - p.t0;
    const genSpeed = busy && L.phase === 'écriture' && L.genTps ? L.genTps.toFixed(1) : tps(E.evalTokens, E.evalMs);
    html += `<div class="pf-label"><span>${p.done ? 'Dernière réponse' : 'Réponse en cours'}</span><span>${sec(total)}</span></div>
      <div class="pf-big">
        <div class="pf-tile"><span>Réflexion</span><b>${sec(p.think + (p.thinkT0 ? performance.now() - p.thinkT0 : 0))}</b></div>
        <div class="pf-tile"><span>1er mot</span><b>${sec(p.firstText)}</b></div>
        <div class="pf-tile"><span>Écriture</span><b>${genSpeed}<small> tok/s</small></b></div>
      </div>`;
    if (busy && L.phase === 'lecture') html += `<div class="pf-label"><span>Lecture du prompt</span><span>${Math.round((L.progress || 0) * 100)} % · ${Math.round(L.readTps || 0)} tok/s</span></div><div class="pf-bar"><i style="width:${(L.progress || 0) * 100}%;background:var(--teal)"></i></div>`;
    html += `<div class="pf-label"><span>Détail</span></div><div class="pf-group">
      ${pfRow('Temps total', sec(total))}
      ${pfRow('Réflexion', sec(p.think))}
      ${pfRow('Délai avant le 1er mot', sec(p.firstText))}
      ${pfRow('Durée d’écriture', sec(p.write))}
      ${pfRow('Appels au modèle', p.calls || E.calls || 0, E.calls ? `${E.calls} mesuré${E.calls > 1 ? 's' : ''}` : '')}
    </div>`;
    if (E.calls) {
      html += `<div class="pf-label"><span>Moteur</span><span>cumul de la réponse</span></div><div class="pf-group">
        ${pfRow('Lecture du prompt', E.promptTokens.toLocaleString('fr-FR') + ' tok', tps(E.promptTokens, E.promptMs) + ' tok/s')}
        ${pfRow('Repris du cache', E.cached.toLocaleString('fr-FR') + ' tok', 'non relus')}
        ${pfRow('Tokens écrits', E.evalTokens.toLocaleString('fr-FR') + ' tok', tps(E.evalTokens, E.evalMs) + ' tok/s')}
        ${E.draftGen ? pfRow('Prédiction anticipée', Math.round(E.draftAcc / E.draftGen * 100) + ' %', 'acceptée') : ''}
      </div>`;
    }
  } else html += `<div class="pf-note">Envoyez un message à l’IA locale pour voir ses performances.</div>`;
  // matériel
  const m = (hw.models || []).find(x => x.name === tab.local);
  html += `<div class="pf-label"><span>Matériel</span></div><div class="pf-group">`;
  if (m) {
    const g = Math.round(m.vram / m.size * 100);
    html += `<div class="pf-gpu"><div class="top"><span>Modèle en mémoire</span><b>${(m.size / 1e9).toFixed(1)} Go</b></div>
      <div class="pf-bar"><i style="width:${g}%;background:var(--teal)"></i><i style="width:${100 - g}%;background:var(--yellow)"></i></div>
      <div class="sub"><span>${g} % cartes graphiques</span><span>${100 - g} % processeur</span></div></div>`;
  }
  for (const gpu of hw.gpus || []) {
    const pc = Math.round(gpu.used / gpu.total * 100);
    html += `<div class="pf-gpu"><div class="top"><span>${gpu.name}</span><b>${(gpu.used / 1024).toFixed(1)} / ${(gpu.total / 1024).toFixed(0)} Go</b></div>
      <div class="pf-bar"><i style="width:${pc}%;background:${pc > 92 ? 'var(--red)' : 'var(--accent)'}"></i></div>
      <div class="sub"><span>calcul ${gpu.util} %</span><span>${gpu.temp} °C</span>${isNaN(gpu.power) ? '' : `<span>${Math.round(gpu.power)} W</span>`}</div></div>`;
  }
  const ctxMax = tab.localCtx || S.cfg.localCtx || 32768, cpc = Math.min(100, Math.round((tab.ctx || 0) / ctxMax * 100));
  html += `<div class="pf-gpu"><div class="top"><span>Contexte de la conversation</span><b>${fmtTokens(tab.ctx || 0)} / ${Math.round(ctxMax / 1024)}k</b></div>
    <div class="pf-bar"><i style="width:${cpc}%;background:${cpc > 75 ? 'var(--yellow)' : 'var(--green)'}"></i></div>
    <div class="sub"><span>résumé automatique à 75 %</span></div></div>`;
  if (m && m.expires) {
    const mins = Math.max(0, Math.round((new Date(m.expires) - Date.now()) / 60000));
    html += pfRow('Déchargement automatique', `dans ${mins} min`, 'ou à la fermeture');
  }
  html += `</div>`;
  if (hw.engineLog === false) html += `<div class="pf-note">Mesures du moteur indisponibles pour l’instant.</div>`;
  $('.pf-body', pfPanel).innerHTML = html;
}
async function pollHw() {
  if (!PF.tab) return;
  PF.hw = await api.localHw();
  renderPerf();
  PF.timer = setTimeout(pollHw, 500);
}
function openPerf(tab) {
  PF.tab = tab;
  const anchor = (api.mobile && $('#m-perf')) || tab.perfBtn; // iPhone : bouton déplacé en haut à droite
  const r = anchor.getBoundingClientRect();
  pfPanel.style.top = (r.bottom + 8) + 'px';
  pfPanel.style.right = Math.max(10, window.innerWidth - r.right) + 'px';
  pfPanel.classList.remove('perf-closed'); pfCatcher.classList.remove('hidden'); tab.perfBtn.classList.add('open');
  renderPerf(); clearTimeout(PF.timer); pollHw();
  if (reducedMotion()) return;
  pfPanel.style.transformOrigin = originFrom(pfPanel, (api.mobile && $('#m-perf')) || tab.perfBtn);
  pfPanel.animate([{ transform: 'scale(0.06)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'scale(1)', opacity: 1 }], { duration: 520, easing: APPLE_EASE });
}
function closePerf() {
  const tab = PF.tab; if (!tab) return;
  PF.tab = null; clearTimeout(PF.timer);
  pfCatcher.classList.add('hidden'); tab.perfBtn.classList.remove('open');
  if (reducedMotion()) { pfPanel.classList.add('perf-closed'); return; }
  pfPanel.style.transformOrigin = originFrom(pfPanel, (api.mobile && $('#m-perf')) || tab.perfBtn);
  const a = pfPanel.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.06)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
  const done = () => { if (!PF.tab) pfPanel.classList.add('perf-closed'); a.cancel(); };
  a.onfinish = done; setTimeout(done, 380);
}
pfCatcher.onclick = closePerf;

// ---------- Visionneuse d'images ----------
// Un clic sur une image de la session l'agrandit à la taille de la fenêtre : elle grandit depuis sa miniature
// (technique « FLIP » : seulement transform/opacity), et y retourne à la fermeture (clic ou Échap).
const LB = { el: $('#lightbox'), img: $('#lightbox img'), from: null, open: false };
function flipFrom(thumb) {
  const a = thumb.getBoundingClientRect(), b = LB.img.getBoundingClientRect();
  if (!a.width || !b.width) return null;
  return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}, ${a.height / b.height})`;
}
// Taille à l'échelle de la fenêtre (proportions conservées, marge de 32 px), même pour une petite image
function fitLightbox() {
  const w = LB.img.naturalWidth, h = LB.img.naturalHeight;
  if (!w || !h) return;
  const k = Math.min((innerWidth - 64) / w, (innerHeight - 64) / h);
  LB.img.style.width = Math.round(w * k) + 'px';
  LB.img.style.height = Math.round(h * k) + 'px';
}
window.addEventListener('resize', () => { if (LB.open) fitLightbox(); });
function openLightbox(thumb) {
  LB.from = thumb; LB.open = true;
  LB.img.src = thumb.currentSrc || thumb.src;
  LB.el.classList.remove('lb-closed');
  const show = () => {
    fitLightbox();
    if (reducedMotion()) return;
    const t = flipFrom(thumb);
    LB.el.style.setProperty('--lb-o', '0'); requestAnimationFrame(() => LB.el.style.setProperty('--lb-o', '1'));
    if (t) LB.img.animate([{ transform: t }, { transform: 'none' }], { duration: 480, easing: APPLE_EASE });
  };
  if (LB.img.complete) show(); else LB.img.onload = show;
}
function closeLightbox() {
  if (!LB.open) return;
  LB.open = false;
  const finish = () => { LB.el.classList.add('lb-closed'); LB.img.removeAttribute('src'); };
  const t = LB.from && LB.from.isConnected && !reducedMotion() ? flipFrom(LB.from) : null;
  LB.el.style.setProperty('--lb-o', '0');
  if (!t) { setTimeout(finish, reducedMotion() ? 0 : 200); return; }
  const a = LB.img.animate([{ transform: 'none' }, { transform: t }], { duration: 360, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
  const done = () => { finish(); a.cancel(); };
  a.onfinish = done; setTimeout(done, 450);
}
LB.el.addEventListener('click', closeLightbox);
document.addEventListener('click', (e) => {
  const img = e.target.closest && e.target.closest('.msg.user .imgs img, .md img, .att img, .gen-img img');
  if (!img || LB.open) return;
  e.preventDefault(); e.stopPropagation();
  openLightbox(img);
}, true);

// ---------- Bibliothèque de modèles (catalogue Ollama) ----------
const LIB = { tab: null, installed: new Set(), timer: 0, progress: new Map(), src: 'ollama' };
const libPanel = $('#lib'), libCatcher = $('#lib-catcher'), libList = $('.lib-list', libPanel), libQ = $('#lib-q');
// Deux catégories bien séparées : Originals (catalogue Ollama) et Abliterated (Hugging Face, modèles sans refus)
const LIB_SRC = {
  ollama: { sub: 'Catalogue Ollama · trouvez et installez une IA locale', ph: 'Rechercher un modèle (qwen, gemma, llama, mistral…)' },
  hf: { sub: 'Hugging Face · modèles abliterated et uncensored (GGUF)', ph: 'Rechercher un modèle abliterated (qwen, gemma, llama…)' },
};
for (const b of $$('.lib-src button', libPanel)) b.onclick = () => {
  if (LIB.src === b.dataset.src) return;
  LIB.src = b.dataset.src;
  $$('.lib-src button', libPanel).forEach(x => x.classList.toggle('on', x === b));
  $('.lib-sub', libPanel).textContent = LIB_SRC[LIB.src].sub; libQ.placeholder = LIB_SRC[LIB.src].ph;
  libSearch(libQ.value.trim());
};
if (!api.libraryHfSearch) $('.lib-src', libPanel).remove(); // compagnon iPhone : catalogue Ollama seulement
// Adaptation au PC, d'après son vrai matériel : llama.cpp remplit d'abord la mémoire des cartes graphiques
// (moins ~1,5 Go pour le contexte), puis met le reste en mémoire vive (moins ~6 Go pour Windows et les logiciels ouverts)
function fitOf(gb) {
  if (!gb) return ['', ''];
  const hw = LIB.hw, vram = hw ? hw.usableVramGB : 20, ram = hw ? hw.ramGB : 31;
  if (gb <= vram - 1.5) return ['ok', 'Rapide · tient dans vos cartes'];
  if (gb <= vram - 1.5 + ram - 6) return ['mid', 'Plus lent · une partie en mémoire vive'];
  return ['no', 'Trop gros pour ce PC'];
}
const fmtDl = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e3 ? Math.round(n / 1e3) + ' k' : String(n || '');
async function refreshInstalled() {
  const r = await api.localModels();
  LIB.installed = new Set((r.models || []).map(m => m.name));
  LIB.digests = new Map((r.models || []).filter(m => m.digest).map(m => [m.digest.slice(0, 12), m.name]));
}
async function libSearch(q) {
  libList.innerHTML = '<div class="lib-msg">Recherche dans le catalogue…</div>';
  const src = LIB.src;
  const r = src === 'hf' ? await api.libraryHfSearch(q) : await api.librarySearch(q);
  if (libQ.value.trim() !== q || LIB.src !== src) return; // une recherche plus récente a été lancée
  libList.innerHTML = '';
  if (!r.ok) { libList.appendChild(h('div', 'lib-msg', `Catalogue inaccessible : ${r.error}`)); return; }
  if (!r.items.length) { libList.appendChild(h('div', 'lib-msg', r.hidden ? 'Aucun modèle téléchargeable : les résultats n’existent qu’en ligne (cloud).' : 'Aucun modèle trouvé.')); return; }
  if (r.hidden) setTimeout(() => libList.appendChild(h('div', 'lib-msg', `${r.hidden} modèle${r.hidden > 1 ? 's' : ''} masqué${r.hidden > 1 ? 's' : ''} : uniquement disponible${r.hidden > 1 ? 's' : ''} en ligne (cloud), rien à installer.`)), 0);
  r.items.forEach((it, i) => {
    const card = h('div', 'lib-model');
    const top = h('div', 'lib-top');
    const line = h('div', 'lib-line');
    line.appendChild(h('span', 'lib-name', it.name));
    for (const c of it.caps) line.appendChild(h('span', 'lib-cap', { vision: 'vision', tools: 'outils', thinking: 'réflexion', embedding: 'embeddings', cloud: 'cloud' }[c] || c));
    if (it.downloads) line.appendChild(h('span', 'lib-dl', `↓ ${fmtDl(it.downloads)}`));
    top.append(line, h('div', 'lib-desc', it.desc));
    if (it.sizes.length) { const sz = h('div', 'lib-sizes'); it.sizes.forEach(s => sz.appendChild(h('span', '', s))); top.appendChild(sz); }
    const tags = h('div', 'lib-tags hidden');
    top.onclick = () => toggleTags(card, tags, it.name, src);
    card.append(top, tags);
    libList.appendChild(card);
    if (!reducedMotion()) card.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i, 12) * 25, easing: APPLE_EASE, fill: 'backwards' });
  });
}
async function toggleTags(card, box, name, src) {
  const open = box.classList.toggle('hidden') === false;
  card.classList.toggle('open', open);
  if (!open || box.dataset.loaded) return;
  box.innerHTML = '<div class="lib-msg">Chargement des versions…</div>';
  const r = src === 'hf' ? await api.libraryHfFiles(name) : await api.libraryTags(name);
  box.innerHTML = ''; box.dataset.loaded = '1';
  if (!r.ok || !r.tags.length) { box.appendChild(h('div', 'lib-msg', r.ok ? 'Aucune version trouvée.' : `Erreur : ${r.error}`)); delete box.dataset.loaded; return; }
  for (const t of r.tags) box.appendChild(tagRow(t));
}
function tagRow(t) {
  const row = h('div', 'lib-tag'); row.dataset.model = t.tag;
  const [cls, label] = fitOf(t.gb);
  const act = h('div', 'lib-act'); act.style.display = 'flex'; act.style.gap = '6px'; act.style.alignItems = 'center';
  // colonnes : version · taille · contexte · adaptation au PC · action
  row.append(h('b', '', t.tag), h('span', 'mono', t.size), h('span', 'mono', t.context), h('span', 'fit ' + cls, label), act);
  row.title = `Entrée : ${t.input} · empreinte ${t.digest}`;
  row.dataset.digest = t.digest;
  renderTagAction(row, t.tag);
  return row;
}
function renderTagAction(row, model) {
  const act = row.querySelector('.lib-act'); act.innerHTML = '';
  const tag = model.includes(':') ? model : model + ':latest';
  // installé sous ce nom, ou même fichier installé sous un autre nom (même empreinte)
  const sameFile = (LIB.digests && LIB.digests.get(row.dataset.digest))
    || [...LIB.installed].find(n => [model, tag].some(x => x.toLowerCase() === n.toLowerCase())); // hf.co/… : casse libre
  const installed = LIB.installed.has(model) || LIB.installed.has(tag) || !!sameFile;
  const prog = LIB.progress.get(model);
  row.querySelector('.lib-prog')?.remove();
  if (prog) {
    const cancel = h('button', 'lib-btn ghost2', 'Annuler'); cancel.onclick = () => api.libraryCancel(model);
    act.appendChild(cancel);
    const p = h('div', 'lib-prog');
    const pct = prog.total ? Math.round(prog.completed / prog.total * 100) : 0;
    const bar = h('div', 'pf-bar'); const fill = h('i'); fill.style.width = pct + '%'; fill.style.background = 'var(--teal)'; bar.appendChild(fill);
    const txt = prog.total ? `${pct} % · ${(prog.completed / 1e9).toFixed(1)} / ${(prog.total / 1e9).toFixed(1)} Go` : (prog.status || 'préparation…');
    p.append(bar, h('span', '', txt));
    row.appendChild(p);
  } else if (installed) {
    act.appendChild(h('button', 'lib-btn done', 'Installé'));
    const use = h('button', 'lib-btn', 'Utiliser');
    use.onclick = () => { const tb = LIB.tab; closeLibrary(); if (tb) setLocal(tb, LIB.installed.has(model) ? model : LIB.installed.has(tag) ? tag : sameFile); };
    act.appendChild(use);
  } else {
    const b = h('button', 'lib-btn', 'Installer');
    b.onclick = () => installModel(model);
    act.appendChild(b);
  }
}
async function installModel(model) {
  LIB.progress.set(model, { status: 'démarrage…', completed: 0, total: 0 });
  refreshRows(model);
  const r = await api.libraryPull(model);
  LIB.progress.delete(model);
  if (r.ok) {
    await refreshInstalled();
    const opt = !r.ctx ? '' : r.fixed ? ` Réglage du modèle conservé : contexte ${r.ctx.toLocaleString('fr-FR')} tokens.`
      : ` Optimisé pour cet ordinateur : contexte ${r.ctx.toLocaleString('fr-FR')} tokens${r.fit === 'gpu' ? ', 100 % carte graphique' : r.fit === 'partiel' ? ', en partie sur le processeur (modèle trop gros pour les cartes graphiques)' : ''}.`;
    toast(`${model} est installé.${opt} Cliquez sur « Utiliser » pour le choisir.`);
  }
  else toast(`Installation de ${model} : ${r.error}`, true);
  refreshRows(model);
}
function refreshRows(model) { $$('.lib-tag', libPanel).forEach(r => { if (r.dataset.model === model) renderTagAction(r, model); }); }
api.onLibraryProgress((p) => {
  if (!LIB.progress.has(p.model)) return;
  LIB.progress.set(p.model, p);
  refreshRows(p.model);
});
libQ.addEventListener('input', () => { clearTimeout(LIB.timer); LIB.timer = setTimeout(() => libSearch(libQ.value.trim()), 350); });
async function openLibrary(tab) {
  LIB.tab = tab;
  libPanel.classList.remove('lib-closed'); libCatcher.classList.remove('hidden');
  if (!reducedMotion()) { // ouvert depuis Prérequis : l'onglet actif peut être un terminal, sans bouton IA
    libPanel.style.transformOrigin = tab && tab.localBtn ? originFrom(libPanel, tab.localBtn) : 'center';
    libPanel.animate([{ transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 560, easing: APPLE_EASE });
  }
  libQ.focus();
  if (!LIB.hw && api.hwRecommend) api.hwRecommend().then(r => { LIB.hw = r && r.hw; }).catch(() => {});
  await refreshInstalled();
  if (!libList.childElementCount) libSearch(libQ.value.trim());
}
function closeLibrary() {
  if (libPanel.classList.contains('lib-closed') || libPanel.dataset.closing) return;
  libPanel.dataset.closing = '1'; libCatcher.classList.add('hidden');
  const done = () => { if (libPanel.dataset.closing) { libPanel.classList.add('lib-closed'); delete libPanel.dataset.closing; } };
  if (reducedMotion() || !LIB.tab || !LIB.tab.localBtn) { done(); return; }
  libPanel.style.transformOrigin = originFrom(libPanel, LIB.tab.localBtn);
  const a = libPanel.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
  const fin = () => { done(); a.cancel(); };
  a.onfinish = fin; setTimeout(fin, 400);
}
libCatcher.onclick = closeLibrary;
$('.lib-close', libPanel).onclick = closeLibrary;

// ---------- IA locale ----------
// Noms personnalisés des IA locales (pinceau dans le menu) : purement d'affichage, le moteur garde le vrai nom
const aliasOf = (name) => (name && S.cfg && S.cfg.localAliases && S.cfg.localAliases[name]) || name;
function saveAlias(name, alias) {
  const map = { ...(S.cfg.localAliases || {}) };
  alias = (alias || '').trim().slice(0, 40);
  if (alias && alias !== name) map[name] = alias; else delete map[name];
  S.cfg.localAliases = map;
  api.setConfig({ localAliases: map });
  // met à jour les onglets qui utilisent ce modèle
  for (const t of S.tabs) if (t.local === name && t.localBtn) applyLocalUI(t, name);
  if (PF.tab && PF.tab.local === name) renderPerf();
  updateStatus();
}
function localModelRow(tab, menuEl, m) {
  const row = h('div', 'lm-row');
  const b = h('button', tab.local === m.name ? 'sel' : '');
  const info = [m.params, m.size ? (m.size / 1e9).toFixed(1) + ' Go' : ''].filter(Boolean).join(' · ');
  const alias = aliasOf(m.name);
  const label = h('span', 'lm-label');
  label.appendChild(h('span', 'lm-name', alias));
  if (alias !== m.name) label.appendChild(h('span', 'lm-real', m.name));
  b.append(label, h('small', '', info));
  b.onclick = () => { menuEl.classList.add('hidden'); setLocal(tab, m.name); };
  const brush = h('button', 'lm-brush'); brush.title = 'Renommer cette IA (affichage uniquement)'; brush.appendChild(svg('brush'));
  brush.onclick = (e) => {
    e.stopPropagation();
    const input = h('input', 'lm-input'); input.value = alias; input.placeholder = m.name; input.spellcheck = false;
    b.replaceWith(input); input.focus(); input.select();
    let done = false;
    const finish = (save) => {
      if (done) return; done = true;
      if (save) saveAlias(m.name, input.value);
      row.replaceWith(localModelRow(tab, menuEl, m));
    };
    input.onkeydown = (ev) => {
      ev.stopPropagation();
      if (ev.key === 'Enter') finish(true);
      else if (ev.key === 'Escape') finish(false);
    };
    input.onblur = () => finish(true);
    input.onclick = (ev) => ev.stopPropagation();
  };
  row.append(b);
  let mv = null;
  if (api.modelsMove) {
    mv = h('button', 'lm-brush'); mv.title = `Déplacer ce modèle vers un autre dossier${m.dir ? ` (actuellement : ${m.dir})` : ''}`; mv.appendChild(svg('folder'));
    mv.onclick = async (e) => {
      e.stopPropagation();
      if (mv.disabled) return;
      mv.disabled = true;
      toast(`Choisis le dossier où déplacer ${aliasOf(m.name)}…`);
      // carte d'avancement (comme une copie Windows) : barre, Go copiés, vitesse, temps restant, bouton Annuler
      let card = null;
      const off = api.onModelsMoveProgress ? api.onModelsMoveProgress((p) => {
        if (p.name !== m.name) return;
        if (!card) {
          card = h('div', 'lm-move');
          const top = h('div', 'lm-move-top'); top.append(h('b', '', `Déplacement de ${aliasOf(m.name)}`), h('span', 'lm-move-pc', '0 %'));
          const bar = h('div', 'pf-bar lm-move-bar'); bar.appendChild(h('i'));
          const cancel = h('button', 'lib-btn ghost2', 'Annuler');
          cancel.onclick = (ev) => { ev.stopPropagation(); cancel.disabled = true; cancel.textContent = 'Annulation…'; api.modelsMoveCancel(); };
          const foot = h('div', 'lm-move-foot'); foot.append(h('span', 'lm-move-info', 'Préparation…'), cancel);
          card.append(top, bar, foot);
          $$('.lm-pop', menuEl).forEach(x => x.remove());
          row.after(card);
          if (!reducedMotion()) card.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: APPLE_EASE });
        }
        const pc = p.total ? Math.min(100, Math.round(p.done / p.total * 100)) : 0;
        $('.lm-move-bar i', card).style.width = (p.fin && !p.canceled ? 100 : pc) + '%';
        $('.lm-move-pc', card).textContent = p.canceled ? 'annulé' : (p.fin ? 100 : pc) + ' %';
        const go = (b) => (b / 1e9).toFixed(1).replace('.', ',');
        const left = p.left == null ? '' : p.left < 60 ? ` · reste ${Math.ceil(p.left)} s` : ` · reste ${Math.floor(p.left / 60)} min ${String(Math.round(p.left % 60)).padStart(2, '0')}`;
        $('.lm-move-info', card).textContent = p.canceled ? 'Annulé : le modèle est resté à sa place.' : p.fin ? 'Terminé.'
          : `${go(p.done)} / ${go(p.total)} Go${p.rate ? ` · ${Math.round(p.rate / 1048576)} Mo/s` : ''}${left}`;
      }) : null;
      const r = await api.modelsMove(m.name);
      if (off) off();
      mv.disabled = false;
      if (card) setTimeout(() => card.remove(), r.ok ? 900 : 2500);
      if (r.canceled && !r.error) return;
      if (r.canceled) { toast(r.error); return; }
      if (!r.ok) { toast(`Déplacement impossible : ${r.error}`, true); return; }
      toast(`${aliasOf(m.name)} est maintenant dans ${r.dir}${r.wasLoaded ? ' (l’IA a été arrêtée pendant le déplacement, elle se recharge au prochain message)' : ''}.`);
      menuEl.classList.add('hidden'); toggleLocalMenu(tab, menuEl);
    };
  }
  // « ⋯ » : options du modèle dans une mini-fenêtre (renommer, déplacer, supprimer)
  const more = h('button', 'lm-brush lm-more'); more.title = 'Options de ce modèle'; more.appendChild(svg('dots'));
  more.onclick = (e) => {
    e.stopPropagation();
    const open = row.nextElementSibling && row.nextElementSibling.classList.contains('lm-pop');
    $$('.lm-pop', menuEl).forEach(x => x.remove());
    if (open) return;
    const pop = h('div', 'lm-pop');
    const item = (icon, label, fn, cls = '') => { const it = h('button', 'lm-pop-item ' + cls); it.append(svg(icon), document.createTextNode(label)); it.onclick = (ev) => { ev.stopPropagation(); fn(it); }; pop.appendChild(it); return it; };
    item('brush', 'Renommer (affichage uniquement)', () => { pop.remove(); brush.onclick(new MouseEvent('click')); });
    if (mv) item('folder', 'Déplacer vers un autre dossier…', () => { pop.remove(); mv.onclick(new MouseEvent('click')); });
    if (api.modelsDelete) item('trash', 'Supprimer ce modèle…', async (it) => {
      if (!it.dataset.confirm) { it.dataset.confirm = '1'; it.lastChild.textContent = `Confirmer : supprimer ${aliasOf(m.name)} définitivement`; it.classList.add('danger-on'); return; }
      it.disabled = true; it.lastChild.textContent = 'Suppression…';
      const r = await api.modelsDelete(m.name);
      if (!r.ok) { toast(`Suppression impossible : ${r.error}`, true); it.disabled = false; return; }
      toast(`${aliasOf(m.name)} a été supprimé (fichiers et réglages).`);
      if (tab.local === m.name) setLocal(tab, null);
      menuEl.classList.add('hidden'); toggleLocalMenu(tab, menuEl);
    }, 'danger');
    row.after(pop);
    if (!reducedMotion()) pop.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: APPLE_EASE });
  };
  row.appendChild(more);
  return row;
}
// ---------- Fenêtre « IA locale » : ouverture et changements de contenu fluides ----------
// Ouverture : un seul mouvement continu (glissement + agrandissement + fondu), sans ressort ni état intermédiaire.
// Quand le contenu change (chargement → liste, liste ↔ réglages), la taille passe de l'ancienne à la nouvelle en douceur.
const LM_MOTION = { open: 380, morph: 420 };
function lmOpen(menuEl) {
  menuEl.classList.remove('hidden');
  if (reducedMotion()) return;
  menuEl.animate([{ opacity: 0, transform: 'translateY(-8px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: LM_MOTION.open, easing: APPLE_EASE });
}
function lmMorph(menuEl, mutate, { stagger = false } = {}) {
  const a = menuEl.getBoundingClientRect();
  mutate();
  if (reducedMotion() || menuEl.classList.contains('hidden')) return;
  const b = menuEl.getBoundingClientRect();
  if (Math.abs(a.width - b.width) >= 1 || Math.abs(a.height - b.height) >= 1) {
    menuEl.classList.add('lm-morphing');
    const anim = menuEl.animate([{ width: a.width + 'px', height: a.height + 'px' }, { width: b.width + 'px', height: b.height + 'px' }], { duration: LM_MOTION.morph, easing: APPLE_EASE });
    const end = () => menuEl.classList.remove('lm-morphing');
    anim.onfinish = end; anim.oncancel = end;
  }
  // le nouveau contenu glisse en place pendant que la fenêtre change de taille
  [...menuEl.children].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
    { duration: LM_MOTION.morph, delay: stagger ? Math.min(i, 8) * 22 : 0, easing: APPLE_EASE, fill: 'backwards' }));
}
// Réglages de l'IA locale (engrenage du menu) : dossier des prochains modèles téléchargés
async function renderLocalSettings(tab, menuEl) {
  const d0 = await api.modelsDirs(); // lu avant le changement : la fenêtre passe directement au contenu complet
  lmMorph(menuEl, () => {
    menuEl.innerHTML = '';
    const head = h('div', 'lm-head lm-head-row');
    const back = h('button', 'lm-brush'); back.title = 'Retour'; back.textContent = '←';
    back.onclick = async (e) => {
      e.stopPropagation();
      const [r, rr] = await Promise.all([api.localModels(), api.hwRecommend().catch(() => null)]);
      lmMorph(menuEl, () => fillLocalMenu(tab, menuEl, r, rr), { stagger: true });
    };
    head.append(back, h('span', '', 'Réglages · IA locale'));
    menuEl.appendChild(head);
    const box = h('div', 'lm-set');
    menuEl.appendChild(box);
    const draw = (d) => {
      box.innerHTML = '';
      box.appendChild(h('div', 'lm-set-label', 'Emplacement des modèles téléchargés'));
      const p = h('div', 'lm-set-path', d.download); p.title = d.download;
      box.appendChild(p);
      const acts = h('div', 'lm-set-acts');
      const pick = h('button', 'lib-btn', 'Choisir un dossier…');
      pick.onclick = async (e) => { e.stopPropagation(); const r = await api.modelsPickDownload(); if (r) { lmMorph(menuEl, () => draw(r)); toast(`Les prochains modèles seront téléchargés dans ${r.download}`); } };
      const open = h('button', 'lib-btn ghost2'); open.title = 'Ouvrir ce dossier'; open.appendChild(svg('folder'));
      open.onclick = (e) => { e.stopPropagation(); api.openPath(d.download); };
      acts.append(pick, open);
      box.appendChild(acts);
      box.appendChild(h('small', 'lm-set-note', 'Les modèles déjà installés restent où ils sont et continuent de fonctionner.'));
    };
    draw(d0);
  }, { stagger: true });
}

async function toggleLocalMenu(tab, menuEl) {
  if (!menuEl.classList.contains('hidden')) { menuEl.classList.add('hidden'); return; }
  // liste et IA conseillée demandées ensemble : la fenêtre s'ouvre directement avec son contenu complet si la réponse est rapide
  const ready = Promise.all([api.localModels(), api.hwRecommend().catch(() => null)]);
  const quick = await Promise.race([ready, new Promise(res => setTimeout(() => res(null), 250))]);
  if (quick) { fillLocalMenu(tab, menuEl, ...quick); lmOpen(menuEl); return; }
  // démarrage du moteur (plus long) : message d'attente, puis passage en douceur à la liste
  menuEl.innerHTML = '';
  const wait = h('div', 'lm-msg'); wait.append(h('span', 'spin'), document.createTextNode('Recherche des IA installées… (démarrage du moteur si besoin)'));
  menuEl.appendChild(wait);
  lmOpen(menuEl);
  const [r, rr] = await ready;
  lmMorph(menuEl, () => fillLocalMenu(tab, menuEl, r, rr), { stagger: true });
}
function fillLocalMenu(tab, menuEl, r, rr) {
  menuEl.innerHTML = '';
  const head = h('div', 'lm-head lm-head-row');
  head.appendChild(h('span', '', `IA installées sur cet ordinateur${r.engine ? ' · ' + r.engine : ''}`));
  if (api.modelsDirs) {
    const gear = h('button', 'lm-brush lm-gear'); gear.title = 'Réglages de l’IA locale (emplacement des modèles)'; gear.appendChild(svg('gear'));
    gear.onclick = (e) => { e.stopPropagation(); renderLocalSettings(tab, menuEl); };
    head.appendChild(gear);
  }
  menuEl.appendChild(head);
  if (!r.ok) menuEl.appendChild(h('div', 'lm-msg', r.error || 'IA locale indisponible.'));
  if (!r.ok && r.missing === 'engine') {
    const ib = h('button', ''); ib.append(document.createTextNode('Installer le moteur llama.cpp'), h('small', '', 'depuis GitHub (version officielle), sans droits administrateur'));
    ib.onclick = (e) => { e.stopPropagation(); installEngine(tab, menuEl, ib); };
    menuEl.appendChild(ib);
  }
  else if (!r.models.length) menuEl.appendChild(h('div', 'lm-msg', 'Aucun modèle installé pour l’instant.'));
  for (const m of r.models || []) menuEl.appendChild(localModelRow(tab, menuEl, m));
  // IA conseillée pour cet ordinateur (d'après ses composants)
  if (rr) { const recBox = h('div', 'lm-rec'); menuEl.appendChild(recBox); renderRec(tab, menuEl, recBox, rr); }
  menuEl.appendChild(h('div', 'lm-sep'));
  const lib = h('button', ''); lib.append(document.createTextNode('Bibliothèque de modèles…'), h('small', '', 'trouver et installer'));
  lib.onclick = () => { menuEl.classList.add('hidden'); openLibrary(tab); };
  menuEl.appendChild(lib);
}
function renderRec(tab, menuEl, box, rr) {
  const { rec, installed, hw } = rr;
  box.innerHTML = '';
  const gpu = hw.gpus.filter(g => g.vendor !== 'intel').map(g => `${g.name} ${g.vramGB} Go`).join(' + ') || 'aucune carte graphique dédiée';
  box.title = `Ordinateur : ${hw.cpu} · ${hw.threads} cœurs · ${hw.ramGB} Go de mémoire · ${gpu}${hw.freeGB !== null ? ` · ${hw.freeGB} Go libres` : ''}`;
  if (installed) {
    if (tab.local === rec.model) { box.appendChild(h('div', 'lm-msg', `★ Vous utilisez l’IA conseillée pour cet ordinateur (${rec.params}).`)); return; }
    const b = h('button', ''); b.append(document.createTextNode(`★ IA conseillée : ${aliasOf(rec.model)}`), h('small', '', `${rec.params} · ${rec.why}`));
    b.onclick = () => { menuEl.classList.add('hidden'); setLocal(tab, rec.model); };
    box.appendChild(b);
    return;
  }
  const b = h('button', ''); b.append(document.createTextNode(`★ Installer l’IA conseillée : ${rec.model}`), h('small', '', `${rec.params} · ${rec.dl} Go à télécharger · ${rec.why}`));
  b.onclick = async (e) => {
    e.stopPropagation();
    if (b.disabled) return;
    b.disabled = true;
    const small = $('small', b);
    const off = api.onLibraryProgress((p) => { if (p.model === rec.model && p.total) small.textContent = `Téléchargement… ${Math.round(p.completed / p.total * 100)} %`; });
    const r = await api.libraryPull(rec.model);
    off();
    if (!r || !r.ok) { b.disabled = false; small.textContent = `Échec : ${(r && r.error) || 'erreur inconnue'} — cliquer pour réessayer`; return; }
    api.setConfig({ recommended: rec.model }); S.cfg.recommended = rec.model;
    toast(`${rec.model} est installée : c’est maintenant l’IA de cet onglet.`);
    menuEl.classList.add('hidden');
    setLocal(tab, rec.model);
  };
  box.appendChild(b);
}
// Téléchargement + installation du moteur llama.cpp (release officielle), avec la progression dans le bouton
async function installEngine(tab, menuEl, btn) {
  if (btn.disabled) return;
  btn.disabled = true;
  const small = $('small', btn);
  small.textContent = 'Téléchargement…';
  const off = api.onSetupProgress((p) => {
    if (p.what !== 'engine') return;
    small.textContent = p.installing ? 'Installation… (1 à 2 minutes)' : p.total ? `Téléchargement… ${Math.round(p.got / p.total * 100)} %` : `Téléchargement… ${Math.round(p.got / 1048576)} Mo`;
  });
  const r = await api.installComponent('engine');
  off();
  if (!r.ok) { toast(r.error, true); btn.disabled = false; small.textContent = 'réessayer'; return; }
  toast('Le moteur llama.cpp est installé : choisissez une IA dans la bibliothèque de modèles.');
  menuEl.classList.add('hidden');
  toggleLocalMenu(tab, menuEl);
}
// Change d'IA SANS changer de conversation : le moteur est relancé en reprenant la même session.
function setLocal(tab, name) {
  if ((tab.local || null) === (name || null)) return;
  tab.local = name;
  applyLocalUI(tab, name);
  tab.perf = null;
  if (!name && PF.tab === tab) closePerf();
  const label = `IA ${aliasOf(name)}`;
  if (!tab.hasMessages || !tab.sessionId) restartEngine(tab, false);
  else if (tab.ephemeral) { sysLine(tab, `${label} — session éphémère : rien n’est enregistré, la conversation repart de zéro.`); restartEngine(tab, false); }
  else { sysLine(tab, `${label} — la conversation continue.`); restartEngine(tab, true); }
  if (name) warmLocal(tab, name);
}
// Relance le moteur de l'onglet (keep = reprendre la même session).
// Comme newConversation, l'opération est posée dans tab.starting : un message envoyé entre-temps l'attend.
function restartEngine(tab, keep) {
  tab.restarting = true; tab.alive = false; tab.queued = 0; tab.waiting = 0;
  if (!keep) tab.sessionId = null;
  // la taille du contexte dépend de l'IA : elle sera re-mesurée à la 1re réponse
  tab.ctx = 0;
  hideTyping(tab); updateSendBtn(tab); updateStatus();
  const prev = tab.starting;
  const run = (async () => {
    if (prev) await prev.catch(() => {});
    await api.chatStop(tab.id);
    tab.restarting = false;
    return startChatImpl(tab);
  })();
  const wrapped = run.finally(() => { if (tab.starting === wrapped) tab.starting = null; });
  tab.starting = wrapped;
  return wrapped;
}
function warmLocal(tab, name) {
  toast(`IA locale : chargement de ${aliasOf(name)} en mémoire…`);
  tab.warming = api.localWarm(name).then((r) => {
    if (!r.ok) toast(`IA locale indisponible : ${r.error}`, true);
    else if (r.reused) toast(`${aliasOf(name)} est déjà chargé : réutilisé tel quel.`);
    else {
      const opt = r.ctx ? ` · contexte ${r.ctx.toLocaleString('fr-FR')} tokens${r.fit === 'gpu' ? ', 100 % carte graphique' : r.fit === 'partiel' ? ', en partie sur le processeur (modèle trop gros)' : ''}${r.fixed ? ' (réglage du modèle)' : ''}` : '';
      toast(`${aliasOf(name)} est prêt${r.seconds > 1 ? ` (chargé en ${r.seconds} s)` : ''}${opt}.`);
    }
    return r;
  });
  return tab.warming;
}
// Met l'interface de l'onglet à jour pour l'IA choisie : bouton, sélecteurs, mode de permission, moniteur.
function applyLocalUI(tab, name) {
  tab.localBtn.classList.toggle('active', !!name);
  $('.local-label', tab.localBtn).textContent = name ? `IA locale · ${aliasOf(name)}` : 'IA locale';
  tab.selModel.value = name ? 'local' : tab.model;
  tab.selModel.parentElement.classList.toggle('dim', !!name);
  // Mode « auto » : remplacé par « Accepter les modifications » (les commandes demandent l'accord)
  const autoOpt = tab.selMode.querySelector('option[value="auto"]');
  if (name) {
    tab.prevMode = tab.mode;
    if (tab.mode === 'auto') tab.mode = 'acceptEdits';
    autoOpt.hidden = true;
  } else {
    autoOpt.hidden = false;
    if (tab.prevMode) tab.mode = tab.prevMode;
    tab.prevMode = null;
  }
  tab.selMode.value = tab.mode;
  // moniteur : actif seulement avec une IA locale
  tab.perfBtn.disabled = !name;
  if (tab.unloadBtn) tab.unloadBtn.disabled = !name;
  tab.perfBtn.title = name ? 'Performances de l’IA locale' : 'Performances de l’IA (disponible avec une IA locale)';
}

function showEmpty(tab) {
  const box = h('div', 'empty-chat');
  const img = h('img'); img.src = '../assets/icon.png';
  const quick = tab.ephemeral || tab.cwd.startsWith(S.cfg.sessionsDir + '\\');
  let sub;
  if (tab.ephemeral) { sub = h('span', 'eph-badge'); sub.append(svg('incognito'), document.createTextNode('Session éphémère — tout sera oublié à la fermeture')); }
  else sub = h('div', 'muted', quick ? 'Cliquez sur une idée ci-dessous ou écrivez votre question en bas.' : basename(tab.cwd));
  box.append(img, h('h2', '', 'Bonjour ! Que puis-je faire pour vous ?'), sub);
  const sug = h('div', 'suggestions');
  const list = [
    ['📷 Que montre ma photo ?', 'Que vois-tu sur cette image ? Décris-la simplement, en quelques phrases.', true],
    ['✉️ M’aider à écrire une lettre', 'Aide-moi à écrire une lettre. Pose-moi d’abord les questions nécessaires (à qui, pourquoi), une à la fois.'],
    ['📄 M’expliquer un courrier', 'Explique-moi simplement ce courrier : de quoi il s’agit, ce qu’on me demande, et ce que je dois faire.', true],
    ['💬 Poser une question', ''],
  ];
  for (const [label, prompt, pick] of list) {
    const b = h('button', '', label);
    b.onclick = async () => {
      if (pick) { const n = await tab.pickFiles(); if (!n) return; }
      if (!prompt) { tab.ta.focus(); return; }
      tab.ta.value = L(prompt); tab.autosize(); sendPrompt(tab);
    };
    sug.appendChild(b);
  }
  box.appendChild(sug);
  tab.thread.appendChild(box);
  tab.emptyEl = box;
}

// Un seul démarrage de session à la fois par onglet (évite qu'un 2e démarrage tue le 1er)
function startChat(tab) {
  if (!tab.starting) tab.starting = startChatImpl(tab).finally(() => { tab.starting = null; });
  return tab.starting;
}
async function startChatImpl(tab) {
  tab.stderr = '';
  const r = await api.chatStart({ tabId: tab.id, cwd: tab.cwd, model: tab.model, permissionMode: tab.mode, resume: tab.ephemeral ? null : tab.sessionId, ephemeral: tab.ephemeral, local: tab.local || null });
  if (!r.ok) {
    const hint = r.missing === 'engine' ? ' Ouvrez le menu « IA » pour installer le moteur llama.cpp.' : '';
    sysLine(tab, `Impossible de lancer l’IA : ${r.error}${hint}`, true);
    return false;
  }
  tab.alive = true; tab.started = true;
  tab.localCtx = r.localCtx || null; // contexte réel du modèle local choisi
  if (r.shared && r.local && r.local !== tab.local) { tab.local = r.local; applyLocalUI(tab, r.local); } // session déjà ouverte sur un autre écran : même IA
  updateStatus();
  return true;
}

// Nouvelle conversation : l'arrêt de l'ancienne session et le démarrage de la nouvelle forment une
// seule opération (tab.starting), posée immédiatement : un message envoyé entre-temps l'attend.
function newConversation(tab) {
  tab.restarting = true; tab.alive = false;
  tab.sessionId = null; tab.hasMessages = false; tab.tools.clear(); tab.streamed.clear();
  tab.group = null; tab.cur = null; tab.queued = 0; tab.waiting = 0; tab.cost = 0; tab.ctx = 0;
  tab.thread.innerHTML = '';
  setTabTitle(tab, tab.ephemeral ? 'Session éphémère' : 'Nouveau chat');
  showEmpty(tab);
  updateStatus(); renderHistory();
  const prev = tab.starting;
  const run = (async () => {
    if (prev) await prev.catch(() => {});
    await api.chatStop(tab.id);
    tab.restarting = false;
    return startChatImpl(tab);
  })();
  tab.starting = run.finally(() => { if (tab.starting === wrapped) tab.starting = null; });
  const wrapped = tab.starting;
  return wrapped;
}

function control(tab, request) {
  return api.chatSend(tab.id, { type: 'control_request', request_id: rid(), request });
}
function interrupt(tab) {
  if (!tab.alive || tab.queued <= 0) return;
  tab.interrupted = true;
  control(tab, { subtype: 'interrupt' });
  sysLine(tab, 'Interruption demandée…');
}
function updateSendBtn(tab) {
  const busy = tab.queued > 0;
  tab.stopBtn.classList.toggle('hidden', !busy);
  tab.sendBtn.disabled = !tab.ta.value.trim() && !tab.atts.length;
}

async function addAttachment(tab, file) {
  const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
  const m = /^data:([^;]+);base64,(.*)$/.exec(url);
  if (m) addAttachmentData(tab, m[1], m[2]);
}
// Réduction automatique : une image plus grande que 1600 px (côté le plus long) ou plus lourde que 3,5 Mo est
// redessinée à 1600 px. Les IA de vision réduisent de toute façon les images : c'est plus rapide, sans perte utile.
// PNG gardé pour les captures d'écran (texte net), JPEG de bonne qualité pour les photos.
const IMG_MAX_SIDE = 1600;
async function shrinkImage(mime, data) {
  try {
    const bytes = Math.round(data.length * 0.75);
    // décodage direct (fetch sur une image en mémoire est bloqué par la politique de sécurité de la page)
    const raw = atob(data), arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    const bmp = await createImageBitmap(new Blob([arr], { type: mime }));
    const big = Math.max(bmp.width, bmp.height);
    const keep = /^image\/(png|jpeg|gif|webp)$/.test(mime); // formats lus par toutes les IA ; sinon (BMP…) converti
    if (big <= IMG_MAX_SIDE && bytes <= 3.5 * 1048576 && keep) { bmp.close(); return { mime, data }; }
    const k = Math.min(1, IMG_MAX_SIDE / big);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const toB64 = (type, q) => c.toDataURL(type, q).split(',')[1];
    let outMime = mime === 'image/png' ? 'image/png' : 'image/jpeg';
    let out = toB64(outMime, 0.9);
    if (outMime === 'image/png' && out.length * 0.75 > 3.5 * 1048576) { outMime = 'image/jpeg'; out = toB64(outMime, 0.9); }
    return { mime: outMime, data: out };
  } catch { return { mime, data }; } // image illisible par le navigateur : envoyée telle quelle
}
async function addAttachmentData(tab, mime, data) {
  ({ mime, data } = await shrinkImage(mime, data));
  const url = `data:${mime};base64,${data}`;
  const att = { mime, data, url };
  tab.atts.push(att);
  const chip = h('div', 'att');
  const img = h('img'); img.src = url;
  const x = h('button'); x.appendChild(svg('x'));
  x.onclick = () => { tab.atts.splice(tab.atts.indexOf(att), 1); chip.remove(); updateSendBtn(tab); };
  chip.append(img, x);
  tab.attBox.appendChild(chip);
  updateSendBtn(tab);
}
// Document joint (PDF, Word, Excel, PowerPoint, texte…) : gardé par son chemin, lu au moment de l'envoi
const DOC_EXTS = ['pdf', 'docx', 'xlsx', 'xlsm', 'pptx', 'csv', 'tsv', 'txt', 'md', 'json', 'xml', 'html', 'htm', 'log', 'ini', 'yaml', 'yml',
  'js', 'ts', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'sh', 'ps1', 'bat', 'cmd', 'css', 'sql', 'ma'];
const isDoc = (name) => DOC_EXTS.includes(String(name).split('.').pop().toLowerCase());
function addDocAttachment(tab, filePath, name) {
  const att = { doc: true, path: filePath, name: name || filePath.split(/[\\/]/).pop() };
  tab.atts.push(att);
  const chip = h('div', 'att att-doc'); chip.title = filePath;
  const ext = att.name.split('.').pop().toUpperCase().slice(0, 4);
  chip.append(h('span', 'att-ext', ext), h('span', 'att-name', att.name));
  const x = h('button'); x.appendChild(svg('x'));
  x.onclick = () => { tab.atts.splice(tab.atts.indexOf(att), 1); chip.remove(); updateSendBtn(tab); };
  chip.appendChild(x);
  tab.attBox.appendChild(chip);
  updateSendBtn(tab);
}

// Avant l'envoi : une IA doit être choisie (la dernière utilisée, sinon l'IA intégrée, sinon la première installée).
// Si la préparation du premier lancement est en cours, le message l'attend.
async function ensureUsableAI(tab) {
  if (tab.local) return;
  if (S.firstRunPromise) {
    const l = sysLine(tab, 'Préparation de NyroxDebrid en cours (installation de l’IA intégrée) : votre message partira dès qu’elle sera terminée…');
    await S.firstRunPromise.catch(() => {});
    l.remove();
    if (tab.local) return;
  }
  const r = await api.localModels();
  if (!r.ok || !r.models || !r.models.length || tab.local) return;
  const last = await api.localLast();
  const builtin = r.models.find(m => m.name === S.cfg.builtin || m.name === S.cfg.builtin + ':latest');
  const pick = r.models.some(m => m.name === last) ? last : builtin ? builtin.name : r.models[0].name;
  setLocal(tab, pick);
}

async function sendPrompt(tab) {
  const text = tab.ta.value.trim();
  if (!text && !tab.atts.length) return;
  if (tab.sending) return; // double Entrée pendant la préparation
  tab.sending = true;
  try { await ensureUsableAI(tab); } finally { tab.sending = false; }
  if (tab.starting) await tab.starting;
  if (!tab.alive) { const ok = await startChat(tab); if (!ok) return; }
  // IA locale déchargée pendant que la fenêtre était fermée : on attend son rechargement
  if (tab.local && (S.rewarm || S.localReleased)) {
    if (!S.rewarm) S.rewarm = api.localWarm(tab.local).then(() => { S.localReleased = false; S.manualRelease = false; S.rewarm = null; updateUnloadBtns(); });
    sysLine(tab, 'Rechargement de l’IA locale…');
    await S.rewarm;
  }
  const atts = tab.atts.slice();
  tab.ta.value = ''; tab.atts = []; tab.attBox.innerHTML = ''; tab.autosize();
  const docs = atts.filter(a => a.doc);
  let imgs = atts.filter(a => !a.doc).map(a => ({ mime: a.mime, data: a.data, label: `image ${atts.filter(x => !x.doc).indexOf(a) + 1} jointe` }));
  addUserMsg(tab, docs.length ? `${text}${text ? '\n\n' : ''}📎 ${docs.map(d => d.name).join(' · ')}` : text, imgs.map(a => `data:${a.mime};base64,${a.data}`));
  let content = [];
  // Documents joints : contenu lu par NyroxDebrid et inclus dans le message (place partagée selon le contexte de l'IA)
  if (docs.length) {
    const ctx = tab.localCtx || S.cfg.localCtx || 32768;
    const budget = Math.max(4000, Math.min(120000, Math.floor(ctx * 3 * 0.45 / docs.length))); // ~3 caractères par token, ~45 % du contexte
    const line = sysLine(tab, `Lecture de ${docs.length > 1 ? `${docs.length} documents` : docs[0].name}…`);
    for (const d of docs) {
      const r = await api.readFile(d.path, budget);
      if (!r.ok) { sysLine(tab, `${d.name} : ${r.error}.`, true); continue; }
      content.push({ type: 'text', text: `[Document joint par l’utilisateur : « ${r.name} » (${r.type}), chemin : ${d.path}]\n\n${r.text}` +
        (r.truncated ? `\n\n[… document trop long, seul le début est inclus : pour lire la suite, utilise l’outil lire_fichier avec ce chemin et l’option « pages »${r.type === 'Excel' ? ' ou « feuille »' : ''}.]` : '') });
      imgs.push(...r.images.map(im => ({ ...im, label: `${r.name}, ${im.label}` })));
      if (r.moreImages) content.push({ type: 'text', text: `[${r.moreImages} autre(s) page(s) scannée(s) de « ${r.name} » non incluses : utilise lire_fichier avec l’option « pages » pour les lire.]` });
    }
    line.remove();
  }
  // IA locale qui ne sait pas lire les images : l'IA intégrée les décrit, la description remplace l'image
  if (tab.local && imgs.length && !(await api.visionHas(tab.local))) {
    const line = sysLine(tab, `Lecture de ${imgs.length > 1 ? `${imgs.length} images` : 'l’image'} par l’IA de vision…`);
    const r = await api.visionDescribe(imgs.map(a => a.data), text);
    line.remove();
    if (r.ok) {
      content.push(...r.descriptions.map((d, i) => ({ type: 'text', text: `[${imgs[i].label} — tu ne la vois pas directement : voici sa description détaillée, faite par l’IA de vision de NyroxDebrid (${r.reader}).]\n${d}` })));
      sysLine(tab, `${imgs.length > 1 ? 'Images décrites' : 'Image décrite'} par ${aliasOf(r.reader)} pour ${aliasOf(tab.local)}, qui ne lit pas les images.`);
    } else sysLine(tab, `Image non transmise : ${r.error}.`, true);
    imgs = [];
  }
  content.unshift(...imgs.map(a => ({ type: 'image', source: { type: 'base64', media_type: a.mime, data: a.data } })));
  if (text) content.push({ type: 'text', text });
  if (!content.length) return;
  tab.lastContent = content; // pour la reprise automatique après une erreur de contexte
  const ok = await api.chatSend(tab.id, { type: 'user', message: { role: 'user', content }, parent_tool_use_id: null });
  if (!ok) { sysLine(tab, "Le message n'a pas pu être envoyé (session arrêtée).", true); return; }
  if ((!tab.hasMessages || tab.titlePending) && text) { setTabTitle(tab, text.replace(/\s+/g, ' ').slice(0, 40)); tab.titlePending = false; nameSession(tab, text); }
  tab.hasMessages = true;
  tab.slash.classList.add('hidden');
  tab.queued++; tab.turnStart = Date.now(); tab.turnCost0 = tab.cost;
  if (tab.local) { tab.perf = newPerf(); if (PF.tab === tab) renderPerf(); }
  showTyping(tab);
  updateSendBtn(tab); updateStatus();
  tab.stick = true; scrollBottom(tab, true);
}

// ---------- IA locale au démarrage ----------
// Paramètres → « IA locale au démarrage » (activé par défaut) : si des IA locales sont installées, le premier
// onglet reprend la dernière utilisée (journal tenu par main.js), puis l'IA fait sa vérification de début de
// session (IA.ma) en arrière-plan, sans attendre le premier message de l'utilisateur.
// La vérification est silencieuse : rien n'apparaît dans le chat (outils, réflexion, texte), sauf en cas de problème.
const BOOT_CHECK = '<nyroxdebrid-demarrage>Démarrage de NyroxDebrid. Fais maintenant, en silence, la vérification de début de session décrite dans IA.ma : c\'est ta vérification pour toute la session, ne la refais pas au premier message de l\'utilisateur. Ne commente pas ce que tu fais. Si tout fonctionne, réponds uniquement par la ligne d\'état « ✓ Local · outils OK · prêt ». Si un outil manque ou échoue, explique le problème en une ou deux phrases et demande à l\'utilisateur s\'il souhaite que tu cherches pourquoi et comment le régler.</nyroxdebrid-demarrage>';
async function startupLocal(tab) {
  const r = await api.localModels(); // démarre le moteur si besoin ; rien à faire s'il n'est pas installé
  if (!r.ok || !r.models || !r.models.length || !S.tabs.includes(tab) || tab.hasMessages || tab.local) return;
  const last = await api.localLast();
  // dernière IA utilisée, sinon l'IA intégrée, sinon la première installée
  const builtin = r.models.find(m => m.name === S.cfg.builtin || m.name === S.cfg.builtin + ':latest');
  const pick = r.models.some(m => m.name === last) ? last : builtin ? builtin.name : r.models[0].name;
  setLocal(tab, pick);
  if (!api.guest) sendBootCheck(tab); // invité : pas d'IA.ma, donc pas de vérification de démarrage
}
async function sendBootCheck(tab) {
  if (tab.starting) await tab.starting;
  if (tab.warming) await tab.warming; // modèle chargé en mémoire
  if (!tab.alive || tab.hasMessages || !S.tabs.includes(tab)) return;
  const ok = await api.chatSend(tab.id, { type: 'user', message: { role: 'user', content: [{ type: 'text', text: cfgVal('uiLang') === 'fr' ? BOOT_CHECK : BOOT_CHECK.replace('« ✓ Local · outils OK · prêt »', '« ✓ Local · tools OK · ready »') }] }, parent_tool_use_id: null });
  if (!ok) return;
  tab.hasMessages = true; tab.titlePending = true;
  tab.booting = true; tab.bootText = '';
  tab.queued++; tab.turnStart = Date.now(); tab.turnCost0 = tab.cost;
  updateSendBtn(tab); updateStatus();
}
// Événements de la vérification silencieuse : rien n'est affiché ; à la fin, toast si tout va bien,
// sinon le message de l'IA (problème + question) apparaît dans le chat.
// Commandes sans aucun effet, autorisées automatiquement pendant la vérification (personne ne peut cliquer « Accepter »)
const SAFE_BOOT_CMD = /^\s*(get-date|date|get-location|pwd|hostname|\$psversiontable(\.psversion)?|\[datetime\]::now|(echo|write-output|write-host)\s+(['"][^'"`$;|&<>]*['"]|[\w .:-]*))\s*;?\s*$/i;
function onBootEvent(tab, m) {
  if (m.type === 'control_request') {
    const r = m.request || {};
    if (r.subtype === 'can_use_tool' && r.tool_name === 'PowerShell' && SAFE_BOOT_CMD.test(String((r.input || {}).command || '')))
      respond(tab, m.request_id, { behavior: 'allow', updatedInput: r.input });
    else if (r.subtype === 'can_use_tool')
      respond(tab, m.request_id, { behavior: 'deny', message: 'Vérification silencieuse : seules la lecture, la recherche et une commande sans effet (par exemple Get-Date) sont testées. Ne considère pas ce refus comme une panne.' });
    else respond(tab, m.request_id, {});
    return;
  }
  if (m.type === 'assistant' && !m.parent_tool_use_id) {
    const t = (m.message.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    if (t) tab.bootText = t;
    return;
  }
  if (m.type !== 'result') return;
  tab.booting = false;
  tab.queued = Math.max(0, tab.queued - 1);
  if (typeof m.total_cost_usd === 'number') tab.cost = Math.max(tab.cost, m.total_cost_usd);
  const text = (tab.bootText || m.result || '').trim();
  const ok = !m.is_error && (!m.subtype || m.subtype === 'success') && /^✓/.test(text);
  if (ok) toast('Votre assistant est prêt.');
  else if (text) { const el = h('div', 'md'); groupBody(tab).appendChild(el); renderMd(el, text, true); tab.group = null; }
  else sysLine(tab, 'La vérification de démarrage de l’IA n’a pas abouti.', true);
  if (tab.queued === 0) hideTyping(tab);
  updateSendBtn(tab); updateStatus();
}

// ---------- Rendu des messages ----------
function removeEmpty(tab) { if (tab.emptyEl) { tab.emptyEl.remove(); tab.emptyEl = null; } }
function scrollBottom(tab, force) {
  if (!force && !tab.stick) return;
  requestAnimationFrame(() => { tab.scroller.scrollTop = tab.scroller.scrollHeight; });
}
function addUserMsg(tab, text, imgs = []) {
  removeEmpty(tab); hideTyping(tab);
  tab.group = null;
  const m = h('div', 'msg user');
  if (imgs.length) { const box = h('div', 'imgs'); for (const u of imgs) { const i = h('img'); i.src = u; box.appendChild(i); } m.appendChild(box); }
  if (text) m.appendChild(h('div', 'bubble', text));
  tab.thread.appendChild(m);
  scrollBottom(tab);
}
function groupBody(tab) {
  if (tab.group && tab.group.isConnected) return tab.group;
  removeEmpty(tab);
  const m = h('div', 'msg assistant');
  m.append(h('div', 'avatar'), h('div', 'body'));
  insertBeforeTyping(tab, m);
  tab.group = m.lastChild;
  return tab.group;
}
function insertBeforeTyping(tab, node) {
  if (tab.typingEl && tab.typingEl.isConnected) tab.thread.insertBefore(node, tab.typingEl);
  else tab.thread.appendChild(node);
}
function sysLine(tab, text, err) {
  removeEmpty(tab);
  const s = h('div', 'sys' + (err ? ' err' : ''), text);
  insertBeforeTyping(tab, s);
  scrollBottom(tab);
  return s;
}
function showTyping(tab, label) {
  if (!tab.typingEl) {
    tab.typingEl = h('div', 'typing');
    const d = h('span', 'dots'); d.append(h('i'), h('i'), h('i'));
    tab.typingEl.append(d, h('span', '', ''));
  }
  tab.typingEl.lastChild.textContent = label || (tab.local ? `${aliasOf(tab.local)} réfléchit…` : 'L’IA réfléchit…');
  tab.thread.appendChild(tab.typingEl);
  scrollBottom(tab);
}
function hideTyping(tab) { if (tab.typingEl) tab.typingEl.remove(); }

function addThinking(body, text) {
  const d = h('details', 'thinking');
  const s = h('summary'); s.append(svg('brain'), document.createTextNode('Réflexion'));
  const b = h('div', 'th-body', text || '');
  d.append(s, b);
  body.appendChild(d);
  return { el: d, bodyEl: b };
}

// ---------- Cartes d'outils ----------
function relPath(tab, p) {
  if (!p) return '';
  const c = tab.cwd.replace(/[\\/]+$/, '');
  return p.toLowerCase().startsWith(c.toLowerCase()) ? p.slice(c.length).replace(/^[\\/]/, '') || p : p;
}
function toolSummary(tab, name, i) {
  if (!i) return '';
  switch (name) {
    case 'Bash': case 'PowerShell': return (i.description ? i.description + ' — ' : '') + (i.command || '').split('\n')[0];
    case 'Read': case 'Write': case 'Edit': case 'MultiEdit': return relPath(tab, i.file_path);
    case 'NotebookEdit': return relPath(tab, i.notebook_path);
    case 'Glob': return i.pattern + (i.path ? ` dans ${relPath(tab, i.path)}` : '');
    case 'Grep': return `"${i.pattern}"` + (i.path ? ` dans ${relPath(tab, i.path)}` : '') + (i.glob ? ` (${i.glob})` : '');
    case 'WebFetch': return i.url;
    case 'WebSearch': return i.query;
    case 'memoire_chercher': return i.requete || '';
    case 'memoire_noter': return `${i.remplace ? 'Mise à jour · ' : ''}${MEM_LABEL[i.type] || i.type}${i.sujet ? ' · ' + i.sujet : ''} — ${i.texte || ''}`;
    case 'memoire_oublier': return `${i.texte || i.id} — ${i.raison || ''}`;
    case 'TodoWrite': { const t = i.todos || []; return `${t.filter(x => x.status === 'completed').length}/${t.length} terminées`; }
    case 'Task': case 'Agent': return i.description || i.subagent_type || '';
    case 'Skill': return i.skill || '';
    default: { const v = Object.values(i).find(x => typeof x === 'string'); return v ? v.split('\n')[0] : ''; }
  }
}
function pathChip(p, label) {
  const c = h('div', 'path-chip'); c.title = 'Ouvrir le fichier'; c.append(svg('file'), document.createTextNode(label || p));
  c.onclick = () => api.openPath(p);
  return c;
}
function section(label, content) {
  const s = h('div', 'tool-sec');
  if (label) s.appendChild(h('div', 'tool-sec-label', label));
  if (content) s.appendChild(content);
  return s;
}
function preOut(text, cls = 'out', limit = 4000) {
  const wrap = h('div');
  const pre = h('pre', cls);
  const full = String(text ?? '');
  pre.textContent = full.length > limit ? full.slice(0, limit) + '\n…' : full;
  wrap.appendChild(pre);
  if (full.length > limit) {
    const b = h('button', 'more-btn', `Afficher tout (${full.length.toLocaleString('fr-FR')} caractères)`);
    b.onclick = () => { pre.textContent = full; b.remove(); };
    wrap.appendChild(b);
  }
  return wrap;
}
function renderToolInput(tab, name, i) {
  const frag = h('div');
  if (!i) return frag;
  switch (name) {
    case 'memoire_noter': case 'memoire_oublier': {
      const card = h('div', 'mem-note mem-' + (i.type || 'oubli'));
      const top = h('div', 'mem-top');
      top.append(h('span', 'mem-chip', name === 'memoire_oublier' ? 'À oublier' : (MEM_LABEL[i.type] || i.type)));
      if (i.sujet) top.append(h('span', 'mem-subj', i.sujet));
      card.append(top);
      if (i.ancien) card.append(h('div', 'mem-old', i.ancien));
      card.append(h('div', 'mem-text', i.texte || ''));
      if (i.raison) card.append(h('div', 'muted small', 'Raison : ' + i.raison));
      frag.appendChild(card); break;
    }
    case 'Bash': case 'PowerShell': frag.appendChild(preOut(i.command, 'cmd', 6000)); break;
    case 'Edit':
      frag.append(pathChip(i.file_path, relPath(tab, i.file_path)), diffEl(i.old_string, i.new_string)); break;
    case 'MultiEdit':
      frag.appendChild(pathChip(i.file_path, relPath(tab, i.file_path)));
      for (const e of i.edits || []) { const d = diffEl(e.old_string, e.new_string); d.style.marginBottom = '6px'; frag.appendChild(d); }
      break;
    case 'Write': {
      frag.appendChild(pathChip(i.file_path, relPath(tab, i.file_path)));
      const lines = (i.content || '').split('\n');
      const d = h('div', 'diff');
      for (const l of lines.slice(0, 200)) d.appendChild(h('div', 'add', l));
      if (lines.length > 200) d.appendChild(h('div', 'ctx', `… ${lines.length - 200} lignes de plus`));
      frag.appendChild(d); break;
    }
    case 'Read': {
      frag.appendChild(pathChip(i.file_path, relPath(tab, i.file_path)));
      if (i.offset || i.limit) frag.appendChild(h('div', 'muted small', `Lignes ${i.offset || 1} → ${(i.offset || 1) + (i.limit || 0)}`));
      break;
    }
    case 'TodoWrite': {
      const box = h('div', 'todos');
      for (const t of i.todos || []) {
        const row = h('div', 'todo ' + (t.status || 'pending'));
        row.append(h('span', 'box'), h('span', '', t.status === 'in_progress' && t.activeForm ? t.activeForm : t.content));
        box.appendChild(row);
      }
      frag.appendChild(box); break;
    }
    case 'ExitPlanMode': { const md = h('div', 'md'); renderMd(md, i.plan || '', true); frag.appendChild(md); break; }
    case 'Task': case 'Agent': {
      if (i.subagent_type) frag.appendChild(h('div', 'muted small', `Agent : ${i.subagent_type}`));
      frag.appendChild(preOut(i.prompt || '', 'out', 1500)); break;
    }
    default: frag.appendChild(preOut(JSON.stringify(i, null, 2), 'out', 3000));
  }
  return frag;
}
const AUTO_OPEN = new Set(['Edit', 'MultiEdit', 'Write', 'TodoWrite', 'ExitPlanMode', 'memoire_noter', 'memoire_oublier']);

function createToolCard(tab, id, name, parentBody) {
  const [label, icon] = toolMeta(name);
  const el = h('div', 'tool');
  const head = h('div', 'tool-head');
  const ico = h('div', 'tool-ico'); ico.appendChild(svg(icon));
  const nm = h('span', 'tool-name', label);
  const sum = h('span', 'tool-sum');
  const st = h('span', 'tool-status'); st.appendChild(h('span', 'spin'));
  const chev = svg('chev'); chev.classList.add('chev');
  head.append(ico, nm, sum, st, chev);
  const body = h('div', 'tool-body');
  const inSec = h('div'); const subSec = h('div'); const outSec = h('div');
  body.append(inSec, subSec, outSec);
  el.append(head, body);
  head.onclick = () => el.classList.toggle('open');
  (parentBody || groupBody(tab)).appendChild(el);
  const card = { id, name, el, head, chev, sum, st, inSec, subSec, outSec, input: null, done: false };
  tab.tools.set(id, card);
  if (name === 'generer_image') card.gen = genPlaceholder(el, tab);
  scrollBottom(tab);
  return card;
}
// ---------- Image générée par l'IA ----------
// Pendant la génération : lampe à lave, purement décorative. Ensuite l'image, montrée sans être enregistrée sur le PC.
// Bulles au hasard : chauffées en bas elles montent, refroidies en haut elles redescendent, et fusionnent en se touchant.
// Calculée sur une toute petite image agrandie (~100 px, 30 images/s) : la carte graphique reste libre pour la génération.
function lavaLamp(box) {
  const cv = h('canvas', 'gen-lava'), g = cv.getContext('2d'), rnd = (x, y) => x + Math.random() * (y - x);
  // Couleurs du thème en cours, relues chaque seconde (thème ou couleur d'accent changés pendant la génération) : l'accent, sa
  // version claire, sa version profonde, et la teinte des panneaux quand le thème en a une (violet pour Nébuleuse, bleu pour Océan…)
  let tints = [], bg = [0, 0, 0], light = false, read = -1e9;
  const theme = (now) => {
    if (now - read < 1000) return; read = now;
    const css = getComputedStyle(document.documentElement);
    const rgb = (v) => { g.fillStyle = '#000'; g.fillStyle = css.getPropertyValue(v).trim(); const s = g.fillStyle; if (s[0] === '#') return hexRgb(s); return (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
    const a = rgb('--accent'), p = rgb('--panel-3'), top = Math.max(...p), low = Math.min(...p);
    bg = rgb('--bg'); light = bg[0] + bg[1] + bg[2] > 380;
    const deep = a.map((x, i) => light ? x + (bg[i] - x) * .45 : x * .55), hue = p.map(x => (x - low * .8) / (top - low * .8 || 1) * 190);
    tints = [a, rgb('--accent-2'), deep, top - low > top * .35 ? hue : a];
  };
  // réparties sur toute la largeur, et chaque teinte du thème toujours présente ; tout le reste est au hasard
  const x0 = Math.random(), c0 = Math.floor(Math.random() * 4);
  const drops = Array.from({ length: 9 }, (_, i) => ({ x: .14 + .72 * ((x0 + i * .618) % 1), y: rnd(.05, 1), r: rnd(.055, .135), v: 0, heat: rnd(-1, 1), pace: rnd(.6, 1.4), sway: rnd(0, 6.3), c: (c0 + i) % 4 }));
  let W = 0, H = 0, px = null, last = 0, seen = false;
  const step = (dt, t) => { for (const d of drops) {
    d.heat = Math.max(-1, Math.min(1, d.heat + dt * d.pace * (d.y > .82 ? .55 : d.y < .18 ? -.55 : 0)));
    d.v += dt * (-d.heat * .11 * d.pace - d.v * .8);
    d.y = Math.max(-.04, Math.min(1.04, d.y + d.v * dt)); d.x = Math.max(.06, Math.min(.94, d.x + Math.sin(t * .23 * d.pace + d.sway) * .018 * dt));
  } };
  const draw = (now = 0) => {
    theme(now);
    const k = (box.clientHeight / box.clientWidth) || 1, w = 100, hh = Math.max(40, Math.min(200, Math.round(100 * k)));
    if (w !== W || hh !== H) { W = cv.width = w; H = cv.height = hh; px = g.createImageData(W, H); }
    for (let j = 0, p = 0; j < H; j++) for (let i = 0; i < W; i++, p += 4) {
      const x = i / W, y = j / H; let f = 0, s = 1e-9, r = 0, gr = 0, bl = 0;
      for (const d of drops) { const dx = x - d.x, dy = (y - d.y) * k, q = d.r * d.r / (dx * dx + dy * dy + .0004), q2 = q * q; f += q; s += q2; const c = tints[d.c]; r += q2 * c[0]; gr += q2 * c[1]; bl += q2 * c[2]; }
      let e = Math.max(0, Math.min(1, (f - .82) / .36)); e = e * e * (3 - 2 * e); // bord doux de la bulle
      const glow = Math.min(.09, f * f * .12), lit = light ? 1 : .78 + .3 * (1 - y), m = e + (1 - e) * glow; // lueur très légère autour, plus claire vers le haut
      px.data[p] = bg[0] * (1 - m) + r / s * lit * m; px.data[p + 1] = bg[1] * (1 - m) + gr / s * lit * m; px.data[p + 2] = bg[2] * (1 - m) + bl / s * lit * m; px.data[p + 3] = 255;
    }
    g.putImageData(px, 0, 0);
  };
  const loop = (now) => {
    if (cv.isConnected) seen = true; else if (seen) return; // retirée de la page : arrêt
    requestAnimationFrame(loop);
    if (now - last < 32 || document.hidden || !box.clientWidth) return;
    step(Math.min(.05, (now - last) / 1000), now / 1000); last = now; draw(now);
  };
  if (reducedMotion()) requestAnimationFrame(draw); else requestAnimationFrame(loop);
  return cv;
}
function genPlaceholder(el, tab) {
  const box = h('div', 'gen-img loading');
  box.append(lavaLamp(box), h('span', 'gen-label', 'Création de l’image…'));
  el.after(box);
  // la place s'ouvre en douceur (hauteur + opacité) au lieu de surgir ; la discussion suit le mouvement
  if (!reducedMotion()) requestAnimationFrame(() => {
    const full = box.offsetHeight; if (!full) return;
    const a = box.animate([{ height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 }, { opacity: .25, offset: .45 }, { height: full + 'px', opacity: 1 }], { duration: 1100, easing: 'cubic-bezier(.45, .05, .25, 1)' });
    const follow = () => { if (tab.stick) tab.scroller.scrollTop = tab.scroller.scrollHeight; if (a.playState === 'running') requestAnimationFrame(follow); };
    follow();
  });
  return box;
}
function genShow(tab, m, replay = false) {
  const card = tab.tools.get(m.tool_use_id), url = `data:${m.mime};base64,${m.data}`;
  let box = card && card.gen;
  if (!box) { box = h('div', 'gen-img'); groupBody(tab).appendChild(box); }
  box.classList.remove('loading'); // tout de suite : la relecture d'une session retire les cadres encore « loading », avant que l'image soit décodée
  if (replay) box.innerHTML = ''; // image déjà connue : ni lave ni long fondu
  const img = new Image(); img.tabIndex = 0; img.onkeydown = (e) => { if (e.key === 'Enter' && !LB.open) openLightbox(img); }; // clic ou Entrée : agrandir
  img.alt = m.label ? 'Capture d’écran' : 'Image générée'; // capture d'écran : pas d'aperçu, l'image arrive tout de suite
  img.onload = () => {
    // la lave continue dessous pendant que l'image se dévoile, puis elle est retirée
    const under = [...box.children]; if (under.length) { box.classList.add('reveal'); img.addEventListener('animationend', () => { under.forEach(x => x.remove()); box.classList.remove('reveal'); }, { once: true }); }
    box.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
    const save = h('a', 'gen-save'); save.appendChild(svg('dl')); save.title = 'Télécharger'; save.setAttribute('aria-label', 'Télécharger'); save.href = url; save.download = `${m.label ? 'capture' : 'image'}-${Date.now()}.${/jpe?g/.test(m.mime) ? 'jpg' : 'png'}`; // Windows demande où l'enregistrer
    box.append(img, save); box.classList.add('shown');
    scrollBottom(tab);
  };
  img.src = url;
}
function setToolInput(tab, card, input) {
  if (!input || card.input) return;
  card.input = input;
  if (card.gen) { const [w, hh] = String(input.taille || '').split('x').map(Number); if (w && hh) card.gen.style.aspectRatio = `${w} / ${hh}`; }
  card.sum.textContent = toolSummary(tab, card.name, input);
  card.sum.title = card.sum.textContent;
  card.inSec.innerHTML = '';
  card.inSec.appendChild(section(null, renderToolInput(tab, card.name, input)));
  if (AUTO_OPEN.has(card.name)) card.el.classList.add('open');
  scrollBottom(tab);
}
const fmtB = (n) => n >= 1e9 ? (n / 1e9).toFixed(2) + ' Go' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' Mo' : n >= 1e3 ? Math.round(n / 1e3) + ' Ko' : n + ' o';
// barre d'avancement d'un téléchargement (événements tool_progress envoyés par le moteur)
function toolProgress(tab, m) {
  const card = tab.tools.get(m.tool_use_id);
  // bg : le téléchargement continue après la fin de la commande (arrière-plan, navigateur)
  if (!card || (card.done && !m.bg && !m.done)) return;
  if (!card.prog) {
    const wrap = h('div', 'tool-prog indet');
    const bar = h('div', 'tool-prog-bar'), fill = h('i');
    bar.appendChild(fill);
    const left = h('span'), right = h('span');
    const info = h('div', 'tool-prog-info'); info.append(left, right);
    wrap.append(bar, info);
    card.el.insertBefore(wrap, card.head.nextSibling);
    card.prog = { wrap, fill, left, right, last: null };
    scrollBottom(tab);
  }
  const p = card.prog; p.last = m;
  if (m.done) { finishProg(p, false); return; }
  const sized = m.bytes != null ? (m.total ? `${fmtB(m.bytes)} / ${fmtB(m.total)}` : `${fmtB(m.bytes)} téléchargés`) : '';
  if (m.percent != null) {
    p.wrap.classList.remove('indet');
    p.fill.style.transform = `scaleX(${m.percent / 100})`;
    p.left.textContent = `${Math.floor(m.percent)} %` + (sized ? ` · ${sized}` : '');
  } else {
    p.wrap.classList.add('indet');
    p.left.textContent = sized || 'Téléchargement en cours…';
  }
  p.right.textContent = m.speed ? `${fmtB(m.speed)}/s` : '';
}
function finishProg(p, isErr) {
  const b = p.last && (p.last.total || p.last.bytes);
  p.wrap.classList.remove('indet'); p.wrap.classList.add(isErr ? 'err' : 'done');
  if (!isErr) p.fill.style.transform = 'scaleX(1)';
  p.left.textContent = isErr ? 'Téléchargement échoué' : 'Téléchargement terminé' + (b ? ` · ${fmtB(b)}` : '');
  p.right.textContent = '';
}
function resultText(block) {
  const c = block.content;
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(x => x.type === 'text' ? x.text : x.type === 'image' ? '[image]' : '').join('\n');
  return '';
}
function setToolResult(tab, card, block, structured) {
  if (!card || card.done) return;
  card.done = true;
  const isErr = !!block.is_error;
  if (isErr && card.gen) { card.gen.remove(); card.gen = null; }
  card.el.classList.add(isErr ? 'err' : 'ok');
  card.st.innerHTML = ''; card.st.appendChild(svg(isErr ? 'x' : 'check'));
  if (card.prog && !(card.prog.last && card.prog.last.bg)) finishProg(card.prog, isErr); // en arrière-plan : fini plus tard (done)
  const text = resultText(block);
  // téléphone : le fichier créé ou modifié par l'IA peut être téléchargé
  if (!isErr && api.downloadFile && ['Write', 'Edit'].includes(card.name) && card.input && card.input.file_path) {
    const dl = h('button', 'tool-dl', 'Télécharger');
    dl.onclick = (e) => { e.stopPropagation(); api.downloadFile(card.input.file_path).catch(err => toast(err.message, true)); };
    card.head.insertBefore(dl, card.chev);
  }
  card.outSec.innerHTML = '';
  if (!isErr && structured && Array.isArray(structured.structuredPatch) && structured.structuredPatch.length && /Edit/.test(card.name)) {
    card.inSec.innerHTML = '';
    const sec = h('div');
    if (card.input) sec.appendChild(pathChip(card.input.file_path, relPath(tab, card.input.file_path)));
    sec.appendChild(patchEl(structured.structuredPatch));
    card.inSec.appendChild(section(null, sec));
    return;
  }
  if (!isErr && ['Edit', 'MultiEdit', 'Write', 'TodoWrite', 'ExitPlanMode'].includes(card.name)) return;
  if (!text) return;
  if (card.name === 'Read' && !isErr) {
    const n = text.split('\n').length;
    card.sum.textContent += ` · ${n} lignes`;
  }
  card.outSec.appendChild(section(isErr ? 'Erreur' : 'Résultat', preOut(text)));
  if (isErr) card.el.classList.add('open');
}

// ---------- Permissions & questions ----------
function respond(tab, requestId, response) {
  api.chatSend(tab.id, { type: 'control_response', response: { subtype: 'success', request_id: requestId, response } });
}
function permDone(tab, card, label) {
  card.classList.add('done');
  $('.perm-title', card).lastChild.textContent = label;
  tab.waiting = Math.max(0, tab.waiting - 1);
  tab.perms.delete(card.dataset.req);
  updateStatus();
}
function showPermission(tab, m) {
  const r = m.request;
  tab.perms = tab.perms || new Map();
  hideTyping(tab);
  if (r.tool_name === 'AskUserQuestion') return showQuestion(tab, m);
  const [label] = toolMeta(r.tool_name);
  const card = h('div', 'perm'); card.dataset.req = m.request_id;
  const title = h('div', 'perm-title'); title.append(svg('shield'), document.createTextNode(
    r.tool_name === 'ExitPlanMode' ? 'L’IA propose ce plan — on y va ?' : `L’IA demande l’autorisation : ${label}`));
  const detail = h('div', 'perm-detail');
  if (r.description && r.tool_name !== 'ExitPlanMode') detail.appendChild(h('div', 'muted small', r.description));
  detail.appendChild(renderToolInput(tab, r.tool_name, r.input));
  if (r.decision_reason) detail.appendChild(h('div', 'muted small', r.decision_reason));
  const actions = h('div', 'perm-actions');
  const allow = h('button', 'allow', r.tool_name === 'ExitPlanMode' ? 'Approuver le plan' : 'Autoriser');
  allow.onclick = () => { respond(tab, m.request_id, { behavior: 'allow', updatedInput: r.input }); permDone(tab, card, `✓ Autorisé : ${label} ${toolSummary(tab, r.tool_name, r.input)}`); showTyping(tab); };
  actions.appendChild(allow);
  const sugg = r.permission_suggestions || [];
  if (sugg.length) {
    const setMode = sugg.find(s => s.type === 'setMode');
    const always = h('button', 'always', setMode && setMode.mode === 'acceptEdits' ? 'Autoriser toutes les modifications (session)' : 'Toujours autoriser (session)');
    always.onclick = () => {
      respond(tab, m.request_id, { behavior: 'allow', updatedInput: r.input, updatedPermissions: sugg });
      if (setMode) { tab.mode = setMode.mode; tab.selMode.value = setMode.mode; }
      permDone(tab, card, `✓ Toujours autorisé : ${label}`); showTyping(tab);
    };
    actions.appendChild(always);
  }
  const deny = h('button', 'deny', r.tool_name === 'ExitPlanMode' ? 'Continuer à planifier' : 'Refuser');
  deny.onclick = () => {
    respond(tab, m.request_id, { behavior: 'deny', message: r.tool_name === 'ExitPlanMode' ? "L'utilisateur veut continuer à affiner le plan." : "L'utilisateur a refusé cette action." });
    permDone(tab, card, `✕ Refusé : ${label}`);
  };
  actions.appendChild(deny);
  card.append(title, detail, actions);
  groupBody(tab).appendChild(card);
  tab.perms.set(m.request_id, card);
  tab.waiting++;
  updateStatus(); scrollBottom(tab, true);
  attention(tab, 'L’IA attend votre autorisation', `${label} — ${toolSummary(tab, r.tool_name, r.input)}`);
}
function showQuestion(tab, m) {
  const r = m.request;
  const qs = (r.input && r.input.questions) || [];
  const card = h('div', 'perm'); card.dataset.req = m.request_id;
  const title = h('div', 'perm-title'); title.append(svg('question'), document.createTextNode('L’IA vous pose une question'));
  const detail = h('div', 'perm-detail');
  const answers = {};
  for (const q of qs) {
    const blk = h('div', 'q-block');
    blk.appendChild(h('div', 'q-text', q.question));
    const opts = h('div', 'q-opts');
    const sel = new Set();
    const other = h('input', 'q-other'); other.placeholder = 'Autre réponse…';
    const sync = () => { answers[q.question] = other.value.trim() || [...sel].join(', '); };
    for (const o of q.options || []) {
      const b = h('button', 'q-opt'); b.append(document.createTextNode(o.label));
      if (o.description) b.appendChild(h('small', '', o.description));
      b.onclick = () => {
        if (q.multiSelect) { sel.has(o.label) ? sel.delete(o.label) : sel.add(o.label); b.classList.toggle('sel'); }
        else { sel.clear(); sel.add(o.label); $$('.q-opt', opts).forEach(x => x.classList.toggle('sel', x === b)); }
        sync();
      };
      opts.appendChild(b);
    }
    other.oninput = sync;
    blk.append(opts, other);
    detail.appendChild(blk);
  }
  const actions = h('div', 'perm-actions');
  const ok = h('button', 'allow', 'Répondre');
  ok.onclick = () => {
    if (qs.some(q => !answers[q.question])) { toast('Répondez à toutes les questions.', true); return; }
    respond(tab, m.request_id, { behavior: 'allow', updatedInput: { ...r.input, answers } });
    permDone(tab, card, '✓ ' + Object.values(answers).join(' · ')); showTyping(tab);
  };
  const skip = h('button', 'deny', 'Ignorer');
  skip.onclick = () => { respond(tab, m.request_id, { behavior: 'deny', message: "L'utilisateur n'a pas répondu à la question." }); permDone(tab, card, 'Question ignorée'); };
  actions.append(ok, skip);
  card.append(title, detail, actions);
  groupBody(tab).appendChild(card);
  tab.perms.set(m.request_id, card);
  tab.waiting++;
  updateStatus(); scrollBottom(tab, true);
  attention(tab, 'L’IA vous pose une question', qs[0] ? qs[0].question : '');
}
function attention(tab, title, body) {
  if (S.active !== tab) tab.tabEl.classList.add('attention');
  if (S.cfg.sounds) chime();
  if (!document.hasFocus() && S.cfg.notifyDone !== false) { api.notify(title, body); api.flash(); }
}

// ---------- Flux d'événements ----------
function onEvent(tab, m) {
  // vérification de démarrage silencieuse : ses événements ne s'affichent pas
  if (tab.booting && ['control_request', 'stream_event', 'assistant', 'user', 'result'].includes(m.type)) { onBootEvent(tab, m); return; }
  switch (m.type) {
    case 'control_response': {
      const resp = m.response || {};
      if (resp.request_id && resp.request_id.startsWith('init-')) tab.commands = (resp.response && resp.response.commands) || [];
      else if (resp.subtype === 'error') toast(`IA : ${resp.error || 'commande refusée'}`, true);
      break;
    }
    case 'control_request':
      if (m.request && m.request.subtype === 'can_use_tool') showPermission(tab, m);
      else respond(tab, m.request_id, {});
      break;
    case 'control_cancel_request': {
      const card = tab.perms && tab.perms.get(m.request_id);
      if (card) permDone(tab, card, 'Demande annulée');
      break;
    }
    case 'mirror_user': { // message envoyé depuis un autre écran (PC ou iPhone) ouvert sur la même session
      const c = typeof (m.message && m.message.content) === 'string' ? [{ type: 'text', text: m.message.content }] : (m.message && m.message.content) || [];
      const txt = c.filter(b => b.type === 'text' && realPrompt(b.text) && !/^\[(Document joint|Image|.*— tu ne la vois pas)/.test(b.text)).map(b => b.text).join('\n\n');
      const imgs = c.filter(b => b.type === 'image').map(b => `data:${b.source.media_type};base64,${b.source.data}`);
      if (!c.some(b => b.type === 'text' && realPrompt(b.text)) && !imgs.length) break; // vérification de démarrage, résumé : rien à montrer
      if (txt.trim() !== '/compact') addUserMsg(tab, txt, imgs);
      if ((!tab.hasMessages || tab.titlePending) && txt) { setTabTitle(tab, txt.replace(/\s+/g, ' ').slice(0, 40)); tab.titlePending = false; }
      tab.hasMessages = true; tab.queued++; tab.turnStart = Date.now(); tab.turnCost0 = tab.cost;
      if (tab.local) { tab.perf = newPerf(); if (PF.tab === tab) renderPerf(); }
      showTyping(tab);
      break;
    }
    case 'mirror_perm': { // autorisation répondue sur un autre écran
      const card = tab.perms && tab.perms.get(m.request_id);
      if (card) permDone(tab, card, m.response && m.response.behavior === 'allow' ? 'Autorisé depuis un autre écran' : 'Refusé depuis un autre écran');
      break;
    }
    case 'mirror_mode': // mode de permission changé sur un autre écran
      tab.mode = m.mode === 'default' ? 'manual' : m.mode; if (tab.selMode) tab.selMode.value = tab.mode; updateStatus();
      break;
    case 'mirror_model': // IA changée sur un autre écran : cet onglet suit
      tab.local = m.local; tab.localCtx = m.localCtx || null; applyLocalUI(tab, m.local); updateStatus();
      sysLine(tab, `IA changée depuis un autre écran : ${aliasOf(m.local)}`);
      break;
    case 'system':
      if (m.subtype === 'init') {
        const first = !tab.sessionId || tab.sessionId !== m.session_id;
        tab.sessionId = m.session_id; tab.modelName = prettyModel(m.model);
        if (tab.ephemeral) api.trackEphemeral(tab.cwd, m.session_id);
        if (m.permissionMode && tab.selMode) { tab.mode = m.permissionMode === 'default' ? 'manual' : m.permissionMode; tab.selMode.value = tab.mode; }
        if (first && !tab.ephemeral) setTimeout(loadHistory, 1500);
        updateStatus();
      } else if (m.subtype === 'compact_boundary') {
        const auto = m.compact_metadata && m.compact_metadata.trigger === 'auto';
        sysLine(tab, auto ? 'Mémoire presque pleine : le début de la conversation a été résumé automatiquement pour faire de la place' : 'Place libérée : le début de la conversation a été résumé');
        tab.ctx = (m.compact_metadata && m.compact_metadata.post_tokens) || 0; updateStatus();
      } else if (m.subtype === 'status' && m.status === 'compacting') showTyping(tab, 'Résumé de la conversation…');
      else if (m.subtype === 'tool_progress') toolProgress(tab, m);
      else if (m.subtype === 'memory_recall') {
        const l = sysLine(tab, `🧠 ${m.notes.length === 1 ? 'Un souvenir rappelé' : m.notes.length + ' souvenirs rappelés'} : ${m.notes.map(n => n.sujet || MEM_LABEL[n.type]).filter((v, k, a) => a.indexOf(v) === k).join(', ')}`);
        l.classList.add('mem-sys'); l.title = m.notes.map(n => '• ' + n.texte).join('\n');
      } else if (m.subtype === 'image_generated') genShow(tab, m);
      else if (m.subtype === 'memory_saved') {
        const l = sysLine(tab, m.removed ? `🧠 Oublié : « ${m.note.texte} »` : `🧠 ${m.replaced ? 'Souvenir mis à jour' : 'Retenu'} : « ${m.note.texte} »`);
        l.classList.add('mem-sys');
        if (memOpen()) loadMem();
      }
      else if (m.subtype === 'blocked') sysLine(tab, `🛡 Action bloquée par la protection du système (${m.reason}) : NyroxDebrid ne laisse jamais l’IA toucher à cette zone.`, true);
      break;
    case 'stream_event':
      if (!m.parent_tool_use_id) onStream(tab, m.event);
      break;
    case 'assistant': onAssistant(tab, m); break;
    case 'user': onUser(tab, m); break;
    case 'result': onResult(tab, m); break;
    case 'rate_limit_event': tab.rate = m.rate_limit_info; updateStatus(); break;
  }
}
function prettyModel(id) {
  if (!id) return '';
  return aliasOf(id);
}
function usageCtx(u) { return u ? (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0) : 0; }

function onStream(tab, ev) {
  switch (ev.type) {
    case 'message_start':
      hideTyping(tab);
      perfMark(tab, 'call');
      tab.cur = { id: ev.message.id, blocks: {} };
      tab.streamed.add(ev.message.id);
      if (ev.message.usage) { const c = usageCtx(ev.message.usage); if (c) tab.ctx = c; updateStatus(); }
      break;
    case 'content_block_start': {
      if (!tab.cur) return;
      const b = ev.content_block;
      const body = groupBody(tab);
      if (b.type === 'text') {
        const el = h('div', 'md streaming'); body.appendChild(el);
        const smooth = new SmoothText(el, tab);
        if (b.text) smooth.push(b.text);
        tab.cur.blocks[ev.index] = { type: 'text', text: b.text || '', el, smooth };
        perfMark(tab, 'textStart');
      } else if (b.type === 'thinking') {
        const th = addThinking(body, '');
        tab.cur.blocks[ev.index] = { type: 'thinking', text: '', el: th.el, bodyEl: th.bodyEl };
        perfMark(tab, 'thinkStart');
      } else if (b.type === 'tool_use' || b.type === 'server_tool_use') {
        if (!tab.tools.has(b.id)) createToolCard(tab, b.id, b.name);
        tab.cur.blocks[ev.index] = { type: 'tool', id: b.id };
      }
      scrollBottom(tab);
      break;
    }
    case 'content_block_delta': {
      const blk = tab.cur && tab.cur.blocks[ev.index];
      if (!blk) return;
      const d = ev.delta;
      if (d.type === 'text_delta') { blk.text += d.text; blk.smooth.push(d.text); }
      else if (d.type === 'thinking_delta') { blk.text += d.thinking; blk.bodyEl.textContent = blk.text; }
      break;
    }
    case 'content_block_stop': {
      const blk = tab.cur && tab.cur.blocks[ev.index];
      if (!blk) return;
      if (blk.type === 'text') { blk.smooth.finish(); perfMark(tab, 'textEnd'); }
      if (blk.type === 'thinking') { perfMark(tab, 'thinkEnd'); if (!blk.text.trim()) blk.el.remove(); }
      scrollBottom(tab);
      break;
    }
    case 'message_delta':
      if (ev.usage && ev.usage.output_tokens) { /* rien */ }
      break;
    case 'message_stop':
      tab.cur = null;
      break;
  }
}
// ---------- Écriture fluide ----------
// Le texte reçu est révélé à un rythme régulier (qui accélère si du retard s'accumule), mot par mot,
// chaque mot apparaissant en fondu. Les paragraphes terminés sont rendus une seule fois ; seul le
// paragraphe en cours est re-rendu. Chaque morceau révélé garde sa propre progression de fondu.
const FADE_MS = 420;
class SmoothText {
  constructor(el, tab) {
    this.el = el; this.tab = tab; this.src = ''; this.shown = 0; this.done = false;
    this.commSrc = ''; this.chunks = []; this.prevLen = 0; this.raf = 0; this.last = performance.now();
    this.commEl = h('div', 'md-part'); this.tailEl = h('div', 'md-part');
    el.append(this.commEl, this.tailEl);
  }
  push(t) { this.src += t; this.kick(); }
  finish() { this.done = true; this.kick(); }
  kick() { if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t)); }
  frame(now) {
    this.raf = 0;
    if (!this.el.isConnected) return;
    const dt = Math.min(64, now - this.last); this.last = now;
    const backlog = this.src.length - this.shown;
    if (backlog > 0) {
      const speed = Math.max(55, backlog * 6);                 // caractères / seconde
      let target = Math.min(this.src.length, this.shown + Math.max(1, Math.round(speed * dt / 1000)));
      let k = 0;                                              // termine le mot en cours (révélation par mots)
      while (target < this.src.length && !/\s/.test(this.src[target]) && k++ < 24) target++;
      this.shown = target;
      this.render(now);
    }
    if (this.shown < this.src.length || (this.done && this.chunks.some(c => now - c.t < FADE_MS))) this.kick();
    else if (this.done) this.finalize();
  }
  render(now) {
    const txt = this.src.slice(0, this.shown);
    // coupure au dernier paragraphe complet (hors bloc de code ouvert)
    let split = -1, i = txt.lastIndexOf('\n\n');
    while (i > 0) { if (((txt.slice(0, i).match(/```/g) || []).length % 2) === 0) { split = i; break; } i = txt.lastIndexOf('\n\n', i - 1); }
    const comm = split > 0 ? txt.slice(0, split) : '';
    const tail = split > 0 ? txt.slice(split + 2) : txt;
    let commChanged = false;
    if (comm !== this.commSrc) { this.commSrc = comm; this.commEl.innerHTML = comm ? DOMPurify.sanitize(marked.parse(comm)) : ''; commChanged = true; }
    this.tailEl.innerHTML = tail ? DOMPurify.sanitize(marked.parse(tail)) : '';
    const commLen = this.commEl.textContent.length, total = commLen + this.tailEl.textContent.length;
    if (total > this.prevLen) this.chunks.push({ s: this.prevLen, e: total, t: now });
    this.prevLen = total;
    this.chunks = this.chunks.filter(c => now - c.t < FADE_MS);
    for (const c of this.chunks) {
      const delay = -(now - c.t);
      if (commChanged && c.s < commLen) wrapFade(this.commEl, c.s, Math.min(c.e, commLen), delay);
      if (c.e > commLen) wrapFade(this.tailEl, Math.max(0, c.s - commLen), c.e - commLen, delay);
    }
    scrollBottom(this.tab);
  }
  finalize() {
    this.el.classList.remove('streaming');
    if (!this.src.trim()) { this.el.remove(); return; }
    renderMd(this.el, this.src, true); // rendu définitif + coloration du code
    scrollBottom(this.tab);
  }
}
// Entoure les caractères [start, end) du texte rendu d'un <span class="tk"> (fondu), en reprenant
// l'animation là où elle en était (délai négatif) pour qu'un nouveau rendu ne la fasse pas recommencer.
function wrapFade(root, start, end, delayMs) {
  if (end <= start) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = []; let n, pos = 0;
  while ((n = walker.nextNode())) { const len = n.nodeValue.length; if (pos + len > start && pos < end) nodes.push([n, pos]); pos += len; if (pos >= end) break; }
  for (const [node, p] of nodes) {
    const a = Math.max(0, start - p), b = Math.min(node.nodeValue.length, end - p);
    if (b <= a || !node.nodeValue.slice(a, b).trim()) continue;
    let mid = node;
    if (a > 0) mid = node.splitText(a);
    if (b - a < mid.nodeValue.length) mid.splitText(b - a);
    const span = document.createElement('span'); span.className = 'tk'; span.style.animationDelay = delayMs + 'ms';
    mid.parentNode.insertBefore(span, mid); span.appendChild(mid);
  }
}
function onAssistant(tab, m) {
  const msg = m.message || {};
  if (m.parent_tool_use_id) {
    const parent = tab.tools.get(m.parent_tool_use_id);
    if (!parent) return;
    for (const b of msg.content || []) {
      if (b.type !== 'tool_use') continue;
      if (!parent.subSec.childElementCount) parent.subSec.appendChild(h('div', 'tool-sec-label', 'Activité du sous-agent')), parent.subSec.classList.add('tool-sec');
      const line = h('div', 'subagent-line');
      line.append(h('b', '', toolMeta(b.name)[0]), document.createTextNode(' ' + toolSummary(tab, b.name, b.input)));
      parent.subSec.appendChild(line);
      parent.sum.textContent = `${toolSummary(tab, parent.name, parent.input)} · ${b.name}…`;
    }
    return;
  }
  const streamed = tab.streamed.has(msg.id);
  if (msg.usage) { const c = usageCtx(msg.usage); if (c) { tab.ctx = c; updateStatus(); } }
  for (const b of msg.content || []) {
    if (b.type === 'tool_use' || b.type === 'server_tool_use') {
      const card = tab.tools.get(b.id) || createToolCard(tab, b.id, b.name);
      setToolInput(tab, card, b.input);
    } else if (!streamed && b.type === 'text' && b.text && b.text.trim()) {
      hideTyping(tab);
      const el = h('div', 'md'); groupBody(tab).appendChild(el); renderMd(el, b.text, true);
    } else if (!streamed && b.type === 'thinking' && b.thinking) {
      addThinking(groupBody(tab), b.thinking);
    }
  }
  scrollBottom(tab);
}
function onUser(tab, m) {
  const content = m.message && m.message.content;
  if (m.parent_tool_use_id) return;
  if (Array.isArray(content)) {
    let hadResult = false;
    for (const b of content) {
      if (b.type === 'tool_result') { hadResult = true; setToolResult(tab, tab.tools.get(b.tool_use_id), b, m.tool_use_result); }
      else if (b.type === 'text' && /^\[Request interrupted/.test(b.text)) sysLine(tab, 'Interrompu');
    }
    if (hadResult && tab.queued > 0) showTyping(tab);
  } else if (typeof content === 'string' && /^\[Request interrupted/.test(content)) sysLine(tab, 'Interrompu');
}
function onResult(tab, m) {
  tab.queued = Math.max(0, tab.queued - 1);
  if (tab.local && tab.queued === 0) perfMark(tab, 'end');
  if (tab.queued === 0) { hideTyping(tab); }
  for (const card of tab.tools.values()) if (!card.done && tab.queued === 0) { card.done = true; card.st.innerHTML = ''; card.st.appendChild(svg('dot')); }
  if (typeof m.total_cost_usd === 'number') tab.cost = Math.max(tab.cost, m.total_cost_usd);
  if (m.is_error || (m.subtype && m.subtype !== 'success')) {
    const why = String(m.result || (m.errors && m.errors.join('\n')) || m.subtype);
    // IA locale : contexte plein ou réponse trop longue → résumé de la conversation puis reprise du message (une fois)
    if (tab.local && !tab.recovering && tab.lastContent && /exceed|context|too long|token maximum|n_ctx|truncat/i.test(why)) {
      tab.recovering = true;
      sysLine(tab, 'Contexte plein : résumé de la conversation puis reprise automatique de votre message…');
      api.chatSend(tab.id, { type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/compact' }] }, parent_tool_use_id: null });
      api.chatSend(tab.id, { type: 'user', message: { role: 'user', content: tab.lastContent }, parent_tool_use_id: null });
      tab.queued += 2; tab.ctx = 0; showTyping(tab, 'Résumé de la conversation…');
      updateSendBtn(tab); updateStatus();
      return;
    }
    if (!tab.interrupted && !/interrupt/i.test(why)) sysLine(tab, `Erreur : ${why}`, true);
  } else if (tab.queued === 0) tab.recovering = false;
  if (tab.queued === 0) tab.interrupted = false;
  const secs = m.duration_ms ? (m.duration_ms / 1000).toFixed(1) : null;
  if (secs && tab.group && tab.group.isConnected) {
    const meta = h('div', 'turn-meta', `${secs} s` + (m.num_turns ? ` · ${m.num_turns} étape${m.num_turns > 1 ? 's' : ''}` : '') + (typeof m.total_cost_usd === 'number' && !tab.local ? ` · ${fmtCost(Math.max(0, tab.cost - (tab.turnCost0 || 0)))}` : ''));
    insertBeforeTyping(tab, meta);
  }
  tab.group = null;
  updateSendBtn(tab); updateStatus(); scrollBottom(tab);
  if (tab.queued === 0) {
    const snippet = (m.result || '').replace(/\s+/g, ' ').slice(0, 140);
    attention(tab, `L’IA a terminé — ${tab.title}`, snippet || 'Tâche terminée');
    loadHistory();
  }
}

// ---------- Reprise d'une session (historique) ----------
async function replayHistory(tab) {
  const r = await api.sessionsLoad(tab.cwd, tab.sessionId);
  if (r.error) { sysLine(tab, `Historique illisible : ${r.error}`, true); return; }
  let boot = false; // vérification de démarrage silencieuse : masquée aussi à la relecture
  for (const it of r.items) {
    const msg = it.message;
    if (it.type === 'image_shown') { if (!boot) genShow(tab, it, true); continue; } // image générée ou capture, gardée dans la session
    if (it.type === 'user') {
      const c = msg.content;
      const firstText = typeof c === 'string' ? c : ((c || []).find(b => b.type === 'text') || {}).text || '';
      if (firstText.startsWith('<nyroxdebrid-demarrage>')) { boot = true; continue; }
      if (boot && realPrompt(firstText)) boot = false;
      if (boot) continue;
      if (typeof c === 'string') { if (realPrompt(c)) addUserMsg(tab, c); continue; }
      const texts = [], imgs = [];
      for (const b of c || []) {
        if (b.type === 'tool_result') setToolResult(tab, tab.tools.get(b.tool_use_id), b, it.toolUseResult);
        else if (b.type === 'text' && realPrompt(b.text)) texts.push(b.text);
        else if (b.type === 'image' && b.source && b.source.data) imgs.push(`data:${b.source.media_type};base64,${b.source.data}`);
      }
      if (texts.length || imgs.length) addUserMsg(tab, texts.join('\n'), imgs);
    } else {
      if (boot) { if (msg.model) tab.lastModel = msg.model; continue; }
      const body = () => groupBody(tab);
      for (const b of msg.content || []) {
        if (b.type === 'text' && b.text && b.text.trim()) { const el = h('div', 'md'); body().appendChild(el); renderMd(el, b.text, true); }
        else if (b.type === 'thinking' && b.thinking) addThinking(body(), b.thinking);
        else if (b.type === 'tool_use') { const card = tab.tools.get(b.id) || createToolCard(tab, b.id, b.name); setToolInput(tab, card, b.input); }
      }
      if (msg.usage) { const c = usageCtx(msg.usage); if (c) tab.ctx = c; }
      if (msg.model) tab.lastModel = msg.model;
    }
  }
  for (const card of tab.tools.values()) {
    if (card.gen && card.gen.classList.contains('loading')) { card.gen.remove(); card.gen = null; } // ancienne session : image non gardée
    if (!card.done) { card.done = true; card.st.innerHTML = ''; card.st.appendChild(svg('dot')); }
  }
  tab.group = null;
  tab.hasMessages = r.items.length > 0;
  // Session reprise avec l'IA qui l'a menée
  const lm = tab.lastModel;
  if (lm) {
    tab.local = lm;
    applyLocalUI(tab, lm);
    warmLocal(tab, lm);
    sysLine(tab, `Session reprise avec l’IA locale ${aliasOf(lm)} — vous pouvez continuer la conversation`);
  } else sysLine(tab, 'Session reprise — vous pouvez continuer la conversation');
  scrollBottom(tab, true);
}
function realPrompt(t) { return t && !/^\s*</.test(t) && !t.startsWith('Caveat:') && !t.startsWith('[Request interrupted'); }

// ---------- Commandes « / » ----------
function updateSlash(tab) {
  const v = tab.ta.value;
  const mm = /^\/(\S*)$/.exec(v);
  if (!mm || !tab.commands.length) { tab.slash.classList.add('hidden'); return; }
  const q = mm[1].toLowerCase();
  const list = tab.commands.filter(c => c.name.toLowerCase().includes(q))
    .sort((a, b) => (a.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.name.toLowerCase().startsWith(q) ? 0 : 1)).slice(0, 60);
  if (!list.length) { tab.slash.classList.add('hidden'); return; }
  tab.slash.innerHTML = '';
  list.forEach((c, i) => {
    const it = h('div', 'slash-item' + (i === 0 ? ' sel' : ''));
    it.append(h('b', '', '/' + c.name), h('span', '', c.description || ''));
    it.title = c.description || '';
    it.onmousedown = (e) => { e.preventDefault(); tab.slashSel = i; pickSlash(tab); };
    it.dataset.name = c.name;
    tab.slash.appendChild(it);
  });
  tab.slashSel = 0;
  tab.slash.classList.remove('hidden');
}
function moveSlash(tab, d) {
  const items = $$('.slash-item', tab.slash);
  tab.slashSel = (tab.slashSel + d + items.length) % items.length;
  items.forEach((x, i) => x.classList.toggle('sel', i === tab.slashSel));
  items[tab.slashSel].scrollIntoView({ block: 'nearest' });
}
function pickSlash(tab) {
  const it = $$('.slash-item', tab.slash)[tab.slashSel];
  if (!it) return;
  tab.ta.value = '/' + it.dataset.name + ' ';
  tab.slash.classList.add('hidden');
  tab.autosize(); tab.ta.focus();
}

// ======================================================================
// Terminal intégré
// ======================================================================
// Bouton « Revenir au chat » d'un onglet terminal : reprend la conversation d'origine dans l'interface
// normale (avec ce qui a été fait dans le terminal), sinon revient à l'onglet précédent.
async function backFromTerm(tab) {
  const b = tab.back;
  closeTab(tab); // arrête le terminal (libère la session avant de la rouvrir)
  if (b && b.sessionId) {
    await new Promise(r => setTimeout(r, 600));
    const ex = S.tabs.find(t => t.type === 'chat' && t.sessionId === b.sessionId);
    if (ex) return activate(ex);
    createTab({ type: 'chat', cwd: b.cwd, resume: b.sessionId, title: b.title, replay: true });
  } else if (tab.prevTab && S.tabs.includes(tab.prevTab)) activate(tab.prevTab);
  else if (!S.tabs.length) newTab('chat');
}

async function setupTerm(tab) {
  $('.term-back', tab.pane).onclick = () => backFromTerm(tab);
  await loadXterm();
  if (!tab.pane.isConnected) return;
  const host = $('.term-host', tab.pane);
  const term = new Terminal({
    fontFamily: '"Cascadia Code", "Cascadia Mono", Consolas, monospace', fontSize: 13.5, lineHeight: 1.15,
    cursorBlink: true, allowProposedApi: true, scrollback: 10000,
    theme: termTheme(themeById(S.theme)),
  });
  const fit = new FitAddon.FitAddon();
  term.loadAddon(fit);
  term.open(host);
  tab.term = term;
  tab.fit = () => { try { fit.fit(); api.ptyResize(tab.id, term.cols, term.rows); } catch {} };
  term.attachCustomKeyEventHandler((e) => {
    if (e.type !== 'keydown') return true;
    if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'c' && term.hasSelection()) { navigator.clipboard.writeText(term.getSelection()); term.clearSelection(); return false; }
    if (e.ctrlKey && e.key.toLowerCase() === 'v') { e.preventDefault(); navigator.clipboard.readText().then(t => api.ptyWrite(tab.id, t)); return false; }
    if (e.ctrlKey && (e.key === 'Tab' || ['t', 'w', 'o'].includes(e.key.toLowerCase()))) return false;
    if (tab.exited && e.key === 'Enter') { startPty(tab, false); return false; }
    return true;
  });
  term.onData((d) => { if (!tab.exited) api.ptyWrite(tab.id, d); });
  tab.ro = new ResizeObserver(() => { if (tab.pane.classList.contains('active')) tab.fit(); });
  tab.ro.observe(host);
  requestAnimationFrame(() => { try { fit.fit(); } catch {} startPty(tab, true); });
}
async function startPty(tab, first) {
  tab.exited = false;
  if (!first) tab.term.write('\r\n');
  const r = await api.ptyStart({ tabId: tab.id, cwd: tab.cwd, cols: tab.term.cols, rows: tab.term.rows });
  if (!r.ok) { tab.term.write(`\x1b[31mImpossible de lancer le terminal : ${r.error}\x1b[0m\r\n`); tab.exited = true; return; }
  tab.ptyAlive = true; updateStatus();
  tab.term.focus();
}

// ======================================================================
// Événements globaux
// ======================================================================
api.onChatEvent((tabId, m) => { const t = S.tabs.find(x => x.id === tabId); if (t) onEvent(t, m); });
api.onChatStderr((tabId, d) => { const t = S.tabs.find(x => x.id === tabId); if (t) t.stderr = (t.stderr + d).slice(-4000); });
api.onChatExit((tabId, code) => {
  const t = S.tabs.find(x => x.id === tabId);
  if (!t || t.closing) return;
  t.alive = false;
  const wasBusy = t.queued > 0;
  t.queued = 0; t.waiting = 0;
  hideTyping(t);
  if (!t.restarting && (code !== 0 || wasBusy)) {
    const err = t.stderr.trim();
    sysLine(t, `Session de l’IA arrêtée (code ${code}).${err ? '\n' + err.split('\n').slice(-6).join('\n') : ''}\nEnvoyez un message pour la relancer.`, true);
  }
  updateSendBtn(t); updateStatus();
});
api.onPtyData((tabId, d) => { const t = S.tabs.find(x => x.id === tabId); if (t && t.term) t.term.write(d); });
api.onPtyExit((tabId, code) => {
  const t = S.tabs.find(x => x.id === tabId);
  if (!t || !t.term) return;
  t.exited = true; t.ptyAlive = false;
  t.term.write(`\r\n\x1b[90m— PowerShell terminé (code ${code}). Appuyez sur Entrée pour le relancer. —\x1b[0m\r\n`);
  updateStatus();
});
api.onCommand((cmd) => {
  if (cmd === 'new-chat') newTab('chat');
  if (cmd === 'new-terminal') newTab('term');
});
api.onHotkey((k) => { S.hotkey = k; updateStatus(); });

// ---------- IA locale : présente seulement quand NyroxDebrid est ouvert ----------
const localBusy = () => S.tabs.some(t => t.local && (t.queued > 0 || t.waiting > 0));
// bouton « Décharger » / « Recharger » de la barre de la conversation (même état pour tous les onglets)
function updateUnloadBtns() {
  for (const t of S.tabs) {
    if (!t.unloadBtn) continue;
    const off = !!S.manualRelease;
    t.unloadBtn.classList.toggle('on', off);
    $('span', t.unloadBtn).textContent = off ? 'Recharger' : 'Décharger';
    t.unloadBtn.title = off ? 'Recharger l’IA en mémoire maintenant' : 'Décharger l’IA : libère la mémoire et la carte graphique (elle se recharge au prochain message)';
  }
}
async function toggleUnload(tab) {
  const btn = tab.unloadBtn;
  if (btn.dataset.busy) return;
  if (S.manualRelease) {
    if (!tab.local) return;
    btn.dataset.busy = '1'; $('span', btn).textContent = 'Rechargement…';
    const r = await api.localWarm(tab.local).catch(e => ({ ok: false, error: e.message }));
    delete btn.dataset.busy;
    S.localReleased = false; S.manualRelease = false; updateUnloadBtns();
    toast(r && r.ok ? 'IA locale rechargée, prête à répondre.' : `Rechargement impossible${r && r.error ? ' : ' + r.error : ''}.`, !(r && r.ok));
    return;
  }
  if (localBusy()) { toast(`L'IA est en train de travailler : attends la fin de sa réponse (ou arrête-la), puis décharge-la.`, true); return; }
  btn.dataset.busy = '1'; $('span', btn).textContent = 'Déchargement…';
  const r = await api.localRelease().catch(e => ({ error: e.message }));
  delete btn.dataset.busy;
  if (r && r.error) { updateUnloadBtns(); toast(`Déchargement impossible : ${r.error}`, true); return; }
  S.localReleased = true; S.manualRelease = true; updateUnloadBtns();
  toast('IA déchargée : mémoire et carte graphique libérées. Elle se rechargera toute seule à ton prochain message.');
}
// Masquer/réafficher la fenêtre ne touche plus à l'IA : elle reste chargée (seul « Décharger » la libère).
api.onVisibility((visible) => { S.hidden = !visible; });

// Menu « + »
const menu = $('#new-tab-menu');
$('#btn-new-tab').onclick = (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); };
document.addEventListener('click', () => { menu.classList.add('hidden'); $$('.local-menu').forEach(m => m.classList.add('hidden')); });
$$('button', menu).forEach(b => b.onclick = () => {
  menu.classList.add('hidden');
  if (b.dataset.act === 'new-quick') newTab('chat', { forceQuick: true });
  else newTab(b.dataset.act === 'new-terminal' ? 'term' : 'chat');
});
$('#btn-project').onclick = pickProject;
$('#btn-welcome-open').onclick = pickProject;
$('#btn-welcome-chat').onclick = () => newTab('chat');
// Nom « NyroxDebrid » (en haut à gauche) : retour à l'écran de départ = une session rapide vierge, comme au lancement
$('#brand-home').onclick = async () => {
  const b = $('#brand-home');
  if (!reducedMotion()) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.34, 1.36, .64, 1)' });
  if (!isQuick()) await setQuickMode({ openTab: false });
  const blank = S.tabs.find(t => t.type === 'chat' && !t.hasMessages && !t.ephemeral && t.cwd.startsWith(S.cfg.sessionsDir + '\\'));
  if (blank) activate(blank); else await newTab('chat');
};
function updatePluginsBadge() {
}
// ---------- Thèmes ----------
// sw = aperçu [fond, panneau, accent] ; term = couleurs du terminal ; bar = barre de titre Windows
const THEMES = [
  { id: 'default', name: 'Par défaut', sw: ['#000000', '#111111', '#ff2d3b'], term: ['#000000', '#f5f3f9', '#ff2d3b'], sym: '#a9a6b4' },
  { id: 'sombre', name: 'Sombre', sw: ['#0f0f10', '#232325', '#0a84ff'], term: ['#0b0b0c', '#f2f2f7', '#0a84ff'], sym: '#a1a1a6' },
  { id: 'clair', name: 'Clair', sw: ['#f5f5f7', '#ffffff', '#007aff'], term: ['#ffffff', '#1d1d1f', '#007aff'], sym: '#3a3a3c', light: true },
  { id: 'ocean', name: 'Océan', sw: ['#0a1420', '#15293f', '#23aaf2'], term: ['#08111b', '#e3f1fb', '#23aaf2'], sym: '#8fb2cc' },
  { id: 'braise', name: 'Braise', sw: ['#0f0a07', '#251710', '#e96100'], term: ['#0c0805', '#f6ece4', '#e96100'], sym: '#c4a58f' },
  { id: 'graphite', name: 'Graphite', sw: ['#141414', '#2a2a2a', '#dae5ed'], term: ['#111111', '#eceff1', '#dae5ed'], sym: '#a7adb1' },
  { id: 'nebuleuse', name: 'Nébuleuse', sw: ['#120310', '#2b0a2c', '#e0243a'], term: ['#0e020c', '#fbeef2', '#e0243a'], sym: '#c9a2ae' },
];
const themeById = (id) => THEMES.find(t => t.id === id) || THEMES[0];
function termTheme(th) {
  const [background, foreground, cursor] = th.term;
  const base = {
    black: '#1c1c25', red: '#ff6b7a', green: '#5fd39a', yellow: '#f2c66d', blue: '#7aa2ff', magenta: '#c49bff', cyan: '#6fd6e0', white: '#d6d3de',
    brightBlack: '#5e5b6a', brightRed: '#ff8a96', brightGreen: '#7fe3b0', brightYellow: '#f7d58c', brightBlue: '#9bbaff', brightMagenta: '#d5b5ff', brightCyan: '#8fe4ec', brightWhite: '#ffffff',
  };
  if (th.light) Object.assign(base, { black: '#1d1d1f', red: '#d70015', green: '#1f9d55', yellow: '#a05a00', blue: '#0040dd', magenta: '#8944ab', cyan: '#0071a4', white: '#6e6e73', brightBlack: '#8e8e93', brightWhite: '#1d1d1f' });
  return { ...base, background, foreground, cursor, cursorAccent: background, selectionBackground: cursor + '55' };
}
function swatch(th) {
  const s = h('span', 'th-sw');
  for (const c of [th.sw[0], th.sw[1], th.sw[2]]) { const i = h('i'); i.style.background = c; s.appendChild(i); }
  return s;
}
function applyTheme(id, { animate = false, save = false } = {}) {
  const th = themeById(id);
  const run = () => {
    if (th.id === 'default') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = th.id;
    $('#hljs-dark').disabled = !!th.light; $('#hljs-light').disabled = !th.light;
    for (const t of S.tabs) if (t.term) t.term.options.theme = termTheme(th);
  };
  // transition fondue à la Apple entre l'ancien et le nouveau thème
  if (animate && document.startViewTransition && !reducedMotion()) document.startViewTransition(run); else run();
  S.theme = th.id;
  api.setTitlebar(th.sw[0], th.sym);
  const bar = $('#theme-bar');
  bar.replaceChild(swatch(th), $('.th-sw', bar));
  $('.th-name', bar).textContent = th.name;
  $$('.theme-opt').forEach(o => o.classList.toggle('on', o.dataset.id === th.id));
  if (save) { api.setConfig({ theme: th.id }); S.cfg.theme = th.id; }
}
(function buildThemeList() {
  const list = $('#theme-list');
  for (const th of THEMES) {
    const b = h('button', 'theme-opt'); b.dataset.id = th.id;
    const chk = svg('check'); chk.classList.add('th-check');
    b.append(swatch(th), h('span', 'th-name', th.name), chk);
    b.onclick = () => applyTheme(th.id, { animate: true, save: true });
    list.appendChild(b);
  }
  $('#theme-bar').onclick = () => toggleThemeList();
})();
function toggleThemeList(force) {
  const bar = $('#theme-bar'), list = $('#theme-list');
  const open = force !== undefined ? force : !list.classList.contains('open');
  const from = list.offsetHeight;
  list.classList.toggle('open', open); bar.classList.toggle('open', open);
  const to = open ? list.scrollHeight : 0;
  if (reducedMotion()) { list.style.height = to + 'px'; return; }
  list.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 480, easing: APPLE_EASE });
  list.style.height = to + 'px';
  if (open) $$('.theme-opt', list).forEach((o, i) => o.animate([{ opacity: 0, transform: 'translateY(-6px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 40 + i * 28, easing: APPLE_EASE, fill: 'backwards' }));
}

// ---------- Paramètres (visuels uniquement : aucune option n'est fonctionnelle pour l'instant) ----------
// « Caractéristique IA » : éditeur de IA.ma en panneau flottant, zoom depuis la ligne des paramètres
const iaPanel = $('#ia-editor'), iaCatcher = $('#ia-catcher'), iaText = $('#ia-ed-text'), iaSave = $('#ia-ed-save'), iaBtn = $('#btn-ia-ma');
const IA = { saved: '' };
const iaOpen = () => !iaPanel.classList.contains('ia-closed') && !iaPanel.dataset.closing;
function iaDirty() {
  const d = iaText.value !== IA.saved;
  iaSave.disabled = !d;
  $('.ia-state', iaPanel).classList.toggle('dirty', d);
  $('.ia-state span', iaPanel).textContent = d ? 'Modifications non enregistrées' : 'Enregistré';
}
async function openIaEditor() {
  const r = await api.readIaMa();
  if (!r.ok) { toast(`Impossible de lire IA.ma : ${r.error}`, true); return; }
  IA.saved = iaText.value = r.content; iaDirty();
  delete iaPanel.dataset.closing; iaPanel.getAnimations().forEach(x => x.cancel());
  iaPanel.classList.remove('ia-closed'); iaCatcher.classList.remove('hidden');
  if (!reducedMotion()) {
    iaPanel.style.transformOrigin = originFrom(iaPanel, iaBtn);
    iaPanel.animate([{ transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 560, easing: APPLE_EASE });
    iaCatcher.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    $$('.ia-head, .ia-box, .ia-foot', iaPanel).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 90 + i * 40, easing: APPLE_EASE, fill: 'backwards' }));
  }
  iaText.setSelectionRange(0, 0); iaText.scrollTop = 0; iaText.focus();
}
function closeIaEditor(force) {
  if (!iaOpen()) return;
  if (!force && iaText.value !== IA.saved && !confirm('Tu as des modifications non enregistrées. Fermer quand même ?')) return;
  iaPanel.dataset.closing = '1'; iaCatcher.classList.add('hidden');
  const done = () => { if (iaPanel.dataset.closing) { iaPanel.classList.add('ia-closed'); delete iaPanel.dataset.closing; } };
  if (reducedMotion()) { done(); return; }
  iaPanel.style.transformOrigin = originFrom(iaPanel, iaBtn);
  const a = iaPanel.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
  const fin = () => { done(); a.cancel(); };
  a.onfinish = fin; setTimeout(fin, 400);
}
async function saveIaMa() {
  if (iaSave.disabled) return;
  const r = await api.writeIaMa(iaText.value);
  if (!r.ok) { toast(`Erreur : ${r.error}`, true); return; }
  IA.saved = iaText.value; iaDirty();
  if (!reducedMotion()) $('.ia-state i', iaPanel).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.8)' }, { transform: 'scale(1)' }], { duration: 420, easing: APPLE_EASE });
  toast(`Consignes enregistrées : elles s'appliqueront aux prochaines sessions.`);
}
iaBtn.onclick = openIaEditor;
iaText.addEventListener('input', iaDirty);
iaText.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); iaText.setRangeText('  ', iaText.selectionStart, iaText.selectionEnd, 'end'); iaDirty(); } });
iaSave.onclick = saveIaMa;
iaCatcher.onclick = () => closeIaEditor();
$('.ia-close', iaPanel).onclick = () => closeIaEditor();

// « Mémoire de l'IA » : notes gardées d'une session à l'autre (proposées par l'IA, validées par l'utilisateur)
const memPanel = $('#mem-panel'), memCatcher = $('#mem-catcher'), memBtn = $('#btn-memoire'), memListEl = $('#mem-list');
const MEM = { notes: [], filter: '', q: '', editing: null };
let MEM_MAX = 5000; // remplacé par la limite de memoire.js (mem:list) : une seule source
const memOpen = () => !memPanel.classList.contains('ia-closed') && !memPanel.dataset.closing;
const memAgo = (d) => d ? relTime(new Date(d).getTime()) : '';
async function loadMem() {
  const r = await api.memList();
  if (!r.ok) { toast(`Mémoire illisible : ${r.error}`, true); return; }
  MEM.notes = r.notes; if (r.maxLen) MEM_MAX = r.maxLen; renderMem();
}
function renderMem() {
  const n = MEM.notes.length;
  $('#mem-count').textContent = n ? `${n} souvenir${n > 1 ? 's' : ''} · gardés d'une session à l'autre` : `Vide pour l'instant : l'IA proposera ses premiers souvenirs en travaillant`;
  const fb = $('#mem-filters'); fb.innerHTML = '';
  for (const [k, label] of [['', 'Tout'], ['erreur', 'Erreurs'], ['preference', 'Préférences'], ['projet', 'Projets'], ['savoir', 'Savoirs']]) {
    const c = MEM.notes.filter(x => !k || x.type === k).length;
    const b = h('button', 'mem-f' + (MEM.filter === k ? ' on' : ''), `${label} ${c}`);
    b.onclick = () => { MEM.filter = k; renderMem(); };
    fb.appendChild(b);
  }
  memListEl.innerHTML = '';
  const q = MEM.q.toLowerCase();
  const list = MEM.notes.filter(x => (!MEM.filter || x.type === MEM.filter) && (!q || `${x.sujet} ${x.texte}`.toLowerCase().includes(q)))
    .sort((a, b) => String(b.maj).localeCompare(String(a.maj)));
  if (MEM.editing === 'new') memListEl.appendChild(memEditor({ type: MEM.filter || 'projet', texte: '', sujet: '' }));
  if (!list.length && MEM.editing !== 'new') memListEl.appendChild(h('div', 'mem-empty', n ? 'Aucun souvenir ne correspond.' : `Quand l'IA fera une erreur que tu corriges, apprendra une de tes préférences ou une info sur un projet, elle te proposera de la retenir.`));
  for (const x of list) memListEl.appendChild(MEM.editing === x.id ? memEditor(x) : memCard(x));
}
function memCard(x) {
  const c = h('div', 'mem-note mem-' + x.type);
  const top = h('div', 'mem-top');
  top.append(h('span', 'mem-chip', MEM_LABEL[x.type] || x.type));
  if (x.sujet) top.append(h('span', 'mem-subj', x.sujet));
  const acts = h('div', 'mem-acts');
  const ed = h('button', 'i-x'); ed.title = 'Modifier'; ed.appendChild(svg('edit'));
  ed.onclick = () => { MEM.editing = x.id; renderMem(); };
  const del = h('button', 'i-x i-del'); del.title = 'Oublier ce souvenir'; del.appendChild(svg('trash'));
  del.onclick = async () => {
    if (!del.classList.contains('confirm')) { del.classList.add('confirm'); del.title = 'Clique à nouveau pour confirmer'; clearTimeout(del._t); del._t = setTimeout(() => del.classList.remove('confirm'), 3000); return; }
    const r = await api.memDelete(x.id);
    if (!r.ok) { toast(r.error, true); return; }
    c.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: 220, easing: APPLE_EASE }).onfinish = loadMem;
  };
  acts.append(ed, del); top.append(acts);
  c.append(top, h('div', 'mem-text', x.texte));
  const meta = [x.utilisations ? `utilisé ${x.utilisations} fois` : 'pas encore utilisé', x.maj ? `modifié ${memAgo(x.maj)}` : '', x.source === 'manuel' ? 'écrit par toi' : 'proposé par l’IA'].filter(Boolean).join(' · ');
  c.append(h('div', 'mem-meta', meta));
  return c;
}
function memEditor(x) {
  const c = h('div', 'mem-note mem-edit mem-' + x.type);
  const top = h('div', 'mem-top');
  const sel = h('select', 'mem-type');
  for (const [k, l] of Object.entries(MEM_LABEL)) { const o = h('option', '', l); o.value = k; if (k === x.type) o.selected = true; sel.appendChild(o); }
  sel.onchange = () => { c.className = 'mem-note mem-edit mem-' + sel.value; };
  const subj = h('input', 'mem-subj-in'); subj.placeholder = 'Sujet (ex. nom du projet)'; subj.value = x.sujet || ''; subj.maxLength = 60;
  top.append(sel, subj);
  const ta = h('textarea', 'mem-ta'); ta.value = x.texte; ta.maxLength = MEM_MAX; ta.rows = 3; ta.placeholder = 'Le souvenir, en une ou deux phrases…';
  const foot = h('div', 'mem-efoot');
  const cnt = h('span', 'mem-meta', `${ta.value.length}/${MEM_MAX}`);
  ta.oninput = () => { cnt.textContent = `${ta.value.length}/${MEM_MAX}`; };
  const cancel = h('button', 'mem-btn ghost', 'Annuler'); cancel.onclick = () => { MEM.editing = null; renderMem(); };
  const ok = h('button', 'mem-btn', 'Enregistrer');
  const save = async () => {
    const r = await api.memPut({ id: x.id, type: sel.value, texte: ta.value, sujet: subj.value });
    if (!r.ok) { toast(r.error, true); return; }
    MEM.editing = null; loadMem();
  };
  ok.onclick = save;
  c.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') cancel.onclick(); else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save(); });
  foot.append(cnt, cancel, ok);
  c.append(top, ta, foot);
  setTimeout(() => ta.focus(), 30);
  return c;
}
async function openMem() {
  MEM.editing = null; MEM.q = ''; $('#mem-search').value = '';
  await loadMem();
  delete memPanel.dataset.closing; memPanel.getAnimations().forEach(x => x.cancel());
  memPanel.classList.remove('ia-closed'); memCatcher.classList.remove('hidden');
  if (!reducedMotion()) {
    memPanel.style.transformOrigin = originFrom(memPanel, memBtn);
    memPanel.animate([{ transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 560, easing: APPLE_EASE });
    memCatcher.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    $$('.ia-head, .mem-bar, .mem-list, .ia-foot', memPanel).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 90 + i * 40, easing: APPLE_EASE, fill: 'backwards' }));
  }
}
function closeMem() {
  if (!memOpen()) return;
  memPanel.dataset.closing = '1'; memCatcher.classList.add('hidden');
  const done = () => { if (memPanel.dataset.closing) { memPanel.classList.add('ia-closed'); delete memPanel.dataset.closing; } };
  if (reducedMotion()) { done(); return; }
  memPanel.style.transformOrigin = originFrom(memPanel, memBtn);
  const a = memPanel.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
  const fin = () => { done(); a.cancel(); };
  a.onfinish = fin; setTimeout(fin, 400);
}
memBtn.onclick = openMem;
memCatcher.onclick = closeMem;
$('.mem-close', memPanel).onclick = closeMem;
$('#mem-search').oninput = (e) => { MEM.q = e.target.value.trim(); renderMem(); };
$('#mem-search').onkeydown = (e) => { if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; MEM.q = ''; renderMem(); } };
$('#mem-add').onclick = () => { MEM.editing = 'new'; renderMem(); memListEl.scrollTop = 0; };
// « Faire le point » : l'IA relit la conversation de l'onglet ouvert et propose ce qui mérite d'être retenu
$('#mem-reflect').onclick = () => {
  const tab = S.active && S.active.type === 'chat' ? S.active : null;
  if (!tab) { toast(`Ouvre d'abord la conversation sur laquelle l'IA doit faire le point.`, true); return; }
  if (tab.ephemeral) { toast(`Session éphémère : rien n'y est retenu. Garde la session pour pouvoir mémoriser.`, true); return; }
  closeMem();
  tab.ta.value = L(`Fais le point sur notre conversation pour ta mémoire. Relis-la et repère : (1) les erreurs que tu as faites et qui ont été corrigées, (2) mes préférences durables, (3) les infos durables sur un projet ou un programme. ` +
    `Avant de proposer, vérifie avec memoire_chercher que ce n'est pas déjà retenu (si une note existe, complète-la avec remplace). ` +
    `Propose ensuite chaque idée avec memoire_noter, une note courte par idée. S'il n'y a rien de durable à retenir, dis-le simplement, sans rien inventer.`);
  sendPrompt(tab);
};
// ---------- Outils téléchargeables ----------
// Bouton « Outils » de la barre latérale : outils gratuits (génération d'images…) téléchargés à la demande (outils.js).
// Une fois installé, l'outil d'image est proposé à l'IA dans les nouvelles conversations.
const toolsPanel = $('#tools-panel'), toolsCatcher = $('#tools-catcher'), toolsBtn = $('#btn-tools');
const TOOLS_UI = { list: [], prog: {} };
const toolsOpen = () => !toolsPanel.classList.contains('ia-closed') && !toolsPanel.dataset.closing;
const KIND_LABEL = { image: 'Génération d’images' };
function renderTools() {
  const box = $('#tools-list'); box.innerHTML = '';
  let kind = null;
  for (const t of TOOLS_UI.list) {
    if (t.kind !== kind) { kind = t.kind; box.appendChild(h('div', 'tools-sec', KIND_LABEL[kind] || kind)); }
    const card = h('div', 'mem-note tool-card'); card.dataset.tool = t.id;
    const top = h('div', 'tool-top');
    top.append(h('b', '', t.name), h('span', 'tool-by', t.by));
    const lic = h('button', 'tool-lic', t.license); lic.title = 'Voir la page officielle et la licence'; lic.onclick = () => api.openUrl(t.page);
    top.appendChild(lic);
    card.append(top, h('div', 'tool-desc', t.desc));
    const row = h('div', 'tool-row'), p = TOOLS_UI.prog[t.id];
    if (t.installing || p) {
      const pct = toolPct(p);
      const bar = h('div', 'pf-bar'), fill = h('i'); fill.style.cssText = `width:${pct}%;background:var(--accent)`; bar.appendChild(fill);
      const cancel = h('button', 'lib-btn ghost2', 'Annuler'); cancel.onclick = () => api.toolsCancel(t.id);
      row.append(bar, h('small', '', p ? toolProgText(p) : 'préparation…'), cancel);
    } else if (t.installed) {
      row.append(h('button', 'lib-btn done', '✓ Installé'), h('span', 'tool-by', 'Disponible pour l’IA dans les nouvelles conversations'));
      const del = h('button', 'lib-btn ghost2', 'Supprimer');
      del.onclick = async () => { if (!confirm(`Supprimer ${t.name} de cet ordinateur ?`)) return; await api.toolsRemove(t.id); loadTools(); };
      row.appendChild(del);
    } else {
      const b = h('button', 'lib-btn', `Installer · ${t.sizeGB} Go`);
      b.onclick = async () => {
        TOOLS_UI.prog[t.id] = { got: 0, total: t.sizeGB * 1e9 }; renderTools();
        const r = await api.toolsInstall(t.id);
        delete TOOLS_UI.prog[t.id];
        if (r.ok) toast(`${t.name} est installé : l’IA pourra générer des images dans les nouvelles conversations.`);
        else toast(`Installation de ${t.name} : ${r.error}`, r.error !== 'annulé');
        loadTools();
      };
      row.appendChild(b);
    }
    card.appendChild(row);
    box.appendChild(card);
  }
}
async function loadTools() { TOOLS_UI.list = await api.toolsList(); if (toolsOpen()) renderTools(); }
const toolPct = (p) => p && p.total ? Math.round(p.got / p.total * 100) : 0;
const toolProgText = (p) => `${toolPct(p)} % · ${(p.got / 1e9).toFixed(1)} / ${(p.total / 1e9).toFixed(1)} Go`;
// Progression : mise à jour sur place de la barre (tout reconstruire faisait clignoter la fenêtre)
if (api.onToolsProgress) api.onToolsProgress((p) => {
  TOOLS_UI.prog[p.id] = p;
  if (!toolsOpen()) return;
  const card = $(`#tools-list [data-tool="${CSS.escape(p.id)}"]`), fill = card && $('.pf-bar i', card), txt = card && $('.tool-row small', card);
  if (fill && txt) { fill.style.width = toolPct(p) + '%'; txt.textContent = toolProgText(p); } else renderTools();
});
// Panneau vitré (Outils, Prérequis) : ouverture depuis son bouton, fermeture par la croix, le fond ou Échap
function makePanel(panel, catcher, btn, onOpen) {
  const isOpen = () => !panel.classList.contains('ia-closed') && !panel.dataset.closing;
  async function open() {
    if (onOpen) await onOpen();
    delete panel.dataset.closing; panel.getAnimations().forEach(x => x.cancel());
    panel.classList.remove('ia-closed'); catcher.classList.remove('hidden');
    if (!reducedMotion()) {
      panel.style.transformOrigin = originFrom(panel, btn);
      panel.animate([{ transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 560, easing: APPLE_EASE });
      catcher.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    }
  }
  function close() {
    if (!isOpen()) return;
    panel.dataset.closing = '1'; catcher.classList.add('hidden');
    const done = () => { if (panel.dataset.closing) { panel.classList.add('ia-closed'); delete panel.dataset.closing; } };
    if (reducedMotion()) { done(); return; }
    panel.style.transformOrigin = originFrom(panel, btn);
    const a = panel.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(0.06)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
    const fin = () => { done(); a.cancel(); };
    a.onfinish = fin; setTimeout(fin, 400);
  }
  btn.onclick = open; catcher.onclick = close; $('.st-close', panel).onclick = close;
  return { open, close, isOpen };
}
const { open: openTools, close: closeTools } = makePanel(toolsPanel, toolsCatcher, toolsBtn, async () => { TOOLS_UI.list = await api.toolsList(); renderTools(); });

// ---------- Prérequis ----------
// Ce que l'installateur ne contient pas (ou ne peut pas contenir) : état réel vérifié à l'ouverture, avec le bon lien
const reqList = $('#req-list');
const reqLink = (label, url) => { const b = h('button', 'lib-btn ghost2', label); b.onclick = () => api.openUrl(url); return b; };
function reqCard(title, state, cls, desc, buttons) {
  const card = h('div', 'mem-note tool-card');
  card.style.setProperty('--mc', cls === 'ok' ? 'var(--green)' : cls === 'warn' ? 'var(--yellow)' : cls === 'bad' ? 'var(--red)' : 'var(--muted)');
  const top = h('div', 'tool-top'); top.append(h('b', '', title));
  const st = h('span', 'req-state ' + cls); st.append(h('i'), document.createTextNode(state)); top.appendChild(st);
  card.append(top, h('div', 'tool-desc', desc));
  if (buttons.length) { const row = h('div', 'tool-row'); row.append(...buttons); card.appendChild(row); }
  reqList.appendChild(card);
}
async function renderReq() {
  reqList.innerHTML = ''; reqList.appendChild(h('div', 'mem-empty', 'Vérification…'));
  const r = await api.reqStatus();
  reqList.innerHTML = '';
  reqList.appendChild(h('div', 'tools-sec', 'Indispensable'));
  const engineBtn = h('button', 'lib-btn', 'Installer le moteur');
  engineBtn.onclick = async () => { engineBtn.disabled = true; engineBtn.textContent = 'Installation…'; await api.installComponent('engine'); renderReq(); };
  reqCard('Moteur des IA (llama.cpp)', r.engine ? 'Installé' : 'Manquant', r.engine ? 'ok' : 'bad',
    'Fait tourner les IA sur cet ordinateur. Normalement inclus dans l’installateur.', r.engine ? [] : [engineBtn]);
  const libBtn = h('button', 'lib-btn' + (r.models ? ' ghost2' : ''), 'Ouvrir la bibliothèque');
  libBtn.onclick = () => { closeReq(); openLibrary(S.active || S.tabs[0]); };
  reqCard('Un modèle d’IA', r.models ? `${r.models} installé(s)` : 'Aucun modèle installé', r.models ? 'ok' : 'bad',
    'Les modèles sont trop gros pour l’installateur (2 à 50 Go) : choisis-en un dans la bibliothèque selon ta carte graphique.', [libBtn]);
  reqCard('Pilote de la carte graphique', r.gpus.length ? r.gpus.map(g => `${g.name} (${g.vramGB} ${cfgVal('uiLang') === 'fr' ? 'Go' : 'GB'})`).join(' + ') : 'Aucune carte graphique détectée', r.gpus.length ? 'ok' : 'warn',
    'Garde le pilote à jour pour de meilleures performances : NVIDIA (CUDA, indispensable pour les RTX 50), AMD ou Intel (Vulkan).', []);
  reqList.appendChild(h('div', 'tools-sec', 'Facultatif'));
  const t = r.tailscale || {};
  const tsState = !t.installed ? ['Non installé', 'warn'] : !t.connected ? ['Installé, non connecté', 'warn'] : !t.https ? ['Connecté · HTTPS à activer', 'warn']
    : t.phoneOnline ? ['Prêt · iPhone connecté', 'ok'] : t.phone ? ['Prêt · iPhone hors ligne', 'warn'] : ['Prêt · aucun iPhone dans ton réseau', 'warn'];
  reqCard('Tailscale (compagnon iPhone)', tsState[0], tsState[1],
    'Réseau privé gratuit pour utiliser NyroxDebrid depuis ton iPhone en HTTPS. Installe Tailscale sur ce PC et sur l’iPhone, connecte-toi avec le même compte, laisse-le activé sur l’iPhone, et active « HTTPS Certificates » dans la console Tailscale (page DNS).',
    [reqLink('Tailscale pour Windows', 'https://tailscale.com/download/windows'), reqLink('App iPhone', 'https://apps.apple.com/app/tailscale/id1470499037'), reqLink('Console (HTTPS)', 'https://login.tailscale.com/admin/dns')]);
  const toolsGo = h('button', 'lib-btn ghost2', 'Voir les outils'); toolsGo.onclick = () => { closeReq(); openTools(); };
  reqCard('Génération d’images', r.imageTools ? `${r.imageTools} outil(s) installé(s)` : 'Aucun outil installé', r.imageTools ? 'ok' : 'warn',
    'FLUX.1 schnell ou Stable Diffusion XL, à télécharger depuis le bouton « Outils » (7 à 10 Go).', [toolsGo]);
}
const { open: openReq, close: closeReq, isOpen: reqOpen } = makePanel($('#req-panel'), $('#req-catcher'), $('#btn-req'), async () => { renderReq(); });

// ---------- Petites fenêtres : mise à jour, premier lancement ----------
// showDialog() remplace le contenu d'une fenêtre unique (une seule à la fois) ; closeDialog() la ferme.
let DLG = null;
function closeDialog() { if (!DLG) return; DLG.catcher.remove(); DLG.box.remove(); DLG = null; }
function showDialog({ title, text = [], extra = null, buttons = [], onClose = null }) {
  if (!DLG) {
    const catcher = h('div', 'dlg-catcher'), box = h('div', 'mini-dlg');
    box.setAttribute('role', 'dialog');
    document.body.append(catcher, box);
    DLG = { catcher, box };
    if (!reducedMotion()) box.animate([{ opacity: 0, transform: 'translate(-50%, -48%) scale(.96)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }], { duration: 320, easing: APPLE_EASE });
  }
  DLG.onClose = onClose;
  DLG.catcher.onclick = () => { if (DLG.onClose) DLG.onClose(); };
  const { box } = DLG; box.innerHTML = '';
  box.appendChild(h('h2', '', title));
  for (const t of [].concat(text)) box.appendChild(h('p', '', t));
  if (extra) { const e = h('div', 'dlg-extra'); e.appendChild(extra); box.appendChild(e); }
  const row = h('div', 'dlg-btns');
  for (const b of buttons) { const el = h('button', 'lib-btn' + (b.ghost ? ' ghost2' : ''), b.label); el.onclick = b.onClick; row.appendChild(el); }
  box.appendChild(row);
  const main = row.querySelector('.lib-btn:not(.ghost2)') || row.lastChild; if (main) main.focus();
}

// Premier lancement sur cet appareil : prévenir que le 1er chargement d'un modèle est long (auto-optimisation)
function firstLaunchInfo() {
  if (S.cfg.firstLoadInfoDone !== false) return;
  const ok = () => { closeDialog(); S.cfg.firstLoadInfoDone = true; api.setConfig({ firstLoadInfoDone: true }); };
  showDialog({ title: 'Bienvenue dans NyroxDebrid 👋',
    text: ['Au premier chargement de chaque modèle d’IA, NyroxDebrid mesure les réglages les plus rapides pour votre ordinateur (cartes graphiques, mémoire, processeur).',
      'Cela peut prendre quelques minutes, une seule fois par modèle : les chargements suivants sont beaucoup plus rapides.'],
    buttons: [{ label: 'J’ai compris', onClick: ok }], onClose: ok });
}

// Vérifier les mises à jour : compare la version de l'app avec la dernière release GitHub
const fmtMB = (b) => Math.round(b / 1048576).toLocaleString(cfgVal('uiLang') === 'fr' ? 'fr-FR' : 'en-US');
async function checkUpdate() {
  const close = { label: 'Fermer', ghost: true, onClick: closeDialog };
  showDialog({ title: 'Mises à jour', text: 'Recherche d’une nouvelle version…', buttons: [], onClose: closeDialog });
  const r = await api.updateCheck();
  if (!DLG) return; // fermée entre-temps
  if (!r.ok) return showDialog({ title: 'Mises à jour', text: `Impossible de vérifier les mises à jour : ${r.error}`, buttons: [close], onClose: closeDialog });
  if (!r.newer && r.ahead) return showDialog({ title: 'Mises à jour', buttons: [close], onClose: closeDialog, // version de développement, pas encore publiée
    text: [`Votre version (${r.current}) est plus récente que la dernière version publiée sur GitHub (${r.latest}).`, 'Rien à installer : vous avez déjà la version la plus récente.'] });
  if (!r.newer) return showDialog({ title: 'Mises à jour', text: `NyroxDebrid est à jour (version ${r.current}).`, buttons: [close], onClose: closeDialog });
  const link = h('button', 'dlg-link', 'Voir les nouveautés'); link.onclick = () => api.openUrl(r.page);
  showDialog({ title: 'Mise à jour disponible',
    text: [`Une nouvelle version est disponible : ${r.latest} (vous avez la version ${r.current}).`, `Taille du téléchargement : ${fmtMB(r.asset.size)} Mo.`],
    extra: link, onClose: closeDialog,
    buttons: [{ label: 'Plus tard', ghost: true, onClick: closeDialog }, { label: 'Mettre à jour', onClick: () => downloadUpdate(r) }] });
}
function downloadUpdate(r) {
  const bar = h('div', 'pf-bar'), fill = h('i'), info = h('small', '', '0 %'), wrap = h('div');
  fill.style.cssText = 'width:0%;background:var(--accent)'; bar.appendChild(fill); wrap.append(bar, info);
  showDialog({ title: `Téléchargement de la version ${r.latest}`, text: 'L’installateur est téléchargé depuis la page officielle de NyroxDebrid sur GitHub.',
    extra: wrap, buttons: [{ label: 'Annuler', ghost: true, onClick: () => api.updateCancel() }] });
  const off = api.onUpdateProgress((p) => {
    const pct = p.total ? Math.round(p.got / p.total * 100) : 0;
    fill.style.width = pct + '%'; info.textContent = `${pct} % · ${fmtMB(p.got)} / ${fmtMB(p.total)} Mo`;
  });
  const close = { label: 'Fermer', onClick: closeDialog };
  api.updateDownload().then((res) => {
    if (typeof off === 'function') off();
    if (!DLG) return;
    if (res.ok) showDialog({ title: 'Téléchargement terminé', text: 'L’installateur est ouvert : suivez ses étapes pour terminer la mise à jour.', buttons: [close], onClose: closeDialog });
    else if (res.error === 'annulé') closeDialog();
    else showDialog({ title: 'Mises à jour', text: `Téléchargement impossible : ${res.error}`, buttons: [close], onClose: closeDialog });
  });
}
$('#btn-update').onclick = checkUpdate;

// Réglages partagés : chaque contrôle [data-cfg] est enregistré dans config.json ; un changement fait sur le PC
// ou sur l'iPhone est appliqué partout (événement config:changed envoyé par main.js à toutes les interfaces)
const CFG_DEFAULTS = { autoStart: false, closeToTray: true, accent: '', textSize: 14, reduceMotion: false,
  permissionMode: 'manual', notifyDone: true, sounds: false, localAtStartup: true, discordOn: false, uiLang: 'en' };
const cfgVal = (k) => (S.cfg[k] === undefined || S.cfg[k] === null) ? CFG_DEFAULTS[k] : S.cfg[k];
// texte envoyé à l'IA (suggestions) : dans la langue de l'interface
const L = (s) => cfgVal('uiLang') === 'fr' ? s : I18N.tr(s);
function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function applyAccent(hex) {
  const st = document.documentElement.style;
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) { ['--accent', '--accent-2', '--accent-rgb', '--on-accent'].forEach(p => st.removeProperty(p)); return; }
  const [r, g, b] = hexRgb(hex), light = (c) => Math.round(c + (255 - c) * 0.35);
  st.setProperty('--accent', hex);
  st.setProperty('--accent-2', `rgb(${light(r)}, ${light(g)}, ${light(b)})`);
  st.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  st.setProperty('--on-accent', (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#111111' : '#ffffff');
}
function applySettings() {
  for (const el of $$('[data-cfg]')) {
    const k = el.dataset.cfg, v = cfgVal(k);
    if (el.classList.contains('swatches')) $$('button', el).forEach(b => b.classList.toggle('on', b.dataset.v === (v || '')));
    else if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v;
  }
  applyAccent(cfgVal('accent'));
  const size = Number(cfgVal('textSize')) || 14;
  document.documentElement.style.zoom = size === 14 ? '' : String(size / 14);
  document.documentElement.classList.toggle('reduce-motion', !!cfgVal('reduceMotion'));
}
function setupSettings() {
  for (const el of $$('[data-cfg]')) {
    const k = el.dataset.cfg;
    // changer de langue recharge l'interface (les textes sont traduits à l'affichage)
    const save = async (v) => { S.cfg[k] = v; applySettings(); await api.setConfig({ [k]: v }); if (k === 'uiLang') location.reload(); };
    if (el.classList.contains('swatches')) $$('button', el).forEach(b => b.onclick = () => save(b.dataset.v || ''));
    else if (el.type === 'checkbox') el.onchange = () => save(el.checked);
    else if (el.type === 'range') el.onchange = () => save(Number(el.value));
    else el.onchange = () => save(el.value);
  }
  applySettings();
  if (api.onConfigChanged) api.onConfigChanged((cfg) => {
    const theme = cfg.theme !== S.cfg.theme;
    if (cfg.uiLang && cfg.uiLang !== cfgVal('uiLang')) return location.reload(); // langue changée sur un autre appareil
    Object.assign(S.cfg, cfg);
    applySettings();
    if (theme) applyTheme(cfg.theme || 'default', { animate: true });
    renderRecents();
  });
  // une conversation créée ou renommée sur un autre appareil (PC ↔ iPhone) apparaît tout de suite dans l'historique
  let histTimer = null;
  if (api.onSessionsChanged) api.onSessionsChanged(() => { clearTimeout(histTimer); histTimer = setTimeout(loadHistory, 400); });
  // session supprimée sur un autre écran : ses onglets ouverts ici se ferment
  // une session affichée ici vient de démarrer sur un autre écran : on s'y rattache pour la suivre en direct
  if (api.onChatLive) api.onChatLive((sid) => { for (const t of S.tabs) if (t.type !== 'term' && !t.ephemeral && t.sessionId === sid && !t.alive && !t.closing) startChat(t); });
  if (api.onSessionDeleted) api.onSessionDeleted((id) => { for (const t of S.tabs.filter(x => x.sessionId === id)) closeTab(t); });
}
// petit son (sans fichier) quand l'IA a besoin de vous ou a terminé
let audioCtx = null;
function chime() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.12); g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.35);
      o.connect(g).connect(audioCtx.destination); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.4);
    });
  } catch {}
}
// « Compagnon iPhone » : active le pont réseau (pont-mobile.js), affiche l'adresse et le code d'appairage
function setupMobileSettings() {
  const group = $('#st-mobile');
  if (api.mobile || !api.mobileStatus) { group.previousElementSibling.remove(); group.remove(); return; } // réglage du PC seulement
  const on = $('#st-mobile-on'), sub = $('#st-mobile-sub'), pair = $('#st-mobile-pair'), code = $('#st-mobile-code');
  const forget = $('#st-mobile-forget'), devices = $('#st-mobile-devices');
  let codeTimer = null;
  // liste des appareils : nom, rôle, dernière connexion, changer de rôle, retirer
  const devlist = $('#st-mobile-devlist');
  const ago = (iso) => { if (!iso) return 'jamais connecté'; const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
  const renderDevices = (st) => {
    devlist.innerHTML = '';
    for (const d of st.devices) {
      const row = h('div', 'st-row st-dev');
      const ico = h('div', 'st-ico'); ico.style.setProperty('--c', d.role === 'guest' ? '#ff9f0a' : '#7c83ff');
      ico.innerHTML = '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>';
      const txt = h('span', '', d.name);
      txt.append(h('small', 'st-sub', `${d.role === 'guest' ? 'Invité' : 'Propriétaire'} · ${d.online ? 'connecté' : ago(d.last)}`));
      const role = h('button', 'st-dev-btn', d.role === 'guest' ? 'Passer propriétaire' : 'Passer invité');
      role.onclick = async () => {
        if (d.role === 'guest' && !confirm(`Donner à « ${d.name} » un accès complet à ce PC (fichiers, commandes, réglages) ?`)) return;
        render(await api.mobileRole(d.id, d.role === 'guest' ? 'owner' : 'guest'));
      };
      const del = h('button', 'st-dev-btn danger', 'Retirer');
      del.onclick = async () => {
        if (!confirm(`Retirer « ${d.name} » ? Il ne pourra plus se connecter.`)) return;
        const wipe = confirm(`Supprimer aussi ses conversations et ses fichiers ?\n\nOK : tout supprimer définitivement.\nAnnuler : les garder sur ce PC.`);
        render(await api.mobileRemove(d.id, wipe));
        toast(`« ${d.name} » a été retiré${wipe ? ', avec ses données' : ''}.`);
      };
      row.append(ico, txt, ...(d.role === 'guest' ? [role] : []), del); // invités désactivés : seulement « Passer propriétaire »
      devlist.appendChild(row);
    }
  };
  const render = (st) => {
    renderDevices(st);
    on.checked = st.running;
    pair.classList.toggle('hidden', !st.running);
    forget.classList.toggle('hidden', !st.devices.length);
    devices.textContent = 'Leurs conversations restent enregistrées sur ce PC';
    sub.textContent = st.error ? `Impossible de démarrer : ${st.error}`
      : st.running ? `Connexion sécurisée (HTTPS) par Tailscale : ${st.remote}`
      : 'Utiliser NyroxDebrid depuis ton iPhone, de façon sécurisée avec Tailscale';
  };
  const refresh = async () => render(await api.mobileStatus());
  // Activation : on explique d'abord ce qu'il faut (compte Tailscale gratuit, HTTPS activé), puis on démarre
  const enable = async () => {
    on.disabled = true;
    const st = await api.mobileEnable(true);
    on.disabled = false; render(st);
    if (st.running) return toast('Compagnon iPhone activé : connexion sécurisée par Tailscale.');
    const e = st.tsError || {};
    const links = { absent: ['Télécharger Tailscale', 'https://tailscale.com/download'], https: ['Ouvrir la console Tailscale (DNS)', 'https://login.tailscale.com/admin/dns'] }[e.code];
    const extra = links ? (() => { const b = h('button', 'dlg-link', links[0]); b.onclick = () => api.openUrl(links[1]); return b; })() : null;
    const how = { absent: 'Installe Tailscale sur ce PC, connecte-toi avec ton compte, puis réessaie.',
      off: 'Ouvre Tailscale sur ce PC (icône près de l’horloge) et connecte-toi, puis réessaie.',
      https: 'Dans la console Tailscale, page « DNS » : active « MagicDNS » puis « HTTPS Certificates », puis réessaie.' }[e.code] || '';
    showDialog({ title: 'Compagnon iPhone', text: [e.message || 'Impossible de démarrer le compagnon iPhone.', how].filter(Boolean), extra,
      buttons: [{ label: 'Fermer', ghost: true, onClick: closeDialog }, { label: 'Réessayer', onClick: () => { closeDialog(); enable(); } }], onClose: closeDialog });
  };
  on.onchange = async () => {
    if (!on.checked) { on.disabled = true; render(await api.mobileEnable(false)); on.disabled = false; return; }
    on.checked = false; // activé seulement après la fenêtre d'explication
    const link = h('div');
    for (const [l, u] of [['Tailscale pour Windows', 'https://tailscale.com/download/windows'], ['App iPhone', 'https://apps.apple.com/app/tailscale/id1470499037']]) {
      const b = h('button', 'dlg-link', l); b.style.marginRight = '14px'; b.onclick = () => api.openUrl(u); link.appendChild(b);
    }
    showDialog({ title: 'Compagnon iPhone : ce qu’il faut', extra: link, onClose: closeDialog,
      text: ['Pour une connexion sécurisée (HTTPS, chiffrée de bout en bout), le compagnon iPhone passe par Tailscale, un réseau privé gratuit pour un usage personnel. Il te faut :',
        '1. Un compte Tailscale (gratuit).', '2. L’app Tailscale sur ce PC, connectée à ce compte.',
        '3. L’app Tailscale sur l’iPhone (App Store), connectée au MÊME compte, et activée (icône VPN en haut de l’écran) à chaque utilisation.',
        '4. « HTTPS Certificates » activé dans la console Tailscale (page DNS).',
        'Tes conversations ne passent pas par Tailscale en clair : elles circulent chiffrées de ton iPhone à ton PC. Tout est aussi expliqué dans le bouton « Prérequis ».'],
      buttons: [{ label: 'Annuler', ghost: true, onClick: closeDialog }, { label: 'Activer', onClick: () => { closeDialog(); enable(); } }] });
  };
  // Appairage : QR code + lien (contenant le code) + code à 6 chiffres ; « Partout » = adresse Tailscale (conseillée)
  const box = $('#st-mobile-pairbox');
  let pairing = null, which = 'remote', role = 'owner'; // partage invité désactivé (audit de sécurité) ; adresse : Tailscale (HTTPS) seulement
  const ROLE_HELP = {
    guest: 'Invité : ses propres conversations, l’IA limitée à son dossier, aucun accès à tes fichiers, commandes ni réglages.',
    owner: 'Propriétaire : accès complet à ce PC, comme toi. À réserver à tes propres appareils.',
  };
  const showRole = () => { $$('.pb-role button', box).forEach(b => b.classList.toggle('on', b.dataset.r === role)); $('.pb-role-help', box).textContent = ROLE_HELP[role]; };
  // partage invité en développement : désactivé, seul le rôle propriétaire peut être choisi
  $$('.pb-role button', box).forEach(b => b.onclick = () => { if (role === b.dataset.r || b.dataset.r === 'guest') return; role = b.dataset.r; showRole(); pair.onclick(); });
  const showPairing = () => {
    if (!pairing) return;
    which = 'remote';
    $$('.pb-seg button', box).forEach(b => { b.classList.toggle('on', b.dataset.k === which); b.disabled = !pairing.links[b.dataset.k]; });
    $('.pb-qr', box).src = pairing.qr[which] || '';
    $('.pb-code', box).textContent = `${pairing.code.slice(0, 3)} ${pairing.code.slice(3)}`;
    $('.pb-link span', box).textContent = pairing.links[which] || 'Aucune adresse disponible';
  };
  $$('.pb-seg button', box).forEach(b => b.onclick = () => { which = b.dataset.k; showPairing(); });
  $('.pb-copy', box).onclick = () => { const l = pairing && pairing.links[which]; if (l) navigator.clipboard.writeText(l).then(() => toast('Lien copié.')); };
  pair.onclick = async () => {
    pairing = await api.mobileCode(role);
    clearInterval(codeTimer);
    box.classList.remove('hidden'); showRole(); showPairing();
    const tick = () => {
      const left = Math.max(0, Math.round((pairing.until - Date.now()) / 1000));
      code.textContent = left ? `Valable encore ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · clique pour un nouveau code` : 'Code expiré : clique pour en afficher un nouveau';
      if (!left) { clearInterval(codeTimer); box.classList.add('hidden'); pairing = null; }
    };
    tick(); codeTimer = setInterval(tick, 1000);
  };
  forget.onclick = async () => { render(await api.mobileForget()); toast('Tous les appareils ont été déconnectés.'); };
  api.onMobileChanged(() => { refresh(); clearInterval(codeTimer); box.classList.add('hidden'); pairing = null; code.textContent = 'Affiche un QR code et un code à 6 chiffres, valables 5 minutes'; });
  gearBtn.addEventListener('click', refresh);
  refresh();
}
const stPanel = $('#settings'), stCatcher = $('#settings-catcher'), gearBtn = $('#btn-settings');
// Répartition multi-GPU : invisible avec une seule carte ; Tensor Split grisé si le modèle de l'onglet n'est pas compatible
async function refreshSplit() {
  if (!api.splitInfo) return;
  const row = $('#st-split-row'), sel = $('#st-split'), sub = $('#st-split-sub');
  const model = S.active && S.active.local;
  const info = await api.splitInfo(model).catch(() => null);
  row.classList.toggle('hidden', !(info && info.multi));
  if (!info || !info.multi) return;
  sel.value = info.mode;
  sel.querySelector('[value=tensor]').disabled = !info.compatible;
  sub.textContent = !model ? 'Appliquée au prochain chargement de l’IA'
    : info.compatible ? `${aliasOf(model)} est compatible avec Tensor Split · appliquée au prochain chargement`
    : `${aliasOf(model)} n’est pas compatible avec Tensor Split : Layer Split est utilisé`;
}
$('#st-split').onchange = (e) => { S.cfg.splitMode = e.target.value; api.setConfig({ splitMode: e.target.value }); toast('Répartition multi-GPU : appliquée au prochain chargement de l’IA (bouton « Décharger » pour l’appliquer tout de suite).'); };
gearBtn.addEventListener('click', refreshSplit);
const settingsOpen = () => !stPanel.classList.contains('st-closed') && !stPanel.dataset.closing;
function placeSegPill(seg) {
  const on = $('button.on', seg) || $('button', seg), pill = $('.seg-pill', seg);
  pill.style.width = on.offsetWidth + 'px';
  pill.style.transform = `translateX(${on.offsetLeft - 2}px)`;
}
function openSettings() {
  delete stPanel.dataset.closing;
  stPanel.getAnimations().forEach(a => a.cancel());
  stPanel.classList.remove('st-closed'); stCatcher.classList.remove('hidden'); gearBtn.classList.add('open');
  if (reducedMotion()) return;
  stPanel.style.transformOrigin = originFrom(stPanel, gearBtn);
  // uniquement transform + opacity (animé par la carte graphique)
  stPanel.animate([
    { transform: 'scale(0.06)', opacity: 0 },
    { opacity: 1, offset: 0.3 },
    { transform: 'scale(1)', opacity: 1 },
  ], { duration: 560, easing: APPLE_EASE });
  $$('.st-group-label, .st-group, .st-about', stPanel).forEach((el, i) =>
    el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: 440, delay: 80 + i * 22, easing: APPLE_EASE, fill: 'backwards' }));
}
// Préparation du panneau pendant un temps mort après le lancement : mise en page, dessin et
// couches graphiques sont prêts avant le premier clic (évite le gel à la 1re ouverture)
function warmUpSettings() {
  $$('.segmented', stPanel).forEach(placeSegPill);
  stPanel.style.opacity = '0.002'; stPanel.style.visibility = 'visible';
  stPanel.animate([{ transform: 'scale(.99)' }, { transform: 'scale(1)' }], { duration: 60 });
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
    stPanel.style.opacity = ''; stPanel.style.visibility = '';
  }, 80)));
}
function closeSettings() {
  if (!settingsOpen()) return;
  stPanel.dataset.closing = '1';
  gearBtn.classList.remove('open'); stCatcher.classList.add('hidden');
  if (reducedMotion()) { stPanel.classList.add('st-closed'); delete stPanel.dataset.closing; return; }
  stPanel.style.transformOrigin = originFrom(stPanel, gearBtn);
  const a = stPanel.animate([
    { transform: 'scale(1)', opacity: 1 },
    { transform: 'scale(0.06)', opacity: 0 },
  ], { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
  const done = () => { if (stPanel.dataset.closing) { stPanel.classList.add('st-closed'); delete stPanel.dataset.closing; } a.cancel(); };
  a.onfinish = done;
  setTimeout(done, 400); // sécurité si la fenêtre est masquée pendant l'animation
}
gearBtn.onclick = (e) => { e.stopPropagation(); settingsOpen() ? closeSettings() : openSettings(); };
stCatcher.onclick = closeSettings;
$('.st-close', stPanel).onclick = closeSettings;
$$('.segmented', stPanel).forEach(seg => $$('button', seg).forEach(b => b.onclick = () => {
  $$('button', seg).forEach(x => x.classList.toggle('on', x === b)); placeSegPill(seg);
}));
$('#btn-ephemeral').onclick = () => newEphemeralTab();
$('#btn-new-conv').onclick = () => {
  const t = S.active;
  if (t && t.type === 'chat') newConversation(t); else newTab('chat');
};
$('#btn-refresh-hist').onclick = loadHistory;
const hs = $('#hist-search');
hs.addEventListener('input', () => { S.deepHits = null; renderHistory(); });
hs.addEventListener('keydown', async (e) => {
  if (e.key === 'Enter' && hs.value.trim() && S.cwd) {
    const ids = await api.sessionsSearch(S.cwd, hs.value.trim());
    S.deepHits = new Set(ids); renderHistory();
  }
  if (e.key === 'Escape') { hs.value = ''; S.deepHits = null; renderHistory(); hs.blur(); }
});

// Panneau de gauche redimensionnable : poignée sur son bord droit (double-clic = largeur d'origine)
const SIDE_W = { def: 260, min: 220, max: 460 };
function setupSidebarResize() {
  const side = $('#sidebar');
  if (!side || document.documentElement.classList.contains('mobile')) return;
  const clamp = (w) => Math.round(Math.min(Math.max(w, SIDE_W.min), Math.min(SIDE_W.max, window.innerWidth * 0.45)));
  const apply = (w) => side.style.setProperty('--side-w', clamp(w) + 'px');
  apply(+S.cfg.sidebarWidth || SIDE_W.def);
  const grip = h('div', 'side-resize'); grip.title = 'Glisser pour changer la largeur · double-clic : largeur d’origine';
  grip.setAttribute('role', 'separator'); grip.setAttribute('aria-orientation', 'vertical');
  side.appendChild(grip);
  const save = () => { const w = side.getBoundingClientRect().width; S.cfg.sidebarWidth = Math.round(w); api.setConfig({ sidebarWidth: Math.round(w) }); };
  let start = null, frame = 0;
  // suivi sur toute la fenêtre : la souris peut quitter la poignée (8 px) pendant le glissement
  const move = (e) => {
    const w = start.w + e.clientX - start.x;
    cancelAnimationFrame(frame); frame = requestAnimationFrame(() => apply(w)); // une mise à jour par image : déplacement fluide
  };
  const up = () => {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('blur', up);
    start = null; document.documentElement.classList.remove('side-resizing');
    save();
  };
  grip.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    start = { x: e.clientX, w: side.getBoundingClientRect().width };
    document.documentElement.classList.add('side-resizing');
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('blur', up);
  };
  grip.ondblclick = () => { apply(SIDE_W.def); save(); };
  window.addEventListener('resize', () => apply(+S.cfg.sidebarWidth || SIDE_W.def));
}

// Raccourcis clavier
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey && k === 't') { e.preventDefault(); newTab(e.shiftKey ? 'term' : 'chat'); }
  else if (e.ctrlKey && k === 'w') { e.preventDefault(); if (S.active) closeTab(S.active); }
  else if (e.ctrlKey && e.key === 'Tab') { e.preventDefault(); cycleTabs(e.shiftKey ? -1 : 1); }
  else if (e.ctrlKey && e.shiftKey && k === 'n') { e.preventDefault(); newEphemeralTab(); }
  else if (e.ctrlKey && k === 'o') { e.preventDefault(); pickProject(); }
  else if (e.ctrlKey && k === 'k') { e.preventDefault(); hs.focus(); hs.select(); }
  else if (e.ctrlKey && k === 's' && iaOpen()) { e.preventDefault(); saveIaMa(); }
  else if (e.key === 'Escape' && iaOpen()) { closeIaEditor(); }
  else if (e.key === 'Escape' && memOpen()) { if (MEM.editing) { MEM.editing = null; renderMem(); } else closeMem(); }
  else if (e.key === 'Escape' && DLG) { if (DLG.onClose) DLG.onClose(); }
  else if (e.key === 'Escape' && toolsOpen()) { closeTools(); }
  else if (e.key === 'Escape' && reqOpen()) { closeReq(); }
  else if (e.key === 'Escape' && LB.open) { closeLightbox(); }
  else if (e.key === 'Escape' && settingsOpen()) { closeSettings(); }
  else if (e.key === 'Escape' && PF.tab) { closePerf(); }
  else if (e.key === 'Escape' && !libPanel.classList.contains('lib-closed')) { closeLibrary(); }
  else if (e.key === 'Escape' && S.active && S.active.type === 'chat' && S.active.queued > 0) { interrupt(S.active); }
});
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());
setInterval(() => { if (S.history.length) renderHistory(); }, 60000);

// ---------- Premier lancement ----------
// Installe tout seul ce qui manque (moteur llama.cpp, IA intégrée) et l'explique à l'utilisateur :
// Internet est requis cette fois-là seulement. L'écran peut passer en arrière-plan (un toast annonce la fin).
const FR = { el: $('#firstrun'), bg: false };
function openFirstRun(st) {
  const el = FR.el;
  $('.fr-model', el).textContent = st.rec ? `${st.rec.model} (${st.rec.params}) — choisie d’après ${st.rec.why}` : `${st.builtin} — voit les images et parle français`;
  for (const li of $$('.fr-steps li', el)) {
    li.className = st[li.dataset.step] ? '' : 'skip';
    if (!st[li.dataset.step]) $('span', li).textContent = 'déjà installé';
  }
  $('.fr-retry', el).classList.add('hidden');
  $('.fr-label', el).classList.remove('err');
  FR.bg = false;
  el.classList.remove('hidden');
}
function updateFirstRun(p) {
  const el = FR.el, order = ['engine', 'model'];
  const idx = order.indexOf(p.step);
  for (const li of $$('.fr-steps li', el)) {
    if (li.classList.contains('skip')) continue;
    const i = order.indexOf(li.dataset.step);
    li.classList.toggle('active', i === idx);
    li.classList.toggle('ok', p.step === 'done' || (idx >= 0 && i < idx));
  }
  const bar = $('.fr-bar', el);
  bar.classList.toggle('indet', p.pct == null);
  $('i', bar).style.transform = p.pct == null ? '' : `scaleX(${Math.max(0, Math.min(1, p.pct))})`;
  $('.fr-label', el).textContent = p.label + (p.pct != null && p.step !== 'done' ? ` ${Math.round(p.pct * 100)} %` : '');
}
async function firstRun(force) {
  const st = await api.firstRunStatus();
  if (!st.todo && !force) return;
  openFirstRun(st);
  const el = FR.el;
  // Les suppléments (moteur llama.cpp, IA conseillée) ne sont pas dans le Setup : on les propose, l'utilisateur décide.
  if (!force) {
    $('.fr-label', el).textContent = 'Cliquez sur « Installer » pour commencer.';
    for (const c of ['.fr-go', '.fr-later']) $(c, el).classList.remove('hidden');
    $('.fr-bg', el).classList.add('hidden');
    const go = await new Promise((res) => { $('.fr-go', el).onclick = () => res(true); $('.fr-later', el).onclick = () => res(false); });
    for (const c of ['.fr-go', '.fr-later']) $(c, el).classList.add('hidden');
    if (!go) { el.classList.add('hidden'); toast('Vous pourrez installer le moteur llama.cpp plus tard depuis le menu de l’IA.'); return; }
  }
  $('.fr-bg', el).classList.remove('hidden');
  $('.fr-bg', el).onclick = () => { FR.bg = true; el.classList.add('hidden'); toast('La préparation continue en arrière-plan.'); };
  $('.fr-retry', el).onclick = () => firstRun(true);
  const off = api.onFirstRunProgress(updateFirstRun);
  S.firstRunPromise = api.firstRun();
  const r = await S.firstRunPromise.finally(() => { S.firstRunPromise = null; });
  off();
  if (!r.ok) {
    for (const li of $$('.fr-steps li.active', el)) { li.classList.remove('active'); li.classList.add('err'); }
    const lbl = $('.fr-label', el);
    lbl.classList.add('err');
    lbl.textContent = `La préparation n’a pas abouti : ${(r.errors || []).join(' · ') || 'erreur inconnue'}. Vérifiez la connexion Internet puis réessayez.`;
    $('.fr-retry', el).classList.remove('hidden');
    if (FR.bg) { el.classList.remove('hidden'); FR.bg = false; }
    return;
  }
  updateFirstRun({ step: 'done', label: 'Tout est prêt : votre IA intégrée fonctionne maintenant sans Internet.', pct: 1 });
  setTimeout(() => el.classList.add('hidden'), FR.bg ? 0 : 1800);
  if (FR.bg) toast('NyroxDebrid est prêt : l’IA intégrée est installée.');
  // premier onglet encore vide : il passe sur l'IA intégrée
  const t = S.tabs[0];
  if (t && t.type === 'chat' && !t.hasMessages && !t.local) startupLocal(t).catch(() => {});
}

// ======================================================================
// Démarrage
// ======================================================================
(async function init() {
  S.cfg = await api.getConfig();
  I18N.start(cfgVal('uiLang'));
  firstLaunchInfo();
  setupSidebarResize();
  $('#about-version').textContent = `Version ${S.cfg.version}`;
  applyTheme(S.cfg.theme || 'default');
  renderRecents();
  // Au lancement : le dernier projet choisi s'il existe, sinon une session rapide prête à l'emploi
  if (S.cfg.lastCwd && await api.dirExists(S.cfg.lastCwd)) await setProject(S.cfg.lastCwd);
  else await setQuickMode();
  // IA locale au démarrage (Paramètres) : dernière IA locale utilisée + vérification en arrière-plan
  setupSettings();
  // Mémoire de conversation (taille du contexte de l'IA)
  // Niveau de réflexion : appliqué dès le prochain message, sans relancer la conversation
  const stThink = $('#st-think');
  stThink.value = S.cfg.thinkLevel || 'normal';
  stThink.onchange = () => { S.cfg.thinkLevel = stThink.value; api.setConfig({ thinkLevel: stThink.value }); toast({ rapide: 'Réflexion rapide : réponses immédiates.', normal: 'Réflexion normale.', approfondi: 'Réflexion approfondie : plus lent, mais l’IA vérifie ses calculs et relit sa réponse.', expert: 'Mode expert : l’IA teste son code et se relit de façon critique avant de conclure. Nettement plus lent.' }[stThink.value]); };
  const stCtx = $('#st-ctx');
  stCtx.value = String(S.cfg.ctxMode || 'auto');
  stCtx.onchange = () => { S.cfg.ctxMode = stCtx.value; api.setConfig({ ctxMode: stCtx.value }); toast('Nouvelle mémoire de conversation : appliquée au prochain chat ou au prochain changement d’IA.'); };
  const stLocal = $('#st-local-startup');
  if (stLocal.checked && !api.isTest && S.tabs[0] && S.tabs[0].type === 'chat') startupLocal(S.tabs[0]).catch(() => {});
  setupMobileSettings();
  // premier lancement (ou élément manquant) : installation automatique, avec l'écran « Internet requis »
  if (!api.isTest) firstRun().catch(() => {});
  // préparation en arrière-plan, pendant les temps morts (après l'affichage du premier onglet)
  const mark = (n) => { if (api.isTest) (window.__marks = window.__marks || []).push(n + '@' + Math.round(performance.now())); };
  mark('init-fin');
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { S.booted = true; }, 150)));
  setTimeout(() => idle(() => {
    mark('warmup'); warmUpSettings();
    idle(() => { mark('hljs'); loadHljs().then(() => mark('hljs-ok')).catch(() => {}); });
    idle(() => { mark('xterm'); loadXterm().then(() => mark('xterm-ok')).catch(() => {}); }, 4000);
  }), 900);
})();

// ---------- Mise à jour appliquée : bouton « Relancer » ----------
// Visible seulement quand les fichiers de l'application ont changé depuis son lancement. Rien ne se relance tout seul.
(function relaunchButton() {
  const b = document.getElementById('btn-relaunch');
  if (!b || !api.onUpdateReady) return; // interface du téléphone : pas de relance
  const label = b.textContent;
  // on = true (version de dev : fichiers changés) ou { version } (app installée : Setup plus récent sur le Bureau)
  const show = (on) => {
    b.classList.toggle('hidden', !on);
    b.disabled = false;
    b.textContent = on && on.version ? `⬆ Installer la mise à jour ${on.version}` : label;
    b.title = on && on.version ? 'Un Setup plus récent est sur le Bureau : fermer l’application et lancer l’installation' : 'Une mise à jour a été appliquée : relancer l’application pour l’utiliser';
  };
  api.updateState().then(show).catch(() => {});
  api.onUpdateReady(show);
  b.onclick = () => {
    const busy = S.tabs.some(t => t.queued > 0);
    if (busy && !confirm('L’IA est en train de répondre : relancer maintenant va interrompre sa réponse. Relancer quand même ?')) return;
    b.disabled = true; b.textContent = 'Relance…';
    api.relaunchApp();
  };
})();
