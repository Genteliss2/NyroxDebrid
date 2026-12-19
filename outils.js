// ---------- Outils téléchargeables (bouton « Outils » de la barre latérale) ----------
// Seulement des logiciels et des modèles qu'on a le droit de proposer, téléchargés depuis leur source officielle (ou une
// copie publiée sous la même licence), sans compte ni clé. Rien n'est inclus dans l'installateur : tout se télécharge
// à la demande, dans <dossier>\<id>. Génération d'images : stable-diffusion.cpp (MIT, version Vulkan : toutes les cartes).
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');

const HF = 'https://huggingface.co';
const CATALOG = [
  {
    id: 'image-flux', kind: 'image', name: 'FLUX.1 schnell', by: 'Black Forest Labs', license: 'Apache 2.0', sizeGB: 10,
    page: `${HF}/black-forest-labs/FLUX.1-schnell`,
    desc: 'Génération d’images de grande qualité, en 4 étapes seulement. Conseillé : 8 Go de mémoire vidéo ou plus.',
    files: [ // copie officielle en GGUF (second-state, même licence Apache 2.0, sans compte)
      ['flux1-schnell-Q4_0.gguf', `${HF}/second-state/FLUX.1-schnell-GGUF/resolve/main/flux1-schnell-Q4_0.gguf`],
      ['ae.safetensors', `${HF}/second-state/FLUX.1-schnell-GGUF/resolve/main/ae.safetensors`],
      ['clip_l.safetensors', `${HF}/second-state/FLUX.1-schnell-GGUF/resolve/main/clip_l.safetensors`],
      ['t5xxl-Q4_K.gguf', `${HF}/second-state/FLUX.1-schnell-GGUF/resolve/main/t5xxl-Q4_K.gguf`],
    ],
    args: (f) => ['--diffusion-model', f('flux1-schnell-Q4_0.gguf'), '--vae', f('ae.safetensors'), '--clip_l', f('clip_l.safetensors'),
      '--t5xxl', f('t5xxl-Q4_K.gguf'), '--cfg-scale', '1', '--sampling-method', 'euler', '--steps', '4'],
    need: { diffusion: 7.5, te: 3.5 }, // Gio de mémoire graphique (modèle de dessin, lecture du texte), mesurés sur les fichiers
  },
  {
    id: 'image-sdxl', kind: 'image', name: 'Stable Diffusion XL', by: 'Stability AI', license: 'CreativeML OpenRAIL++-M', sizeGB: 7.3,
    page: `${HF}/stabilityai/stable-diffusion-xl-base-1.0`,
    desc: 'Le modèle d’image libre le plus connu, polyvalent (photo, illustration…). Conseillé : 8 Go de mémoire vidéo ou plus.',
    files: [
      ['sd_xl_base_1.0.safetensors', `${HF}/stabilityai/stable-diffusion-xl-base-1.0/resolve/main/sd_xl_base_1.0.safetensors`],
      ['sdxl_vae.safetensors', `${HF}/madebyollin/sdxl-vae-fp16-fix/resolve/main/sdxl_vae.safetensors`], // VAE corrigé (MIT)
    ],
    args: (f) => ['-m', f('sd_xl_base_1.0.safetensors'), '--vae', f('sdxl_vae.safetensors'), '--cfg-scale', '7', '--sampling-method', 'euler_a', '--steps', '25'],
    need: { diffusion: 5.5, te: 1.8 },
  },
];
const ENGINE_MB = 33; // stable-diffusion.cpp, version Vulkan

async function retryFetch(url, opts = {}) {
  for (let i = 1; ; i++) {
    try { return await fetch(url, opts); }
    catch (e) { if (i >= 3 || (opts.signal && opts.signal.aborted)) throw e; await new Promise(r => setTimeout(r, 1000 * i)); }
  }
}
// téléchargement avec reprise (fichier .part) ; onBytes(n) à chaque morceau reçu
async function download(url, dest, signal, onBytes) {
  const part = dest + '.part';
  let have = 0; try { have = fs.statSync(part).size; } catch {}
  const r = await retryFetch(url, { headers: { 'User-Agent': 'NyroxDebrid', ...(have ? { Range: `bytes=${have}-` } : {}) }, redirect: 'follow', signal });
  if (r.status === 416) { fs.renameSync(part, dest); return; } // déjà complet
  if (!r.ok && r.status !== 206) throw new Error(`téléchargement refusé (${r.status})`);
  if (have && r.status !== 206) { have = 0; } // le serveur ne reprend pas : on recommence ce fichier
  onBytes(have);
  const out = fs.createWriteStream(part, { flags: have ? 'a' : 'w' });
  try { for await (const chunk of r.body) { if (!out.write(chunk)) await new Promise(res => out.once('drain', res)); onBytes(chunk.length); } }
  finally { await new Promise(res => out.end(res)); }
  fs.renameSync(part, dest);
}

