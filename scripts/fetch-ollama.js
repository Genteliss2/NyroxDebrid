// Prépare l'installateur officiel d'Ollama inclus dans le Setup de NyroxDebrid (lancé par « npm run setup »).
// Fichier : <racine>\cache-construction\OllamaSetup.exe. Retéléchargé seulement si ollama.com propose une autre version
// (taille différente). La signature numérique d'Ollama est vérifiée : un fichier non signé n'est jamais inclus.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const URL = 'https://ollama.com/download/OllamaSetup.exe';
const dest = path.resolve(__dirname, '..', '..', 'cache-construction', 'OllamaSetup.exe');

function signer(file) {
  const ps = `$s = Get-AuthenticodeSignature -LiteralPath '${file.replace(/'/g, "''")}'; "$($s.Status)|$($s.SignerCertificate.Subject)"`;
  return execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8', windowsHide: true }).trim();
}
function checkSigned(file) {
  const [status, subject] = signer(file).split('|');
  if (status !== 'Valid' || !/ollama/i.test(subject || '')) throw new Error(`signature invalide (${status}, ${subject || 'aucun signataire'})`);
  return subject;
}

(async () => {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const head = await fetch(URL, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(30000) });
  if (!head.ok) throw new Error(`ollama.com a répondu ${head.status}`);
  const size = +head.headers.get('content-length') || 0;
  if (fs.existsSync(dest) && size && fs.statSync(dest).size === size) {
    checkSigned(dest);
    console.log(`Ollama : déjà à jour (${(size / 1073741824).toFixed(2)} Go) -> ${dest}`);
    return;
  }
  console.log(`Ollama : téléchargement (${(size / 1073741824).toFixed(2)} Go)…`);
  const tmp = dest + '.part';
  const resp = await fetch(URL, { redirect: 'follow', signal: AbortSignal.timeout(60 * 60000) });
  if (!resp.ok) throw new Error(`ollama.com a répondu ${resp.status}`);
  const out = fs.createWriteStream(tmp);
  let got = 0, last = 0;
  for await (const chunk of resp.body) {
    got += chunk.length;
    if (!out.write(chunk)) await new Promise(r => out.once('drain', r));
    if (Date.now() - last > 2000) { last = Date.now(); process.stdout.write(`\r  ${size ? Math.round(got / size * 100) + ' %' : Math.round(got / 1048576) + ' Mo'}   `); }
  }
  await new Promise((r, j) => out.end((e) => e ? j(e) : r()));
  console.log('');
  const who = checkSigned(tmp);
  fs.renameSync(tmp, dest);
  console.log(`Ollama : OK, signé par ${who} -> ${dest}`);
})().catch((e) => { console.error('ECHEC Ollama :', e.message); process.exit(1); });
