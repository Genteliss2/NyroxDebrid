// Construit <racine>\app\NyroxDebrid.exe à partir de l'Electron en cache (sans @electron/packager)
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const version = require(path.join(root, 'node_modules', 'electron', 'package.json')).version;
// <racine>\code (ce projet) → l'application est construite dans <racine>\app
const top = path.resolve(root, '..');
const out = path.join(top, 'app');
const workDir = top;

function findZip() {
  const name = `electron-v${version}-win32-x64.zip`;
  // 1) cache du projet (<racine>\cache-construction), 2) cache Electron habituel
  const local = path.join(top, 'cache-construction', name);
  if (fs.existsSync(local)) return local;
  const cache = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'electron', 'Cache');
  for (const d of fs.existsSync(cache) ? fs.readdirSync(cache) : []) {
    const f = path.join(cache, d, name);
    if (fs.existsSync(f)) return f;
  }
  throw new Error(`${name} introuvable (ni dans ${path.dirname(local)}, ni dans ${cache})`);
}

(async () => {
  const zip = findZip();
  console.log('Electron :', zip);
  // Nettoie d'anciens dossiers de travail (ignore ceux encore verrouillés par l'antivirus)
  for (const d of fs.readdirSync(workDir).filter(n => /^app\.(build-|old-)/.test(n))) {
    try { fs.rmSync(path.join(workDir, d), { recursive: true, force: true }); } catch {}
  }
  const staging = `${out}.build-${Date.now()}`;
  fs.mkdirSync(staging, { recursive: true });
  // default_app.asar n'est pas extrait : inutile (resources/app est prioritaire) et souvent verrouillé par l'antivirus
  // tar de Windows en priorité : celui de Git Bash ne comprend pas les chemins « C:\ »
  const winTar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  execFileSync(fs.existsSync(winTar) ? winTar : 'tar', ['-xf', zip, '-C', staging, '--exclude', 'resources/default_app.asar'], { stdio: 'inherit' });
  fs.renameSync(path.join(staging, 'electron.exe'), path.join(staging, 'NyroxDebrid.exe'));

  // Fichiers de l'application
  const stagApp = path.join(staging, 'resources', 'app');
  fs.mkdirSync(stagApp, { recursive: true });
  for (const f of ['main.js', 'preload.js', 'package.json', 'moteur.js', 'bouclier.js', 'consignes.js', 'fichiers.js', 'web.js', 'memoire.js', 'llama.js', 'outils.js', 'pont-mobile.js', 'pont-client.js', 'LICENSE.txt', 'MENTIONS-LEGALES.txt']) fs.copyFileSync(path.join(root, f), path.join(stagApp, f));
  for (const d of ['src', 'assets']) fs.cpSync(path.join(root, d), path.join(stagApp, d), { recursive: true });
  const deps = Object.keys(pkg.dependencies || {});
  deps.push('@lydell/node-pty-win32-x64');
  for (const d of deps) fs.cpSync(path.join(root, 'node_modules', d), path.join(stagApp, 'node_modules', d), { recursive: true });

  // llama.cpp intégré (moteur des IA) : CUDA pour les cartes NVIDIA, Vulkan pour AMD / Intel. Téléchargé une fois depuis la
  // release officielle et gardé dans <racine>\cache-construction\llama-<type> (supprimer ce dossier pour prendre une version plus récente).
  const llama = require(path.join(root, 'llama.js'));
  for (const [type, nvidia] of [['cuda', true], ['vulkan', false]]) {
    const cacheDir = path.join(top, 'cache-construction', 'llama-' + type);
    if (!fs.existsSync(path.join(cacheDir, 'llama-server.exe'))) { console.log(`llama.cpp ${type} : téléchargement…`); console.log(' →', await llama.install(cacheDir, { nvidia })); }
    fs.cpSync(cacheDir, path.join(staging, 'resources', 'llama', type), { recursive: true });
    console.log(`llama.cpp ${type} intégré (${fs.readFileSync(path.join(cacheDir, 'version.txt'), 'utf8').trim()})`);
  }

  // Icône + informations de version
  const ResEdit = await import('resedit');
  const R = ResEdit.default || ResEdit;
  const exePath = path.join(staging, 'NyroxDebrid.exe');
  const exe = R.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = R.NtExecutableResource.from(exe);
  const ico = R.Data.IconFile.from(fs.readFileSync(path.join(root, 'assets', 'icon.ico')));
  const groups = R.Resource.IconGroupEntry.fromEntries(res.entries);
  const gid = groups.length ? groups[0].id : 1, glang = groups.length ? groups[0].lang : 1033;
  R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, gid, glang, ico.icons.map(i => i.data));
  const vi = R.Resource.VersionInfo.fromEntries(res.entries)[0];
  if (vi) {
    const label = pkg.displayVersion || pkg.version;
    const [ma, mi, pa] = pkg.version.split('.').map(Number);
    // version numérique d'abord (elle réécrit aussi les textes de version), puis le nom affiché
    vi.setFileVersion(ma, mi, pa, 0);
    vi.setProductVersion(ma, mi, pa, 0);
    for (const lang of vi.getAllLanguagesForStringValues()) {
      vi.setStringValues(lang, { ProductName: 'NyroxDebrid', FileDescription: 'NyroxDebrid', InternalName: 'NyroxDebrid', OriginalFilename: 'NyroxDebrid.exe', CompanyName: 'NyroxDebrid', LegalCopyright: 'Copyright © 2026 NyroxDebrid', ProductVersion: label, FileVersion: label });
    }
    vi.outputToResourceEntries(res.entries);
  }
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));

  // Remplacement de l'ancienne version : on la renomme (Windows l'accepte même si l'antivirus
  // examine un fichier), on met la nouvelle à sa place, puis on tente de supprimer l'ancienne.
  let old = null;
  if (fs.existsSync(out)) { old = `${out}.old-${Date.now()}`; fs.renameSync(out, old); }
  fs.renameSync(staging, out);
  if (old) { try { fs.rmSync(old, { recursive: true, force: true }); } catch { console.log('(ancienne version conservée temporairement :', path.basename(old) + ')'); } }
  console.log('OK ->', path.join(out, 'NyroxDebrid.exe'));
})().catch((e) => { console.error('ECHEC :', e.message); process.exit(1); });
