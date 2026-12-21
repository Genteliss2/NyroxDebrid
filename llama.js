// Moteur llama.cpp (CUDA) de NyroxDebrid.
// Il remplace Ollama en gardant la MÊME interface HTTP (127.0.0.1:11436, /api/chat, /api/generate, /api/tags, /api/ps,
// /api/show, /api/pull, /api/version) : le reste de l'application parle au moteur comme avant.
// Derrière, un seul llama-server (port interne) fait tourner le modèle choisi. Son option --fit remplit la mémoire vidéo de
// toutes les cartes (marge réglable), puis met le reste en mémoire vive ; pour un modèle MoE, ce sont les experts qui
// passent en RAM en premier, ce qui garde les réponses rapides.
// Modèles : fichiers GGUF dans <dossier>/gguf/<nom>/ (avec info.json), ou modèles déjà téléchargés par Ollama
// (manifests + blobs), lus sur place quand llama.cpp sait les lire.
'use strict';
const http = require('http');
const net = require('net');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFile } = require('child_process');
// IPv4 d'abord : derrière certains VPN, la connexion IPv6 échoue au bout de ~10 s (« fetch failed », UND_ERR_CONNECT_TIMEOUT)
try { require('dns').setDefaultResultOrder('ipv4first'); net.setDefaultAutoSelectFamily(true); } catch {}
// requête avec 2 nouveaux essais en cas d'erreur réseau passagère
async function retryFetch(url, opts = {}) {
  for (let i = 1; ; i++) {
    try { return await fetch(url, opts); }
    catch (e) { if (i >= 3 || (opts.signal && opts.signal.aborted)) throw e; await new Promise(r => setTimeout(r, 1000 * i)); }
  }
}

// ---------- Lecture de l'en-tête GGUF (métadonnées seulement) ----------
const SHORT = new Error('short');
function parseGguf(buf) {
  let o = 0;
  const need = (n) => { if (o + n > buf.length) throw SHORT; };
  const u32 = () => { need(4); const v = buf.readUInt32LE(o); o += 4; return v; };
  const u64 = () => { need(8); const v = Number(buf.readBigUInt64LE(o)); o += 8; return v; };
  const str = () => { const n = u64(); need(n); const s = buf.toString('utf8', o, o + n); o += n; return s; };
  const SIZES = { 0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8 };
  const val = (t) => {
    switch (t) {
      case 0: need(1); return buf.readUInt8(o++);
      case 1: need(1); return buf.readInt8(o++);
      case 2: need(2); o += 2; return buf.readUInt16LE(o - 2);
      case 3: need(2); o += 2; return buf.readInt16LE(o - 2);
      case 4: return u32();
      case 5: need(4); o += 4; return buf.readInt32LE(o - 4);
      case 6: need(4); o += 4; return buf.readFloatLE(o - 4);
      case 7: need(1); return !!buf.readUInt8(o++);
      case 8: return str();
      case 10: return u64();
      case 11: need(8); o += 8; return Number(buf.readBigInt64LE(o - 8));
      case 12: need(8); o += 8; return buf.readDoubleLE(o - 8);
      case 9: {
        const et = u32(), n = u64();
        if (et === 8) { const keep = n <= 64; const a = []; for (let i = 0; i < n; i++) { const s = str(); if (keep) a.push(s); } return keep ? a : { length: n }; }
        if (n > 4096) { need(n * SIZES[et]); o += n * SIZES[et]; return { length: n }; } // grandes listes (tokenizer) : sautées
        const a = []; for (let i = 0; i < n; i++) a.push(val(et)); return a;
      }
      default: throw new Error('type GGUF inconnu ' + t);
    }
  };
  need(4); if (buf.toString('latin1', 0, 4) !== 'GGUF') throw new Error("ce fichier n'est pas un modèle GGUF");
  o = 4; u32(); u64(); const kvs = u64();
  const meta = {};
  for (let i = 0; i < kvs; i++) { const k = str(); meta[k] = val(u32()); }
  return meta;
}
const ggufCache = new Map();
function readGguf(file) {
  let st; try { st = fs.statSync(file); } catch { return null; }
  const key = file + '|' + st.mtimeMs;
  if (ggufCache.has(key)) return ggufCache.get(key);
  const fd = fs.openSync(file, 'r');
  try {
    for (let size = 4 << 20; ; size *= 4) {
      const buf = Buffer.alloc(Math.min(size, st.size));
      const n = fs.readSync(fd, buf, 0, buf.length, 0);
      try { const m = parseGguf(buf.subarray(0, n)); ggufCache.set(key, m); return m; }
      catch (e) { if (e !== SHORT || n >= st.size || size > (256 << 20)) throw e === SHORT ? new Error('en-tête GGUF illisible') : e; }
    }
  } finally { fs.closeSync(fd); }
}
const FILE_TYPES = { 0: 'F32', 1: 'F16', 2: 'Q4_0', 3: 'Q4_1', 7: 'Q8_0', 8: 'Q5_0', 9: 'Q5_1', 10: 'Q2_K', 11: 'Q3_K_S', 12: 'Q3_K_M', 13: 'Q3_K_L', 14: 'Q4_K_S', 15: 'Q4_K_M', 16: 'Q5_K_S', 17: 'Q5_K_M', 18: 'Q6_K', 19: 'IQ2_XXS', 20: 'IQ2_XS', 21: 'Q2_K_S', 22: 'IQ3_XS', 23: 'IQ3_XXS', 24: 'IQ1_S', 25: 'IQ4_NL', 26: 'IQ3_S', 27: 'IQ3_M', 28: 'IQ2_S', 29: 'IQ2_M', 30: 'IQ4_XS', 31: 'IQ1_M', 32: 'BF16' };
// version de quantification lue dans un nom de fichier (« …-UD-Q4_K_XL.gguf », « ….Q4_K_M.gguf », « …-IQ4_XS-00001-of-00002.gguf »)
const QUANT_RE = /((?:UD-)?(?:IQ\d[\w]*?|Q\d(?:_[A-Z0-9]+)*|BF16|F16|F32))(?=\.gguf$|[-.])/i;

// Arguments d'un appel d'outil : certains modèles oublient la fin (« } ») alors que toutes les valeurs sont complètes. On ajoute
// alors ce qui manque. Jamais si le texte est coupé au milieu d'une valeur, si la réponse a atteint sa limite de longueur, ou
// s'il manque un argument obligatoire : un fichier ou une commande tronqués ne doivent pas être exécutés ({ brut } → refus).
function parseArgs(args, required = [], cut = false) {
  try { return JSON.parse(args || '{}'); } catch {}
  let inStr = false; const close = [];
  for (let i = 0; i < args.length; i++) {
    const c = args[i];
    if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') close.push('}'); else if (c === '[') close.push(']');
    else if (c === '}' || c === ']') close.pop();
  }
  if (!cut && !inStr && close.length) try {
    const v = JSON.parse(args.replace(/[\s,]+$/, '') + close.reverse().join(''));
    if (required.every(k => k in v)) return v;
  } catch {}
  return { brut: args };
}
// Images : llama.cpp lit PNG, JPEG, GIF, BMP et WebP, et refuse TOUTE la conversation si une seule image ne se décode pas
// (« Failed to load image or audio file ») : page web enregistrée en .jpg, AVIF, téléchargement coupé… Le format est reconnu
// d'après le contenu. Le reste (AVIF…) est converti par o.toPng ; une image impossible à lire devient un texte au lieu de bloquer la conversation.
const NATIVE_IMG = /^(iVBORw0KGgo|\/9j\/|R0lGOD|Qk|UklGR)/;
const pngCache = new Map();
async function fixImages(messages, toPng, all = false) {
  for (const m of messages) {
    if (!m.images || !m.images.length) continue;
    const ok = [];
    for (const im of m.images) {
      const b64 = String(im || '').replace(/^data:[^,]*,/, '');
      if (!all && NATIVE_IMG.test(b64)) { ok.push(b64); continue; }
      const key = require('crypto').createHash('sha1').update(b64).digest('hex');
      if (!pngCache.has(key)) {
        if (pngCache.size >= 20) pngCache.delete(pngCache.keys().next().value);
        pngCache.set(key, b64 && toPng ? await toPng(b64).catch(() => null) : null);
      }
      const png = pngCache.get(key);
      if (png) ok.push(png); else m.content = `${m.content || ''}\n[image illisible : fichier abîmé ou format non pris en charge]`.trim();
    }
    m.images = ok;
  }
  return messages;
}

