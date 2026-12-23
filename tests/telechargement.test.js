// Barre d'avancement des téléchargements de l'IA (node tests/telechargement.test.js, ≈ 40 s) : on simule des fichiers qui
// grossissent dans un dossier temporaire (rien n'est écrit ailleurs), avec un petit serveur local pour la taille totale.
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { downloadWatch, isDownload, commandPaths } = require('../moteur.js')._test;

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const MB = 1024 * 1024;
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nyrox-dl-'));
let ok = 0;
const pass = (m) => { ok++; console.log('  ✓ ' + m); };

// faux fichier qui grossit : n morceaux de 512 Ko, un toutes les 200 ms
async function grow(file, n) { for (let i = 0; i < n; i++) { fs.appendFileSync(file, Buffer.alloc(512 * 1024)); await wait(200); } }

(async () => {
  // 1. Détection : tout ce qui ressemble à un téléchargement, rien d'autre
  for (const c of ['iwr https://x/a.zip -OutFile a.zip', 'curl.exe -L -O https://x/a.zip', 'wget https://x/a', 'winget install Git.Git',
    'pip install torch', 'git clone https://github.com/a/b', 'Start-Process msedge https://x/a.exe', 'Start-BitsTransfer -Source https://x/a'])
    assert.ok(isDownload(c), c);
  for (const c of ['Get-ChildItem', 'Get-Date', 'Remove-Item a.txt']) assert.ok(!isDownload(c), c);
  pass('détection des commandes de téléchargement');

  // 2. Destination avec variables : $env:, %VAR%, ~, $x = '…'
  const t = os.tmpdir(), h = os.homedir();
  assert.ok(commandPaths(`iwr https://x -OutFile $env:TEMP\\a.zip`, root).has(t));
  assert.ok(commandPaths(`curl -o %TEMP%\\a.zip https://x`, root).has(t));
  assert.ok(commandPaths(`iwr https://x -OutFile "$HOME\\a.zip"`, root).has(h));
  assert.ok(commandPaths(`$d = '${root}'; iwr https://x -OutFile "$d\\a.zip"`, t).has(root));
  pass('chemins de destination avec variables');

  // petit serveur : annonce une taille de 4 Mo
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Length': 4 * MB }); r.end(q.method === 'HEAD' ? undefined : Buffer.alloc(0)); }).listen(0);
  const url = `http://127.0.0.1:${srv.address().port}/a.zip`;

  // 3. Téléchargement normal : barre avec pourcentage, puis terminé
  {
    const dir = fs.mkdtempSync(path.join(root, 'a-')), ev = [];
    const w = downloadWatch(`Invoke-WebRequest ${url} -OutFile '${dir}\\a.zip'`, dir, (s) => ev.push(s));
    await wait(300); await grow(path.join(dir, 'a.zip'), 8); await wait(4000);
    w.stop();
    assert.ok(ev.some(e => e.percent > 0 && e.percent < 100), 'pourcentage en cours');
    assert.ok(ev.at(-1).done && ev.at(-1).bytes === 4 * MB, 'terminé avec 4 Mo');
    pass('téléchargement suivi avec pourcentage');
  }

  // 4. Téléchargement qui continue après la commande (arrière-plan) : bg puis done
  {
    const dir = fs.mkdtempSync(path.join(root, 'b-')), ev = [];
    const w = downloadWatch(`Start-Job { iwr https://x/b -OutFile '${dir}\\b.bin' }`, dir, (s) => ev.push(s));
    await wait(300);
    const g = grow(path.join(dir, 'b.bin'), 10);
    await wait(800); w.stop();
    assert.ok(ev.at(-1).bg && !ev.at(-1).done, 'continue en arrière-plan');
    await g; await wait(17000);
    assert.ok(ev.at(-1).done && ev.at(-1).bytes === 5 * MB, 'terminé après la commande');
    pass('suivi après la fin de la commande');
  }

  // 5. Navigateur : rien pendant la commande, puis un .crdownload qui grossit et devient le fichier final
  {
    const dir = fs.mkdtempSync(path.join(root, 'c-')), ev = [];
    const w = downloadWatch(`Start-Process msedge 'https://x/c.exe'; Get-Item '${dir}'`, dir, (s) => ev.push(s));
    await wait(300); w.stop();
    assert.strictEqual(ev.length, 0, 'aucune barre tant que rien ne télécharge');
    const part = path.join(dir, 'c.exe.crdownload');
    await wait(1500); await grow(part, 6); fs.renameSync(part, path.join(dir, 'c.exe'));
    await wait(17000);
    assert.ok(ev.length && ev.at(-1).done && ev.at(-1).bytes === 3 * MB, 'téléchargement du navigateur suivi');
    pass('téléchargement par le navigateur');
  }

  // 6. Petite requête : aucune barre
  {
    const dir = fs.mkdtempSync(path.join(root, 'd-')), ev = [];
    const w = downloadWatch(`iwr https://x/api -OutFile '${dir}\\r.json'`, dir, (s) => ev.push(s));
    fs.writeFileSync(path.join(dir, 'r.json'), 'x'.repeat(2000)); await wait(1200); w.stop();
    assert.strictEqual(ev.length, 0);
    pass('pas de barre pour une petite requête');
  }

  srv.close();
  fs.rmSync(root, { recursive: true, force: true });
  console.log(`\n${ok} tests OK`);
})().catch(e => { console.error('ÉCHEC :', e.message); try { fs.rmSync(root, { recursive: true, force: true }); } catch {} process.exit(1); });