module.exports = function createOutils({ dir }) {
  const engineDir = path.join(dir, 'stable-diffusion.cpp');
  const engineExe = path.join(engineDir, 'sd-cli.exe');
  const toolDir = (t) => path.join(dir, t.id);
  const installed = (t) => fs.existsSync(path.join(toolDir(t), 'installe.json'));
  const jobs = new Map(); // id → AbortController

  function list() {
    return CATALOG.map(t => ({ id: t.id, kind: t.kind, name: t.name, by: t.by, license: t.license, page: t.page, desc: t.desc,
      sizeGB: t.sizeGB, installed: installed(t), installing: jobs.has(t.id) }));
  }

  async function installEngine(signal, onBytes) {
    if (fs.existsSync(engineExe)) return;
    const rs = await (await retryFetch('https://api.github.com/repos/leejet/stable-diffusion.cpp/releases?per_page=5', { headers: { 'User-Agent': 'NyroxDebrid' }, signal })).json();
    const asset = (Array.isArray(rs) ? rs : []).flatMap(r => r.assets || []).find(a => /^sd-.*-bin-win-vulkan-x64\.zip$/.test(a.name));
    if (!asset) throw new Error('aucune version de stable-diffusion.cpp adaptée trouvée sur GitHub');
    const tmp = engineDir + '.nouveau';
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    const zip = path.join(tmp, asset.name);
    await download(asset.browser_download_url, zip, signal, onBytes);
    const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
    await new Promise((res, rej) => execFile(tar, ['-xf', zip, '-C', tmp], { windowsHide: true, timeout: 5 * 60000 }, (e) => e ? rej(e) : res()));
    fs.unlinkSync(zip);
    if (!fs.existsSync(path.join(tmp, 'sd-cli.exe'))) throw new Error("sd-cli.exe absent de l'archive");
    fs.writeFileSync(path.join(tmp, 'version.txt'), asset.name);
    fs.rmSync(engineDir, { recursive: true, force: true });
    fs.renameSync(tmp, engineDir);
  }

  // onProgress({ got, total }) en octets (total approximatif : taille annoncée du paquet)
  async function install(id, onProgress = () => {}) {
    const t = CATALOG.find(x => x.id === id);
    if (!t) throw new Error('outil inconnu');
    if (jobs.has(id)) throw new Error('téléchargement déjà en cours');
    const ac = new AbortController(); jobs.set(id, ac);
    const total = (t.sizeGB * 1e9) + (fs.existsSync(engineExe) ? 0 : ENGINE_MB * 1e6);
    let got = 0, last = 0;
    const onBytes = (n) => { got += n; if (Date.now() - last > 400) { last = Date.now(); onProgress({ id, got: Math.min(got, total * 0.99), total }); } };
    try {
      await installEngine(ac.signal, onBytes);
      fs.mkdirSync(toolDir(t), { recursive: true });
      for (const [file, url] of t.files) {
        const dest = path.join(toolDir(t), file);
        if (!fs.existsSync(dest)) await download(url, dest, ac.signal, onBytes);
      }
      fs.writeFileSync(path.join(toolDir(t), 'installe.json'), JSON.stringify({ id, at: new Date().toISOString() }));
      onProgress({ id, got: total, total, done: true });
    } finally { jobs.delete(id); }
  }
  const cancel = (id) => { const ac = jobs.get(id); if (ac) ac.abort(); };
  // le moteur partagé reste (33 Mo) ; les fichiers .part d'un téléchargement annulé sont supprimés aussi
  function remove(id) {
    const t = CATALOG.find(x => x.id === id);
    if (t && !jobs.has(id)) fs.rmSync(toolDir(t), { recursive: true, force: true });
  }

  // Génération d'image avec le premier outil d'image installé (FLUX d'abord)
  const imageTool = () => CATALOG.find(t => t.kind === 'image' && installed(t) && fs.existsSync(engineExe)) || null;
  // ---------- Auto-optimisation de la génération d'images ----------
  // Répartit le travail selon les cartes graphiques de CE PC (rien de propre à un modèle) : modèle de dessin sur la plus
  // grosse carte (ou sur deux si elle est trop petite), lecture du texte sur une autre carte ou le processeur, et toujours
  // 1 Gio de mémoire graphique laissé libre pour que Windows ne fige pas.
  let devCache = null;
  const listDevices = () => devCache || (devCache = new Promise((res) => execFile(engineExe, ['--list-devices'], { cwd: engineDir, windowsHide: true, timeout: 20000 },
    (e, so) => res(String(so || '').split(/\r?\n/).map(l => l.split('\t')).filter(([n, d]) => n && d && !/^CPU$/i.test(n.trim())).map(([n, d]) => ({ name: n.trim(), desc: d.trim() }))))));
  async function tuneArgs(t, hw) {
    const need = t.need || { diffusion: 8, te: 3 };
    const cores = Math.max(1, Math.floor(require('os').cpus().length / 2)); // cœurs physiques (sans hyperthreading)
    const vramOf = (d) => { const g = ((hw && hw.gpus) || []).find(x => d.desc.toLowerCase().includes(x.name.replace(/^NVIDIA (GeForce )?/i, '').toLowerCase())); return g ? g.vramGB : 0; };
    const gpus = (await listDevices()).map(d => ({ ...d, vram: vramOf(d) })).sort((a, b) => b.vram - a.vram);
    const a = ['-t', String(cores), '--flash-attn', 'auto'];
    if (!gpus.length) return [...a, '--backend', 'cpu'];
    a.push('--max-vram', '-1');
    const [g0, g1] = gpus, free0 = g0.vram - 1;
    let diffusion = g0.name, te = 'cpu';
    if (g1 && free0 < need.diffusion && free0 + g1.vram - 1 >= need.diffusion) diffusion = `${g0.name}&${g1.name}`; // modèle trop gros : partagé
    else if (g1 && g1.vram - 1 >= need.te) te = g1.name; // seconde carte : lecture du texte
    else if (free0 >= need.diffusion + need.te) te = g0.name; // une seule grande carte : tout dessus
    a.push('--backend', `diffusion=${diffusion},te=${te},vae=${g0.name}`);
    if (!g0.vram || free0 < need.diffusion) a.push('--offload-to-cpu'); // mémoire trop juste : chargé à la demande
    if (!g0.vram || g0.vram < 10) a.push('--vae-tiling');
    return a;
  }
  async function generate({ prompt, out, width = 1024, height = 1024, signal, hw }) {
    const t = imageTool();
    if (!t) return Promise.reject(new Error("aucun outil d'image installé (bouton « Outils »)"));
    const f = (name) => path.join(toolDir(t), name);
    const args = [...t.args(f), ...(await tuneArgs(t, hw)), '-p', String(prompt), '-W', String(width), '-H', String(height), '-o', out, '-s', '-1'];
    return new Promise((res, rej) => {
      const c = spawn(engineExe, args, { cwd: engineDir, windowsHide: true });
      let tail = '';
      const keep = (d) => { tail = (tail + d).slice(-3000); };
      c.stdout.on('data', keep); c.stderr.on('data', keep);
      if (signal) signal.addEventListener('abort', () => { try { c.kill(); } catch {} }, { once: true });
      c.on('error', rej);
      c.on('exit', (code) => code === 0 && fs.existsSync(out) ? res({ out, tool: t.name })
        : rej(new Error(errLines(tail) || `code ${code}`)));
    });
  }
  // message d'erreur : les lignes « [E] » du moteur, sinon les dernières lignes
  const errLines = (t) => { const l = t.trim().split(/\r?\n/); const e = l.filter(x => /^\[E\]|error|failed/i.test(x)); return (e.length ? e : l).slice(-2).join(' ').replace(/\s*---\s*\S+:\d+/g, ''); };
  return { list, install, cancel, remove, imageTool, generate, _tuneArgs: tuneArgs };
};
module.exports.CATALOG = CATALOG;
