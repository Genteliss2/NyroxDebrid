// Bouclier : NyroxDebrid et son moteur ne peuvent pas être arrêtés par un programme sans droits administrateur (commande ou
// script lancé par l'IA, quelle que soit la méthode). C'est Windows qui refuse, pas une lecture du texte des commandes :
// les droits d'accès du processus interdisent de le terminer, le suspendre, écrire dans sa mémoire, copier ses accès ou
// changer ces droits (OW : même pour son propriétaire). Le Gestionnaire des tâches (administrateur) peut toujours l'arrêter.
// 0xC0A6B = TERMINATE | CREATE_THREAD | VM_OPERATION | VM_WRITE | DUP_HANDLE | SET_INFORMATION | SUSPEND | WRITE_DAC | WRITE_OWNER
const { spawn } = require('child_process');
const SDDL = 'D:P(D;;0xC0A6B;;;OW)(D;;0xC0A6B;;;WD)(A;;0x1FFFFF;;;SY)(A;;0x1FFFFF;;;BA)(A;;0x1FFFFF;;;AU)';

// Promise<nombre de processus protégés>. Un processus déjà protégé est ignoré.
function shield(pids) {
  const list = [...new Set(pids)].filter(p => Number.isInteger(p) && p > 0);
  if (process.platform !== 'win32' || !list.length) return Promise.resolve(0);
  const ps = `Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class Bouclier {
[DllImport("kernel32.dll")] static extern IntPtr OpenProcess(int a, bool i, int p);
[DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
[DllImport("advapi32.dll", CharSet=CharSet.Unicode)] static extern bool ConvertStringSecurityDescriptorToSecurityDescriptorW(string s, int r, out IntPtr sd, IntPtr n);
[DllImport("advapi32.dll")] static extern bool SetKernelObjectSecurity(IntPtr h, int info, IntPtr sd);
public static bool Set(int pid, string sddl) { IntPtr sd, h = OpenProcess(0x40000, false, pid); if (h == IntPtr.Zero) return false;
bool ok = ConvertStringSecurityDescriptorToSecurityDescriptorW(sddl, 1, out sd, IntPtr.Zero) && SetKernelObjectSecurity(h, 4, sd); CloseHandle(h); return ok; } }
'@; @(${list.join(',')}) | Where-Object { [Bouclier]::Set($_, '${SDDL}') } | ForEach-Object { 'ok' }`;
  return new Promise((res) => {
    let out = '';
    const c = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    c.stdout.on('data', d => { out += d; }); c.on('error', () => res(0)); c.on('close', () => res((out.match(/ok/g) || []).length));
  });
}
module.exports = { shield };