module.exports = function createEngine(o) {
  // o : { port, innerPort, llamaDir, modelDirs(), downloadDir(), onEngine(evt), margin }
  const EXE = () => path.join(o.llamaDir, 'llama-server.exe');
  const same = (a, b) => { a = String(a || '').toLowerCase(); b = String(b || '').toLowerCase(); return a === b || a === b + ':latest' || a + ':latest' === b; };
  const safeName = (n) => n.replace(/[^\w.-]+/g, '_').slice(0, 120);

  // ---------- Catalogue : GGUF de NyroxDebrid + modèles Ollama déjà téléchargés ----------
  function scanOllama(dir) {
    const out = [];
    const walk = (d, parts) => {
      let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) { walk(p, [...parts, e.name]); continue; }
        if (parts.length !== 3) continue;
        try {
          const j = JSON.parse(fs.readFileSync(p, 'utf8'));
          const layer = (t) => (j.layers || []).find(l => l.mediaType === 'application/vnd.ollama.image.' + t);
          const models = (j.layers || []).filter(l => l.mediaType === 'application/vnd.ollama.image.model');
          const model = models[0]; if (!model) continue;
          const proj = layer('projector'), params = layer('params');
          const blob = (l) => path.join(dir, 'blobs', l.digest.replace(':', '-'));
          const [host, ns, m] = parts;
          const base = host === 'registry.ollama.ai' ? (ns === 'library' ? m : `${ns}/${m}`) : `${host}/${ns}/${m}`;
          // modèle en plusieurs morceaux (un fichier par morceau) : noms attendus par llama.cpp créés au chargement (splitParts)
          out.push({ name: `${base}:${e.name}`, model: blob(model), parts: models.length > 1 ? models.map(blob) : null, mmproj: proj ? blob(proj) : null, params: params ? blob(params) : null,
            size: models.reduce((s, l) => s + l.size, 0) + (proj ? proj.size : 0), digest: model.digest.replace('sha256:', ''), dir, source: 'ollama' });
        } catch {}
      }
    };
    walk(path.join(dir, 'manifests'), []);
    return out;
  }
  function scanGguf(dir) {
    const out = [], root = path.join(dir, 'gguf');
    let ents; try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch { return out; }
    for (const e of ents) {
      if (!e.isDirectory()) continue;
      const folder = path.join(root, e.name);
      try {
        const info = JSON.parse(fs.readFileSync(path.join(folder, 'info.json'), 'utf8'));
        if (!info.name || !info.model || !fs.existsSync(path.join(folder, info.model))) continue; // téléchargement inachevé
        const size = (info.files || [info.model]).reduce((s, f) => { try { return s + fs.statSync(path.join(folder, f)).size; } catch { return s; } }, 0);
        out.push({ name: info.name, model: path.join(folder, info.model), mmproj: info.mmproj ? path.join(folder, info.mmproj) : null, size, digest: info.digest || '', dir, folder, source: info.source || 'gguf' });
      } catch {}
    }
    return out;
  }
  function catalog() {
    const seen = new Set(), out = [];
    for (const dir of o.modelDirs()) for (const m of [...scanGguf(dir), ...scanOllama(dir)]) {
      const k = m.name.toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push(m);
    }
    return out;
  }
  const find = (name) => catalog().find(m => same(m.name, name));
  function details(m) {
    let meta = {}; try { meta = readGguf(m.model) || {}; } catch {}
    const ft = FILE_TYPES[meta['general.file_type']];
    return { meta, parameter_size: meta['general.size_label'] || '', quantization_level: ft || (QUANT_RE.exec(path.basename(m.model)) || [])[1] || '' };
  }

  // Morceaux d'un modèle Ollama découpé : llama.cpp retrouve le morceau suivant par son nom (…-00002-of-00002.gguf).
  // Des liens durs (même disque : aucune place en plus, pas de droits administrateur) portent ces noms, à côté des blobs.
  function splitParts(entry) {
    const n = entry.parts.length, pad = (i) => String(i).padStart(5, '0');
    const folder = path.join(entry.dir, 'gguf-morceaux', safeName(entry.name));
    fs.mkdirSync(folder, { recursive: true });
    const names = entry.parts.map((src, i) => {
      const dst = path.join(folder, `${safeName(entry.name)}-${pad(i + 1)}-of-${pad(n)}.gguf`);
      if (!fs.existsSync(dst)) fs.linkSync(src, dst);
      return dst;
    });
    return names[0];
  }

  // Marge de mémoire vidéo par carte, dans l'ordre de llama.cpp (CUDA0, CUDA1…) : plus grande sur la carte qui affiche
  // l'écran (bureau, navigateur, vidéos), minimale sur les autres, qui peuvent être remplies au maximum.
  // limites propres à un modèle (o.limits(nom) → { ramReserveGB, marginDisplay, marginOther }) : sinon celles de l'application
  const limitsOf = (entry) => ({ ramReserveGB: o.ramReserveGB, marginDisplay: o.marginDisplay, marginOther: o.marginOther, ...((o.limits && entry && o.limits(entry.name)) || {}) });
  const marginsCache = new Map();
  async function margins(entry) {
    const L = limitsOf(entry), ck = `${L.marginDisplay}|${L.marginOther}`;
    if (marginsCache.has(ck)) return marginsCache.get(ck);
    const single = String(o.margin || 512);
    if (!L.marginDisplay) { marginsCache.set(ck, single); return single; }
    const list = await new Promise((res) => execFile(EXE(), ['--list-devices'], { windowsHide: true, timeout: 20000 }, (e, so, se) => res(`${so || ''}${se || ''}`)));
    const devs = [...list.matchAll(/^\s*CUDA\d+:\s*(.+?)\s*\(/gm)].map(m => m[1]);
    const smi = await new Promise((res) => execFile('nvidia-smi', ['--query-gpu=name,display_active', '--format=csv,noheader'], { windowsHide: true, timeout: 4000 }, (e, so) => res(e ? '' : String(so))));
    const rows = smi.trim().split(/\r?\n/).map(l => l.split(',').map(s => s.trim()));
    // une seule carte : si elle affiche l'écran (cas courant), même marge que la carte d'écran d'un PC à plusieurs cartes
    if (devs.length < 2) { const one = rows.length === 1 && rows[0][1] === 'Enabled' ? String(L.marginDisplay) : single; marginsCache.set(ck, one); return one; }
    const used = new Set();
    const m = devs.map((name) => {
      const i = rows.findIndex((r, k) => !used.has(k) && r[0] === name); if (i >= 0) used.add(i);
      return i >= 0 && rows[i][1] === 'Enabled' ? L.marginDisplay : (L.marginOther ?? 64);
    }).join(',');
    marginsCache.set(ck, m);
    return m;
  }
  // port libre choisi par Windows (certains ports peuvent être réservés par Hyper-V / WinNAT après un redémarrage)
  const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.once('error', rej); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
  let inner = 0; // port du llama-server en cours
  // Limite de mémoire vive : la mémoire de travail de llama-server est plafonnée (limite « dure » de Windows, sans droits
  // administrateur) pour que les autres logiciels gardent toujours o.ramReserveGB de RAM disponible. Le plafond est
  // recalculé toutes les 10 s (mémoire de travail du moteur + RAM disponible − marge) : il monte quand de la RAM se libère
  // et descend quand un autre logiciel en a besoin. Le modèle étant lu depuis son fichier (mmap), ce qui dépasse retourne
  // au cache de Windows ou est relu depuis le SSD. Un seul PowerShell par chargement, qui s'arrête avec le moteur.
  // (Avant : plafond figé au chargement → un modèle chargé pendant que le PC était occupé restait bridé et relisait le SSD.)
  function capRam(pid, entry, onCap) {
    const reserve = limitsOf(entry).ramReserveGB;
    if (!reserve) return Promise.resolve(null);
    // marge de sécurité : pilote CUDA et cache de fichiers de Windows prennent aussi un peu de mémoire hors de ce plafond
    const margin = Math.round((reserve + 1.5) * 1073741824); // +1,5 Go : mesuré 3,3 Go au lieu de 4 avec +1
    const ps = `$s=@'
using System; using System.Runtime.InteropServices;
public static class Ws { [DllImport("kernel32.dll", SetLastError=true)] public static extern IntPtr OpenProcess(int a, bool i, int p);
[DllImport("kernel32.dll", SetLastError=true)] public static extern bool SetProcessWorkingSetSizeEx(IntPtr h, UIntPtr mn, UIntPtr mx, int f);
[StructLayout(LayoutKind.Sequential)] public class Mem { public uint len = 64; public uint load; public ulong total, avail, tpf, apf, tv, av, aev; }
[DllImport("kernel32.dll")] public static extern bool GlobalMemoryStatusEx([In, Out] Mem m); }
'@; Add-Type -TypeDefinition $s; $h=[Ws]::OpenProcess(0x0500, $false, ${pid}); $p=Get-Process -Id ${pid}; $last=0
while (-not $p.HasExited) { $m=New-Object Ws+Mem; [void][Ws]::GlobalMemoryStatusEx($m); $p.Refresh()
$cap=[uint64][Math]::Max(2GB, [double]$p.WorkingSet64 + $m.avail - ${margin})
if ([Math]::Abs([double]$cap - $last) -gt 256MB) { if ([Ws]::SetProcessWorkingSetSizeEx($h, [UIntPtr]::new(16777216), [UIntPtr]::new($cap), 0x6)) { $last=$cap; 'cap ' + $cap } else { 'erreur ' + [Runtime.InteropServices.Marshal]::GetLastWin32Error() } }
Start-Sleep -Seconds 10 }`;
    return new Promise((res) => {
      let first = true;
      const done = (v) => { if (first) { first = false; res(v); } };
      const c = spawn('powershell.exe', ['-NoProfile', '-Command', ps], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
      c.stdout.on('data', (d) => {
        for (const m of String(d).matchAll(/cap (\d+)|erreur/g)) { const v = m[1] ? +m[1] : null; if (v && onCap) onCap(v); done(v); }
      });
      c.on('exit', () => done(null));
      c.on('error', () => done(null));
    });
  }

  // Plusieurs cartes : un modèle qui tient entièrement sur la carte principale (CUDA0, la plus rapide) n'utilise qu'elle.
  // Répartir un petit modèle sur deux cartes fait passer chaque mot par le lien PCIe entre elles : mesuré sur ce PC
  // (3060 Ti en PCIe x1), 2B = 304 tokens/s sur la 5070 seule contre 20 sur les deux. Vérifié avec llama-fit-params (~3 s).
  const singleCache = new Map();
  async function singleGpu(entry, modelFile, ctx) {
    const m = await margins(entry);
    if (!m.includes(',')) return false; // une seule carte : rien à choisir
    const key = `${entry.model}|${entry.size}|${ctx}|${m}`;
    if (singleCache.has(key)) return singleCache.get(key);
    let ok = false;
    try {
      const out = await new Promise((res) => execFile(path.join(o.llamaDir, 'llama-fit-params.exe'), ['-m', modelFile, '-c', String(ctx), '-fa', 'on', '-ctk', 'q8_0', '-ctv', 'q8_0', '-dev', 'CUDA0', '-fitt', m.split(',')[0]],
        { windowsHide: true, timeout: 120000 }, (e, so) => res(String(so || ''))));
      const last = out.trim().split(/\r?\n/).pop() || '';
      const layers = +((readGguf(entry.model) || {})[`${(readGguf(entry.model) || {})['general.architecture']}.block_count`]) || 0;
      const ngl = +((/-ngl\s+(\d+)/.exec(last) || [])[1] || -1);
      ok = /-c\s+\d+/.test(last) && !/=CPU/.test(last) && (ngl < 0 || ngl >= layers);
    } catch {}
    singleCache.set(key, ok);
    return ok;
  }

  // Tensor Split (-sm tensor : chaque matrice répartie entre les cartes) : expérimental dans llama.cpp. Compatibilité vérifiée
  // une fois par modèle avec llama-fit-params (~3 s) et gardée dans o.splitFile ; un échec réel au chargement la corrige.
  const readSplit = () => { try { return JSON.parse(fs.readFileSync(o.splitFile, 'utf8')); } catch { return {}; } };
  const writeSplit = (k, v) => { if (!o.splitFile) return; const all = readSplit(); all[k] = v; try { fs.writeFileSync(o.splitFile, JSON.stringify(all, null, 2)); } catch {} };
  async function tensorOk(entry, modelFile, ctx) {
    const k = `${entry.name}|${entry.size}`, all = readSplit();
    if (k in all) return all[k];
    const m = await margins(entry);
    if (!m.includes(',')) return false;
    const out = await new Promise((res) => execFile(path.join(o.llamaDir, 'llama-fit-params.exe'), ['-m', modelFile || (entry.parts ? splitParts(entry) : entry.model), '-c', String(ctx || 32768), '-fa', 'on', '-ctk', 'q8_0', '-ctv', 'q8_0', '-fitt', m, '-sm', 'tensor'],
      { windowsHide: true, timeout: 120000 }, (e, so, se) => res(`${so || ''}${se || ''}`)));
    const ok = /-c\s+\d+/.test(out.trim().split(/\r?\n/).pop() || '') && !/failed to fit/i.test(out);
    writeSplit(k, ok);
    return ok;
  }

  // ---------- Auto-benchmark ----------
  // --fit remplit déjà la mémoire vidéo au maximum (le reste en RAM). Ce qu'il ne devine pas, et qui compte beaucoup dès
  // qu'une partie du modèle tourne sur le processeur : la taille des lots (-ub) et le nombre de threads. llama-bench mesure
  // dispositions × threads (un chargement par disposition) ; la plus rapide en écriture gagne (à 8 % près, la plus rapide en lecture).
  // Résultat gardé par modèle et par matériel (cartes, mémoire) dans o.benchFile ; mesuré une seule fois.
  const nvsmi = (q) => new Promise((res) => execFile('nvidia-smi', [`--query-gpu=${q}`, '--format=csv,noheader,nounits'], { windowsHide: true, timeout: 4000 },
    (e, so) => res(e ? [] : String(so).trim().split(/\r?\n/).map(s => +s.trim() || 0))));
  const readBench = () => { try { return JSON.parse(fs.readFileSync(o.benchFile, 'utf8')); } catch { return {}; } };
  async function tuning(entry, modelFile, ctx) {
    if (!o.benchFile) return null;
    const key = `${entry.name}|${entry.size}|vram-${(await nvsmi('memory.total')).join('+') || 'aucune'}|ram-${Math.round(os.totalmem() / 1073741824)}|marges-${await margins(entry)}`;
    const saved = readBench()[key];
    // un débordement sur le SSD dépend de la RAM libre au chargement : jamais gardé, réévalué à chaque chargement
    if (saved && !saved.spill) return saved.failed ? null : saved;
    const freeMB = (await nvsmi('memory.free')).reduce((s, v) => s + v, 0);
    if (entry.size < freeMB * 1048576 * 0.9) return null; // tient dans les cartes : réglages par défaut, rien à gagner
    const exe = path.join(o.llamaDir, 'llama-bench.exe');
    if (!fs.existsSync(exe)) return null;
    const note = (text) => { try { o.onEngine && o.onEngine({ kind: 'bench', text }); } catch {} };
    note(`Premier chargement de « ${entry.name} » : NyroxDebrid mesure les réglages les plus rapides pour cet ordinateur (quelques minutes, jusqu’à 5 pour un très gros modèle ; une seule fois).`);
    const phys = (typeof o.physicalCores === 'function' ? o.physicalCores() : o.physicalCores) || Math.max(1, Math.round(os.cpus().length / 2));
    const threads = [...new Set([phys, os.cpus().length])];
    const all = readBench();
    // la mesure elle aussi respecte la marge de RAM (même plafond que llama-server)
    const run = (file, args, timeout) => new Promise((res, rej) => { const c = execFile(file, args, { windowsHide: true, timeout, maxBuffer: 64 << 20 }, (e, so) => e && !so ? rej(e) : res(String(so))); capRam(c.pid, entry); });
    try {
      // répartition calculée une fois par taille de lot avec llama-fit-params (quelques secondes), puis mesurée telle quelle :
      // laisser llama-bench la recalculer pour chaque essai prend des dizaines de minutes avec plusieurs cartes
      // modèle plus gros que cartes + RAM (une partie relue depuis le SSD à chaque passe) : la lecture du prompt dépend surtout
      // du nombre de passes, donc des grands lots (2048 tokens par passe = 4 fois moins de relectures qu'avec 512, mesuré sur
      // Nemotron 120B). Mesurer y prendrait plus de 10 minutes : réglage fixe, tous les threads.
      const totalMB = (await nvsmi('memory.total')).reduce((s, v) => s + v, 0);
      const spills = entry.size - (totalMB * 1048576) - Math.max(0, os.freemem() - (limitsOf(entry).ramReserveGB || 0) * 1073741824) > 16 * 1073741824; // gros débordement
      if (spills) {
        // pas enregistré : au prochain chargement, avec plus de RAM libre, le modèle sera mesuré normalement
        const res = { ub: 2048, t: os.cpus().length, spill: true, at: new Date().toISOString() };
        note(`« ${entry.name} » dépasse la mémoire des cartes et la RAM : une partie sera lue depuis le SSD (lent). Réglages adaptés : grands lots de 2048, ${res.t} threads.`);
        return res;
      }
      // dispositions essayées : toutes les cartes, et la carte principale seule (avec plusieurs cartes, la 2ᵉ peut ralentir :
      // mesuré ici avec une 3060 Ti en PCIe x1, Qwen3-Next lit le prompt à 255 t/s sur la 5070 seule contre 187 sur les deux)
      const m0 = await margins(entry), layouts = m0.includes(',') ? [['all', [], m0], ['main', ['-dev', 'CUDA0'], m0.split(',')[0]]] : [['all', [], m0]];
      const byLayout = {};
      for (const [lay, dev, fitt] of layouts) {
        const common = ['-m', modelFile, '-fa', 'on', '-ctk', 'q8_0', '-ctv', 'q8_0', '-ub', '2048', '-b', '2048', ...dev];
        const fitted = (await run(path.join(o.llamaDir, 'llama-fit-params.exe'), [...common, '-c', String(ctx), '-fitt', fitt], 120000)).trim().split(/\r?\n/).pop();
        if (!/-c\s+\d+/.test(fitted)) continue; // ne tient pas dans cette disposition
        const ngl = (/-ngl\s+(-?\d+)/.exec(fitted) || [])[1], ts = (/-ts\s+([\d.,]+)/.exec(fitted) || [])[1], ot = (/-ot\s+"([^"]+)"/.exec(fitted) || [])[1];
        const args = [...common, '-ngl', ngl && ngl !== '-1' ? ngl : '999', ...(ts ? ['-ts', ts.replace(/,/g, '/')] : []), ...(ot ? ['-ot', ot.replace(/,/g, ';')] : []),
          '-nopo', '1', '-t', threads.join(','), '-p', '1024', '-n', '32', '-r', '1', '-o', 'json'];
        try {
          const so = await run(exe, args, 10 * 60000);
          byLayout[lay] = JSON.parse(so.slice(so.indexOf('['), so.lastIndexOf(']') + 1));
        } catch {}
      }
      let out = '[' + Object.entries(byLayout).flatMap(([lay, rows]) => rows.map(r => JSON.stringify({ ...r, layout: lay }))).join(',') + ']';
      const rows = JSON.parse(out);
      const combos = new Map();
      for (const r of rows) {
        const k = `${r.layout}|${r.n_threads}`, c = combos.get(k) || { ub: r.n_ubatch, t: r.n_threads, layout: r.layout, pp: 0, tg: 0 };
        if (r.n_gen > 0) c.tg = r.avg_ts; else if (r.n_prompt > 0) c.pp = r.avg_ts;
        combos.set(k, c);
      }
      const list = [...combos.values()].filter(c => c.tg > 0);
      if (!list.length) throw new Error('aucune mesure');
      const bestTg = Math.max(...list.map(c => c.tg));
      // écritures à 8 % près = égales (bruit de mesure entre deux chargements) : la lecture du prompt départage
      const best = list.filter(c => c.tg >= bestTg * 0.92).sort((a, b) => b.pp - a.pp)[0];
      const res = { ub: best.ub, t: best.t, layout: best.layout, pp: Math.round(best.pp), tg: Math.round(best.tg * 10) / 10, tests: list.length, essais: list.map(c => `${c.layout}/${c.t}t : écriture ${c.tg.toFixed(1)}, lecture ${Math.round(c.pp)}`), at: new Date().toISOString() };
      all[key] = res; fs.writeFileSync(o.benchFile, JSON.stringify(all, null, 2));
      note(`Réglages retenus pour « ${entry.name} » : écriture ${res.tg} tokens/s, lecture ${res.pp} tokens/s (${res.layout === 'main' ? 'carte principale seule' : 'toutes les cartes'}, ${res.t} threads).`);
      return res;
    } catch (e) {
      all[key] = { failed: true, error: String(e.message || e).slice(0, 300), at: new Date().toISOString() };
      try { fs.writeFileSync(o.benchFile, JSON.stringify(all, null, 2)); } catch {}
      return null; // réglages par défaut (le modèle se charge quand même)
    }
  }

  // ---------- llama-server : un modèle à la fois ----------
  let cur = null; // { name, ctx, proc, entry, sizeVram, expires, timer, ready }
  const vramUsedMB = () => new Promise((res) => execFile('nvidia-smi', ['--query-gpu=memory.used', '--format=csv,noheader,nounits'], { windowsHide: true, timeout: 4000 },
    (e, so) => res(e ? 0 : String(so).split(/\r?\n/).reduce((s, l) => s + (+l.trim() || 0), 0))));
  const innerUp = async () => { try { const r = await fetch(`http://127.0.0.1:${inner}/health`, { signal: AbortSignal.timeout(1500) }); return r.ok; } catch { return false; } };
  function stopProc() {
    if (!cur) return;
    const c = cur; cur = null; clearTimeout(c.timer);
    try { c.proc.kill(); } catch {} // par son propre accès : taskkill est refusé par le bouclier
  }
  function keepAlive(ka) {
    if (!cur) return;
    const ms = ka === 0 || ka === '0' ? 0 : typeof ka === 'number' ? ka * 1000 : (/^(\d+)([smh])$/.exec(String(ka || '30m')) || []).slice(1).reduce((n, u) => +n * ({ s: 1e3, m: 6e4, h: 36e5 }[u]), 0) || 30 * 6e4;
    clearTimeout(cur.timer);
    if (!ms) { stopProc(); return; }
    cur.expires = new Date(Date.now() + ms).toISOString();
    cur.timer = setTimeout(stopProc, ms);
  }
  let loading = Promise.resolve();
  const noFlash = new Set(); // modèles qui ont refusé la flash attention (chargés ensuite sans elle)
  // exact : contexte demandé exactement (préchargement) ; sinon le modèle chargé suffit s'il a au moins ce contexte
  function load(name, ctx, { exact = false } = {}) {
    const run = async () => {
      if (cur && same(cur.name, name) && (!ctx || (exact ? cur.ctx === ctx : cur.ctx >= ctx))) return cur;
      const entry = find(name);
      if (!entry) throw Object.assign(new Error(`model '${name}' not found`), { status: 404 });
      if (!fs.existsSync(EXE())) throw new Error("le moteur llama.cpp n'est pas installé");
      stopProc();
      await new Promise(r => setTimeout(r, 400)); // libère la mémoire vidéo de l'ancien modèle
      const before = await vramUsedMB();
      ctx = ctx || (typeof o.defaultCtx === 'function' ? o.defaultCtx() : o.defaultCtx) || 32768;
      const modelFile = entry.parts ? splitParts(entry) : entry.model;
      const tensor = o.splitMode && o.splitMode() === 'tensor' && await tensorOk(entry, modelFile, ctx).catch(() => false);
      const single = !tensor && await singleGpu(entry, modelFile, ctx).catch(() => false);
      const tune = single || tensor ? null : await tuning(entry, modelFile, ctx || (typeof o.defaultCtx === 'function' ? o.defaultCtx() : o.defaultCtx) || 32768).catch(() => null);
      // Modèle réparti entre les cartes et la RAM (mesuré le 2026-12-17 sur Qwen3-Next-80B, Qwen4-35B, Nemotron-120B) :
      // - spéculatif n-grammes : écriture de code ×1,9 (le modèle recopie souvent ce qu'il vient de lire), texte libre inchangé ;
      // - --no-op-offload : le processeur calcule lui-même les experts en RAM au lieu de les envoyer à la carte : lecture du
      //   prompt ×2,1 sur Qwen3-Next. Pas pour un modèle qui déborde sur le SSD (Nemotron) : la RAM descend sous la marge.
      // carte principale seule : le modèle y tient entièrement (single), ou l'auto-benchmark l'a mesurée plus rapide (tune.layout)
      const mainOnly = single || !!(tune && tune.layout === 'main');
      const partial = !single && !tensor;
      // débordement sur le SSD = ce qui ne tient ni dans les cartes utilisées ni dans la RAM autorisée (Qwen3-Next ~6 à 15 Go :
      // lecture ×2 ; Nemotron ~24 Go : RAM sous la marge) → calcul par le processeur seulement si le débordement reste sous 16 Go
      let overflow = 0;
      if (partial) { const totals = await nvsmi('memory.total'); const vram = (mainOnly ? totals.slice(0, 1) : totals).reduce((s, v) => s + v, 0) * 1048576; overflow = entry.size - vram - Math.max(0, os.freemem() - (limitsOf(entry).ramReserveGB || 0) * 1073741824); }
      // shortcut: spéculatif n-grammes (--spec-type ngram-mod) retiré le 2026-12-19 : soupçonné de nuire à la fiabilité (récent dans
      // llama.cpp) ; à réactiver seulement après une comparaison des réponses avec et sans
      const speedArgs = partial ? (overflow < 16 * 1073741824 ? ['--no-op-offload'] : []) : [];
      inner = await freePort();
      const args = ['-m', modelFile, '--host', '127.0.0.1', '--port', String(inner), '-c', String(ctx), '-np', '1',
        '-fa', noFlash.has(entry.name) ? 'off' : 'on', '--cache-type-k', 'q8_0', '--cache-type-v', noFlash.has(entry.name) ? 'f16' : 'q8_0', '--jinja', '--reasoning-format', 'deepseek',
        '-fitt', mainOnly ? (await margins(entry)).split(',')[0] : await margins(entry), '--no-webui', ...(mainOnly ? ['-dev', 'CUDA0'] : []), ...(tensor ? ['-sm', 'tensor'] : []), ...speedArgs, ...(limitsOf(entry).args || [])];
      if (tune) args.push('-ub', String(tune.ub), '-b', String(Math.max(2048, tune.ub)), '-t', String(tune.t), '-tb', String(tune.t));
      if (entry.mmproj) args.push('--mmproj', entry.mmproj, '--no-mmproj-offload'); // vision sur le processeur : plus de place pour le modèle
      const proc = spawn(EXE(), args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      let tail = '';
      const keep = (d) => { tail = (tail + d).slice(-6000); };
      proc.stdout.on('data', keep); proc.stderr.on('data', keep);
      const me = { name: entry.name, ctx, proc, entry, sizeVram: 0, expires: null, timer: null, ramCap: null };
      if (o.protect) o.protect(proc.pid);
      capRam(proc.pid, entry, (c) => { me.ramCap = c; }); // plafond ajusté en continu
      cur = me;
      proc.on('exit', () => { if (cur === me) { clearTimeout(me.timer); cur = null; } });
      for (let i = 0; i < 1200; i++) { // jusqu'à 10 min (gros modèle lu depuis le disque)
        await new Promise(r => setTimeout(r, 500));
        if (proc.exitCode !== null) break;
        if (await innerUp()) {
          me.sizeVram = Math.max(0, (await vramUsedMB()) - before) * 1048576;
          return me;
        }
      }
      if (cur === me) stopProc();
      // Tensor Split refusé au vrai chargement : noté incompatible, nouvel essai aussitôt en Layer Split
      if (tensor) { writeSplit(`${entry.name}|${entry.size}`, false); return run(); }
      // flash attention non prise en charge par ce modèle : nouvel essai sans elle (cache V non quantifié, exigé sans flash attention)
      if (!noFlash.has(entry.name) && /flash.?att/i.test(tail)) { noFlash.add(entry.name); return run(); }
      const why = (/error loading model[^:]*:\s*([^\n]+)/i.exec(tail) || /\bE\s+[^\n]*?(failed[^\n]+|error[^\n]+)/i.exec(tail) || [])[1] || 'le moteur ne répond pas';
      if (entry.source === 'ollama' && /hyperparameters|unknown model architecture|wrong array length/i.test(tail))
        throw new Error(`« ${entry.name} » a été téléchargé au format propre à Ollama, que llama.cpp ne sait pas lire. Installe sa version GGUF depuis la bibliothèque (Abliterated ou Hugging Face). Détail : ${why.trim()}`);
      throw new Error(`Chargement de « ${entry.name} » impossible : ${why.trim()}`);
    };
    const p = loading.catch(() => {}).then(run);
    loading = p;
    return p;
  }

  // ---------- Conversion des messages (format Ollama → OpenAI) ----------
  function toOpenAI(messages) {
    const out = []; let n = 0; const pending = [];
    // réflexion renvoyée au modèle pour la tâche en cours (après le dernier message de l'utilisateur) : entre deux appels
    // d'outils, un modèle qui réfléchit (Qwen…) doit retrouver son raisonnement, sinon il perd le fil et croit avoir fini
    let lastUser = -1; messages.forEach((m, i) => { if (m.role === 'user') lastUser = i; });
    for (const [i, m] of messages.entries()) {
      const imgs = (m.images || []).map(b => ({ type: 'image_url', image_url: { url: /^data:/.test(b) ? b : `data:image/png;base64,${b}` } }));
      if (m.role === 'assistant') {
        const a = { role: 'assistant', content: m.content || '' };
        if (m.thinking && i > lastUser) a.reasoning_content = m.thinking;
        if (m.tool_calls && m.tool_calls.length) {
          a.tool_calls = m.tool_calls.map(tc => { const id = 'call_' + (++n); pending.push({ id, name: tc.function.name }); return { id, type: 'function', function: { name: tc.function.name, arguments: typeof tc.function.arguments === 'string' ? tc.function.arguments : JSON.stringify(tc.function.arguments || {}) } }; });
        }
        out.push(a);
      } else if (m.role === 'tool') {
        const i = pending.findIndex(p => !m.tool_name || p.name === m.tool_name);
        const id = i >= 0 ? pending.splice(i, 1)[0].id : 'call_' + (++n);
        out.push({ role: 'tool', tool_call_id: id, content: m.content || '' });
        if (imgs.length) out.push({ role: 'user', content: [{ type: 'text', text: 'Image renvoyée par l’outil :' }, ...imgs] });
      } else {
        out.push({ role: m.role, content: imgs.length ? [{ type: 'text', text: m.content || '' }, ...imgs] : (m.content || '') });
      }
    }
    return out;
  }
  // Réglages de génération recommandés par le modèle lui-même (clés general.sampling.* du GGUF, comme le faisait Ollama
  // avec ses paramètres) : sans eux, llama-server prend ses valeurs génériques (température 0.8, top_p 0.95…), trop
  // libres pour certains modèles abliterated, qui se mettent alors à divaguer. Une valeur demandée par l'appel reste prioritaire.
  // Réglages de génération adaptés à CHAQUE modèle, pris à la source (rien d'écrit à la main pour un modèle) :
  // 1. le fichier GGUF (clés general.sampling.*) ; 2. les paramètres d'un modèle au format Ollama ;
  // 3. le generation_config.json officiel du modèle d'origine sur Hugging Face (lu une fois, gardé en cache) ;
  // 4. sinon une valeur sage pour les modèles qui réfléchissent, au lieu des valeurs génériques de llama-server (0,8).
  const SAMPLING_DEFAULT = { temperature: 0.6, top_p: 0.95, top_k: 20, min_p: 0 };
  const SAMPLING_DEFAULT_SRC = 'réglage par défaut de NyroxDebrid';
  const samplingFile = path.join(path.dirname(o.llamaDir), 'reglages-modeles.json');
  let samplingDisk = null; const samplingMem = new Map();
  const r2 = (v, d = 100) => Math.round(v * d) / d;
  const pick = (t, p, k, m) => { const s = {}; if (+t >= 0 && t !== null && t !== undefined && t !== '') s.temperature = r2(+t); if (p != null && +p > 0) s.top_p = r2(+p); if (k != null && +k > 0) s.top_k = Math.round(+k); if (m != null && +m >= 0) s.min_p = r2(+m, 1000); return s.temperature !== undefined ? s : null; };
  async function hfJson(url) {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'NyroxDebrid' }, redirect: 'follow', signal: AbortSignal.timeout(6000) }); return r.ok ? await r.json() : null; } catch { return null; }
  }
  // dépôts Hugging Face à essayer : modèle d'origine noté dans le GGUF, puis le dépôt GGUF lui-même ; chaque dépôt sans
  // generation_config renvoie vers son propre modèle de base (fiche du dépôt), sur deux niveaux au plus
  async function fromHf(entry, meta) {
    const repos = [];
    for (let i = 0; i < (+meta['general.base_model.count'] || 0); i++) {
      const u = String(meta[`general.base_model.${i}.repo_url`] || ''), m = /huggingface\.co\/([\w.-]+\/[\w.-]+)/.exec(u);
      if (m) repos.push(m[1]);
    }
    const hf = /^hf\.co\/([\w.-]+\/[\w.-]+)/i.exec(entry.name || ''); if (hf) repos.push(hf[1]);
    const seen = new Set();
    for (let depth = 0; depth < 3 && repos.length; depth++) {
      const next = [];
      for (const repo of repos.splice(0)) {
        if (seen.has(repo)) continue; seen.add(repo);
        const g = await hfJson(`https://huggingface.co/${repo}/resolve/main/generation_config.json`);
        const s = g && pick(g.temperature, g.top_p, g.top_k, g.min_p);
        if (s) return { ...s, source: `generation_config.json de ${repo}` };
        const info = await hfJson(`https://huggingface.co/api/models/${repo}`);
        const base = info && info.cardData && info.cardData.base_model;
        for (const b of [].concat(base || [])) if (/^[\w.-]+\/[\w.-]+$/.test(b)) next.push(b);
      }
      repos.push(...next);
    }
    return null;
  }
  async function samplingOf(entry) {
    if (!entry) return {};
    const key = `${entry.name}|${entry.digest || entry.size || ''}`;
    if (samplingMem.has(key)) return samplingMem.get(key);
    if (!samplingDisk) { try { samplingDisk = JSON.parse(await fs.promises.readFile(samplingFile, 'utf8')); } catch { samplingDisk = {}; } }
    let s = samplingDisk[key] || null;
    if (!s) {
      let meta = {}; try { meta = readGguf(entry.model) || {}; } catch {}
      s = pick(meta['general.sampling.temp'], meta['general.sampling.top_p'], meta['general.sampling.top_k'], meta['general.sampling.min_p']);
      if (s) s.source = 'fichier du modèle';
      if (!s && entry.params) { try { const pj = JSON.parse(await fs.promises.readFile(entry.params, 'utf8')); s = pick(pj.temperature, pj.top_p, pj.top_k, pj.min_p); if (s) s.source = 'paramètres Ollama'; } catch {} }
      if (!s) s = await fromHf(entry, meta);
      if (s) { samplingDisk[key] = s; fs.promises.writeFile(samplingFile, JSON.stringify(samplingDisk, null, 1)).catch(() => {}); }
      else s = { ...SAMPLING_DEFAULT, source: SAMPLING_DEFAULT_SRC }; // pas gardé : nouvel essai au prochain lancement
    }
    samplingMem.set(key, s);
    return s;
  }
  function chatBody(j, entry, own = {}) {
    const op = j.options || {};
    // return_progress : avancement de la lecture du prompt envoyé pendant le flux (moniteur de performances en direct)
    const b = { messages: toOpenAI(j.messages || []), stream: true, stream_options: { include_usage: true }, timings_per_token: false, return_progress: true };
    if (j.tools && j.tools.length) b.tools = j.tools;
    const { source, ...vals } = own; Object.assign(b, vals);
    // sampling_fallback : réglages proposés par NyroxDebrid (réflexion approfondie), appliqués seulement si le modèle n'a pas
    // les siens ; forcer une température basse à un modèle réglé autrement (Qwen : 1,0) dégrade son raisonnement
    const soft = op.sampling_fallback && own.temperature !== undefined && own.source !== SAMPLING_DEFAULT_SRC;
    if (op.temperature !== undefined && !soft) b.temperature = op.temperature;
    if (op.top_p !== undefined && !soft) b.top_p = op.top_p;
    if (op.num_predict) b.max_tokens = op.num_predict;
    if (j.think === false) b.chat_template_kwargs = { enable_thinking: false };
    return b;
  }

  // ---------- Serveur HTTP (interface Ollama) ----------
  const send = (res, code, obj) => { if (!res.headersSent) res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  // Chargement long (gros modèle lu depuis le SSD, premier auto-benchmark) : réponse commencée tout de suite, puis un
  // caractère neutre toutes les 20 s (espace en JSON, ligne vide en NDJSON). Sans ça, fetch abandonne au bout de 5 min.
  function hold(res, type) {
    if (!res.headersSent) res.writeHead(200, { 'Content-Type': type });
    const pad = type === 'application/json' ? ' ' : '\n';
    const timer = setInterval(() => { if (!res.writableEnded) res.write(pad); }, 20000);
    const stop = () => clearInterval(timer);
    res.on('finish', stop); res.on('close', stop);
  }
  const readBody = (req) => new Promise((res, rej) => { let s = ''; req.on('data', d => { s += d; if (s.length > 64 << 20) req.destroy(); }); req.on('end', () => { try { res(s ? JSON.parse(s) : {}); } catch (e) { rej(e); } }); req.on('error', rej); });
  let task = 0;
  async function chat(j, req, res) {
    const ctrl = new AbortController();
    res.on('close', () => { if (!res.writableFinished) ctrl.abort(); });
    const ctx = j.options && +j.options.num_ctx || 0;
    hold(res, j.stream !== false ? 'application/x-ndjson' : 'application/json');
    await load(j.model, ctx);
    keepAlive(j.keep_alive);
    const id = String(++task), t0 = Date.now();
    const stream = j.stream !== false;
    let content = '', thinking = '', usage = null, timings = null, calls = [], cut = false;
    const line = (obj) => res.write(JSON.stringify({ model: cur ? cur.name : j.model, created_at: new Date().toISOString(), ...obj }) + '\n');
    // une passe vers llama-server (flux SSE OpenAI → morceaux au format Ollama)
    // mesures en direct pour le moniteur : lecture du prompt (prompt_progress) puis vitesse d'écriture (morceaux reçus)
    let genN = 0, genT0 = 0, lastLive = 0;
    const live = (e) => { if (o.onEngine && Date.now() - lastLive > 400) { lastLive = Date.now(); try { o.onEngine({ id, ...e }); } catch {} } };
    const pass = async (body) => {
      const r = await fetch(`http://127.0.0.1:${inner}/v1/chat/completions`, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) { let why = ''; try { const e = await r.json(); why = (e.error && (e.error.message || e.error)) || ''; } catch {} return { status: r.status, error: why || `llama.cpp a répondu ${r.status}` }; }
      let buf = ''; const dec = new TextDecoder(); // stream: true : un caractère accentué coupé entre deux morceaux reste entier
      for await (const chunk of r.body) {
        buf += dec.decode(chunk, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!l.startsWith('data:')) continue;
          const data = l.slice(5).trim(); if (data === '[DONE]') continue;
          let x; try { x = JSON.parse(data); } catch { continue; }
          if (x.usage) usage = x.usage;
          if (x.timings) timings = x.timings;
          const pp = x.prompt_progress;
          if (pp && pp.total) live({ kind: 'progress', n: pp.processed, progress: pp.processed / pp.total, tps: pp.time_ms ? (pp.processed - (pp.cache || 0)) / (pp.time_ms / 1000) : 0, cached: pp.cache || 0 });
          if (x.choices && x.choices[0] && x.choices[0].finish_reason === 'length') cut = true;
          const d = (x.choices && x.choices[0] && x.choices[0].delta) || {};
          if (d.content || d.reasoning_content) { if (!genT0) genT0 = Date.now(); genN++; if (genN > 3) live({ kind: 'gen', n: genN, tps: (genN - 1) / ((Date.now() - genT0) / 1000) }); }
          if (d.reasoning_content) { thinking += d.reasoning_content; if (stream) line({ message: { role: 'assistant', content: '', thinking: d.reasoning_content }, done: false }); }
          if (d.content) { content += d.content; if (stream) line({ message: { role: 'assistant', content: d.content }, done: false }); }
          for (const tc of d.tool_calls || []) {
            const k = tc.index || 0; const c = calls[k] = calls[k] || { name: '', args: '' };
            if (tc.function && tc.function.name) c.name += tc.function.name;
            if (tc.function && tc.function.arguments) c.args += tc.function.arguments;
          }
        }
      }
      return null;
    };
    const own = cur ? await samplingOf(cur.entry) : {};
    await fixImages(j.messages || [], o.toPng);
    let body = chatBody(j, cur && cur.entry, own), err = await pass(body);
    // image acceptée d'après son en-tête mais abîmée : toutes sont revérifiées et réencodées, puis un seul nouvel essai
    if (err && /failed to (load|decode).*(image|audio)/i.test(err.error)) { await fixImages(j.messages, o.toPng, true); body = chatBody(j, cur && cur.entry, own); err = await pass(body); }
    if (err) return send(res, err.status, { error: err.error });
    // réflexion sans réponse (fréquent chez les petits modèles après le résultat d'un outil) :
    // la réponse est demandée aussitôt sans réflexion et ajoutée au même message
    // la réflexion déjà faite est redonnée au modèle : sans elle, il répondait à l'aveugle
    if (!content.trim() && !calls.length && thinking.trim() && !ctrl.signal.aborted) {
      const note = { role: 'user', content: `[NyroxDebrid] Voici ta réflexion, tu n'as pas encore répondu :\n\n${thinking.slice(-8000)}\n\nDonne maintenant ta réponse (ou appelle l'outil nécessaire), en suivant cette réflexion.` };
      await pass({ ...body, messages: [...body.messages, note], chat_template_kwargs: { ...(body.chat_template_kwargs || {}), enable_thinking: false } });
    }
    const required = (name) => { const t = (j.tools || []).find(t => t.function.name === name); return (t && t.function.parameters && t.function.parameters.required) || []; };
    const tool_calls = calls.filter(Boolean).map(c => ({ function: { name: c.name, arguments: parseArgs(c.args, required(c.name), cut) } }));
    const fin = { message: { role: 'assistant', content: stream ? '' : content, ...(stream ? {} : { thinking }), ...(tool_calls.length ? { tool_calls } : {}) }, done: true, done_reason: 'stop',
      prompt_eval_count: usage ? usage.prompt_tokens : 0, eval_count: usage ? usage.completion_tokens : 0 };
    if (stream) { line(fin); res.end(); } else send(res, 200, { model: j.model, ...fin });
    if (timings && o.onEngine) try { o.onEngine({ kind: 'done', id, at: Date.now(), totalMs: Date.now() - t0, cached: timings.cache_n || 0,
      prompt: { ms: timings.prompt_ms, tokens: timings.prompt_n, tps: timings.prompt_per_second },
      eval: { ms: timings.predicted_ms, tokens: timings.predicted_n, tps: timings.predicted_per_second } }); } catch {}
  }

  // ---------- Téléchargements (Hugging Face et registre public d'Ollama) ----------
  const pulls = new Map();
  async function hfFiles(repo) {
    const r = await retryFetch(`https://huggingface.co/api/models/${repo}/tree/main?recursive=true`, { headers: { 'User-Agent': 'NyroxDebrid' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`huggingface.co a répondu ${r.status}`);
    return (await r.json()).filter(f => f.type === 'file' && /\.gguf$/i.test(f.path)).map(f => ({ path: f.path, size: (f.lfs && f.lfs.size) || f.size || 0 }));
  }
  async function planPull(name) {
    if (/^hf\.co\//i.test(name)) {
      const [repo, want = ''] = name.slice(6).split(':');
      if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('nom de modèle invalide');
      const files = await hfFiles(repo);
      const models = files.filter(f => !/mmproj/i.test(path.basename(f.path)));
      const q = (f) => ((QUANT_RE.exec(path.basename(f.path)) || [])[1] || '').toUpperCase();
      let pick = want ? models.filter(f => q(f) === want.toUpperCase()) : [];
      if (!pick.length && !want) pick = models.filter(f => q(f) === 'Q4_K_M');
      if (!pick.length) throw new Error(`version « ${want || 'Q4_K_M'} » introuvable dans ${repo}`);
      // modèle découpé en morceaux : tous les morceaux du même groupe
      const split = /-(\d{5})-of-(\d{5})\.gguf$/i.exec(pick[0].path);
      if (split) { const base = pick[0].path.replace(/-\d{5}-of-\d{5}\.gguf$/i, ''); pick = models.filter(f => f.path.startsWith(base) && /-\d{5}-of-\d{5}\.gguf$/i.test(f.path)).sort((a, b) => a.path.localeCompare(b.path)); }
      else pick = [pick[0]];
      const mm = files.filter(f => /mmproj/i.test(path.basename(f.path))).sort((a, b) => a.size - b.size)[0]; // vision : la plus légère (Q8_0 de préférence)
      const url = (f) => `https://huggingface.co/${repo}/resolve/main/${f.path.split('/').map(encodeURIComponent).join('/')}`;
      return { source: 'hf', files: [...pick.map(f => ({ url: url(f), file: path.basename(f.path), size: f.size, role: 'model' })), ...(mm ? [{ url: url(mm), file: 'mmproj-' + path.basename(mm.path).replace(/^mmproj-?/i, ''), size: mm.size, role: 'mmproj' }] : [])] };
    }
    // catalogue Ollama : registre public (manifest puis fichiers), sans Ollama
    const m = /^(?:([\w.-]+)\/)?([\w.-]+)(?::([\w.-]+))?$/.exec(name);
    if (!m) throw new Error('nom de modèle invalide');
    const ns = m[1] || 'library', model = m[2], tag = m[3] || 'latest';
    const base = `https://registry.ollama.ai/v2/${ns}/${model}`;
    const r = await retryFetch(`${base}/manifests/${tag}`, { headers: { Accept: 'application/vnd.docker.distribution.manifest.v2+json' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(r.status === 404 ? `${name} introuvable dans le catalogue` : `registry.ollama.ai a répondu ${r.status}`);
    const man = await r.json();
    const layer = (t) => (man.layers || []).find(l => l.mediaType === 'application/vnd.ollama.image.' + t);
    const ml = layer('model'), pl = layer('projector');
    if (!ml) throw new Error('aucun fichier de modèle dans ce manifest');
    return { source: 'ollama-registry', digest: ml.digest.replace('sha256:', ''), files: [{ url: `${base}/blobs/${ml.digest}`, file: 'model.gguf', size: ml.size, role: 'model' }, ...(pl ? [{ url: `${base}/blobs/${pl.digest}`, file: 'mmproj.gguf', size: pl.size, role: 'mmproj' }] : [])] };
  }
  async function download(f, dest, signal, onBytes) {
    const part = dest + '.part';
    let have = 0; try { have = fs.statSync(part).size; } catch {}
    if (f.size && have > f.size) { fs.unlinkSync(part); have = 0; }
    if (!f.size || have < f.size) {
      const r = await retryFetch(f.url, { headers: { 'User-Agent': 'NyroxDebrid', ...(have ? { Range: `bytes=${have}-` } : {}) }, redirect: 'follow', signal });
      if (!r.ok && r.status !== 206) throw new Error(`téléchargement refusé (${r.status})`);
      if (have && r.status !== 206) have = 0; // le serveur ne reprend pas : on recommence ce fichier
      const out = fs.createWriteStream(part, { flags: have ? 'a' : 'w' });
      onBytes(have, true);
      try {
        for await (const chunk of r.body) { if (!out.write(chunk)) await new Promise(res => out.once('drain', res)); onBytes(chunk.length); }
      } finally { await new Promise(res => out.end(res)); }
    }
    if (f.size && fs.statSync(part).size !== f.size) throw new Error(`fichier incomplet (${f.file})`);
    fs.renameSync(part, dest);
  }
  async function pull(name, onProgress, signal) {
    const plan = await planPull(name);
    const folder = path.join(o.downloadDir(), 'gguf', safeName(name));
    fs.mkdirSync(folder, { recursive: true });
    const total = plan.files.reduce((s, f) => s + (f.size || 0), 0);
    let done = 0, last = 0;
    for (const f of plan.files) {
      const dest = path.join(folder, f.file);
      if (fs.existsSync(dest) && (!f.size || fs.statSync(dest).size === f.size)) { done += f.size; continue; }
      let base = done;
      await download(f, dest, signal, (n, reset) => {
        if (reset) { done = base + n; } else done += n;
        if (Date.now() - last > 200) { last = Date.now(); onProgress({ status: `téléchargement de ${f.file}`, completed: done, total }); }
      });
      done = base + (f.size || 0);
    }
    const models = plan.files.filter(f => f.role === 'model');
    fs.writeFileSync(path.join(folder, 'info.json'), JSON.stringify({ name, source: plan.source, model: models[0].file, mmproj: (plan.files.find(f => f.role === 'mmproj') || {}).file || null, files: plan.files.map(f => f.file), digest: plan.digest || '', at: new Date().toISOString() }, null, 2));
    onProgress({ status: 'success', completed: total, total });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const u = req.url.split('?')[0];
      if (req.method === 'GET' && u === '/api/version') return send(res, 200, { version: '0.99.0-llama.cpp' });
      if (req.method === 'GET' && u === '/api/tags') {
        return send(res, 200, { models: catalog().map(m => { const d = details(m); return { name: m.name, model: m.name, size: m.size, digest: m.digest, dir: m.dir, source: m.source, details: { parameter_size: d.parameter_size, quantization_level: d.quantization_level } }; }) });
      }
      if (req.method === 'GET' && u === '/api/ps') {
        return send(res, 200, { models: cur && await innerUp() ? [{ name: cur.name, model: cur.name, size: cur.entry.size, size_vram: Math.min(cur.sizeVram, cur.entry.size), context_length: cur.ctx, expires_at: cur.expires }] : [] });
      }
      if (req.method !== 'POST') return send(res, 404, { error: 'not found' });
      const j = await readBody(req);
      if (u === '/api/show') {
        const m = find(j.model || j.name); if (!m) return send(res, 404, { error: `model '${j.model}' not found` });
        const d = details(m), meta = d.meta;
        const model_info = {}; for (const [k, v] of Object.entries(meta)) if (!/^tokenizer\./.test(k)) model_info[k] = v;
        const tmpl = String(meta['tokenizer.chat_template'] || '');
        const caps = ['completion', ...(m.mmproj ? ['vision'] : []), ...(/tools|tool_call/i.test(tmpl) ? ['tools'] : []), ...(/think/i.test(tmpl) ? ['thinking'] : [])];
        return send(res, 200, { model_info, parameters: '', capabilities: caps, details: { parameter_size: d.parameter_size, quantization_level: d.quantization_level, format: 'gguf' }, modified_at: '' });
      }
      if (u === '/api/generate') {
        if (j.keep_alive === 0 || j.keep_alive === '0') { if (cur && (!j.model || same(cur.name, j.model))) stopProc(); return send(res, 200, { model: j.model, done: true, done_reason: 'unload' }); }
        hold(res, 'application/json');
        await load(j.model, j.options && +j.options.num_ctx || 0, { exact: !!(j.options && j.options.num_ctx) });
        keepAlive(j.keep_alive);
        return send(res, 200, { model: j.model, response: '', done: true });
      }
      if (u === '/api/chat') return await chat(j, req, res);
      if (u === '/api/pull') {
        const name = j.model || j.name;
        if (pulls.has(name)) return send(res, 409, { error: 'téléchargement déjà en cours' });
        const ctrl = new AbortController(); pulls.set(name, ctrl);
        res.on('close', () => { if (!res.writableFinished) ctrl.abort(); });
        res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
        try { await pull(name, (p) => res.write(JSON.stringify(p) + '\n'), ctrl.signal); }
        catch (e) { res.write(JSON.stringify({ error: e.name === 'AbortError' ? 'Installation annulée.' : e.message }) + '\n'); }
        finally { pulls.delete(name); res.end(); }
        return;
      }
      if (u === '/api/delete') {
        const m = find(j.model || j.name); if (!m || !m.folder) return send(res, 404, { error: 'modèle introuvable' });
        if (cur && same(cur.name, m.name)) stopProc();
        fs.rmSync(m.folder, { recursive: true, force: true });
        return send(res, 200, {});
      }
      send(res, 404, { error: 'not found' });
    } catch (e) { send(res, e.status || 500, { error: e.message }); }
  });

  return {
    // port préféré (11436) ; s'il est réservé par Windows ou occupé, un port libre : l'application lit le vrai port avec port()
    start: () => new Promise((res, rej) => {
      if (server.listening) return res(server.address().port);
      const go = (p, retry) => {
        server.once('error', (e) => { if (retry && /EACCES|EADDRINUSE/.test(e.code)) go(0, false); else rej(e); });
        server.listen(p, '127.0.0.1', () => { server.removeAllListeners('error'); res(server.address().port); });
      };
      go(o.port, true);
    }),
    port: () => server.listening ? server.address().port : o.port,
    stop: () => { stopProc(); try { server.close(); } catch {} },
    unload: () => { const had = !!cur; stopProc(); return had; },
    installed: () => fs.existsSync(EXE()),
    version: () => { try { return fs.readFileSync(path.join(o.llamaDir, 'version.txt'), 'utf8').trim(); } catch { return ''; } },
    pid: () => cur && cur.proc.pid,
    loaded: () => cur && { name: cur.name, ctx: cur.ctx, ramCap: cur.ramCap },
    catalog, find,
    checkSplit: async (name) => { const e = find(name); return e ? tensorOk(e).catch(() => false) : false; },
    _test: { parseGguf, readGguf, toOpenAI, QUANT_RE, planPull, samplingOf },
  };
};

// ---------- Installation de llama.cpp (release officielle sur GitHub) ----------
// NVIDIA : version CUDA 13.5 (nécessaire pour les RTX 50) + ses bibliothèques ; autres cartes : version Vulkan.
module.exports.install = async function installLlama(dir, { nvidia = true, onProgress = () => {} } = {}) {
  const rs = await (await retryFetch('https://api.github.com/repos/ggml-org/llama.cpp/releases?per_page=10', { headers: { 'User-Agent': 'NyroxDebrid' }, signal: AbortSignal.timeout(20000) })).json();
  const want = nvidia ? [/^llama-b\d+-bin-win-cuda-13\.\d+-x64\.zip$/, /^cudart-llama-bin-win-cuda-13\.\d+-x64\.zip$/] : [/^llama-b\d+-bin-win-vulkan-x64\.zip$/];
  const rel = (Array.isArray(rs) ? rs : []).find(r => /^b\d+$/.test(r.tag_name) && want.every(re => r.assets.some(a => re.test(a.name))));
  if (!rel) throw new Error('aucune version de llama.cpp adaptée trouvée sur GitHub');
  const assets = want.map(re => rel.assets.find(a => re.test(a.name)));
  const total = assets.reduce((s, a) => s + a.size, 0);
  const tmp = dir + '.nouveau';
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  let got = 0, last = 0;
  for (const a of assets) {
    const zip = path.join(tmp, a.name);
    const r = await retryFetch(a.browser_download_url, { headers: { 'User-Agent': 'NyroxDebrid' }, redirect: 'follow', signal: AbortSignal.timeout(60 * 60000) });
    if (!r.ok) throw new Error(`github.com a répondu ${r.status}`);
    const out = fs.createWriteStream(zip);
    for await (const chunk of r.body) { got += chunk.length; if (!out.write(chunk)) await new Promise(res => out.once('drain', res)); if (Date.now() - last > 400) { last = Date.now(); onProgress({ got, total }); } }
    await new Promise(res => out.end(res));
    onProgress({ got, total, installing: true });
    const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
    await new Promise((res, rej) => execFile(tar, ['-xf', zip, '-C', tmp], { windowsHide: true, timeout: 10 * 60000 }, (e) => e ? rej(e) : res()));
    fs.unlinkSync(zip);
  }
  if (!fs.existsSync(path.join(tmp, 'llama-server.exe'))) throw new Error("llama-server.exe absent de l'archive");
  fs.writeFileSync(path.join(tmp, 'version.txt'), rel.tag_name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.renameSync(tmp, dir);
  return rel.tag_name;
};
module.exports._test = { parseArgs, fixImages }; // tests/conversation.test.js
