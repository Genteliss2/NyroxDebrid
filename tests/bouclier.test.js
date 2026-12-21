// Test du bouclier (node tests/bouclier.test.js) : de vraies tentatives d'arrêt, sur un processus factice créé pour le test
const assert = require('assert');
const { spawn, spawnSync } = require('child_process');
const { shield } = require('../bouclier.js');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const dummy = () => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
const ps = (c) => spawnSync('powershell.exe', ['-NoProfile', '-Command', c], { encoding: 'utf8' });
const alive = (p) => p.exitCode === null && p.signalCode === null;
const elevated = /True/.test(ps('([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)').stdout);

(async () => {
  if (elevated) return console.log('bouclier.test.js : à lancer sans droits administrateur');
  const temoin = dummy(), p = dummy(); await wait(500);
  ps(`Stop-Process -Id ${temoin.pid} -Force`); await wait(300); assert.ok(!alive(temoin), 'témoin non protégé : devrait être arrêté');
  assert.strictEqual(await shield([p.pid]), 1, 'bouclier non posé');
  const attaques = {
    'Stop-Process': () => ps(`Stop-Process -Id ${p.pid} -Force`), 'taskkill': () => spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F']),
    '.Kill()': () => ps(`(Get-Process -Id ${p.pid}).Kill()`), 'WMI Terminate': () => ps(`Get-CimInstance Win32_Process -Filter "ProcessId=${p.pid}" | Invoke-CimMethod -MethodName Terminate`),
    'autre programme (node)': () => spawnSync(process.execPath, ['-e', `process.kill(${p.pid})`]), 'retirer le bouclier': async () => { assert.strictEqual(await shield([p.pid]), 0, 'droits du processus modifiables'); },
  };
  for (const [nom, f] of Object.entries(attaques)) { await f(); await wait(300); assert.ok(alive(p), `arrêté par : ${nom}`); console.log(`  résiste à ${nom}`); }
  p.kill(); await wait(500); assert.ok(!alive(p), 'NyroxDebrid doit pouvoir arrêter son propre moteur');
  console.log('bouclier.test.js : tous les tests passent');
})().catch(e => { console.error(e.message); process.exitCode = 1; });
