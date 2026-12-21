// Consignes de sécurité intégrées, données à l'IA au début de chaque conversation. Scellées (AES-256-GCM) : absentes de l'interface
// et illisibles dans les fichiers. La clé étant dans le programme, ce n'est pas un secret pour un expert ; la vraie protection
// est dans le code (moteur.js, bouclier.js). Texte source privé : ../prive/consignes-securite.txt, puis « npm run sceller ».
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const KEY = crypto.createHash('sha256').update('NyroxDebrid/consignes/v1').digest();
const FILE = path.join(__dirname, 'assets', 'consignes.bin');
function seal(text) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const data = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]);
}
// lève une erreur si le fichier manque ou a été modifié : une IA ne démarre jamais sans ses règles
function securityRules(file = FILE) {
  const b = fs.readFileSync(file), d = crypto.createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}
module.exports = { securityRules };
if (require.main === module) {
  fs.writeFileSync(FILE, seal(fs.readFileSync(path.join(__dirname, '..', 'prive', 'consignes-securite.txt'), 'utf8').replace(/\r\n/g, '\n').trim()));
  console.log('consignes scellées :', securityRules().length, 'caractères');
}
