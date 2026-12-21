// Tests de la conversation (node tests/conversation.test.js) : résumés automatiques en série, avec un faux moteur d'IA
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { Moteur } = require('../moteur.js');

// Faux moteur : compte les tokens (≈ 3,6 caractères), refuse un prompt plus grand que le contexte, appelle Read `steps` fois par message
function fauxMoteur({ ctx, steps, file }) {
  const st = { resumes: 0, relus: 0, appels: 0, refus: 0 };
  let left = steps;
  const srv = http.createServer((req, res) => {
    let s = ''; req.on('data', d => { s += d; }); req.on('end', () => {
      const j = JSON.parse(s), n = Math.ceil(JSON.stringify([j.messages, j.tools || []]).length / 3.6);
      if (n > ctx) { st.refus++; res.writeHead(400); return res.end(JSON.stringify({ error: 'request exceeds the available context size' })); }
      if (!j.stream) { st.resumes++; st.relus += n; return res.end(JSON.stringify({ message: { content: 'résumé '.repeat(300) } })); }
      st.appels++;
      const last = left <= 0; if (last) left = steps; else left--;
      const message = last ? { content: 'fini' } : { content: '', tool_calls: [{ function: { name: 'Read', arguments: { file_path: file } } }] };
      res.end(JSON.stringify({ message, done: true, prompt_eval_count: n, eval_count: 50 }) + '\n');
    });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ st, srv, url: 'http://127.0.0.1:' + srv.address().port })));
}
async function scenario({ nom, ctx, steps, messages, taille, systeme = 9000 }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nyrox-conv-')), file = path.join(dir, 'gros.txt');
  fs.writeFileSync(file, 'ligne de texte ordinaire\n'.repeat(Math.ceil(taille / 25)));
  const { st, srv, url } = await fauxMoteur({ ctx, steps, file });
  const m = new Moteur({ cwd: dir, model: 'x', ephemeral: true, engineUrl: url, ctx, systemPrompt: 's'.repeat(systeme), storeDir: dir, permissionMode: 'default' });
  let erreurs = 0;
  for (let i = 0; i < messages; i++) await new Promise(r => {
    const on = (e) => { if (e.type === 'result') { m.off('event', on); if (e.is_error) erreurs++; r(); } };
    m.on('event', on); m.write({ type: 'user', message: { role: 'user', content: 'question ' + i } });
  });
  srv.close(); srv.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${nom} : ${st.appels} appels, ${st.resumes} résumés (${st.relus} tokens relus), ${st.refus} refus, ${erreurs} erreurs`);
  return { ...st, erreurs };
}
(async () => {
  const a = await scenario({ nom: 'gros fichiers, 32k', ctx: 32768, steps: 15, messages: 1, taille: 50000 });
  const b = await scenario({ nom: 'longue discussion, 32k', ctx: 32768, steps: 2, messages: 15, taille: 9000 });
  const c = await scenario({ nom: 'petit contexte, 8k', ctx: 8192, steps: 3, messages: 5, taille: 4000 });
  const d = await scenario({ nom: 'gros contexte, 128k', ctx: 131072, steps: 20, messages: 1, taille: 60000 });
  for (const x of [a, b, c, d]) assert.strictEqual(x.erreurs, 0, 'message en erreur');
  // c : contexte irréaliste (l'app impose 32k), les consignes en prennent déjà la moitié ; seule l'absence d'erreur compte
  for (const x of [a, b, d]) assert.ok(x.resumes <= Math.ceil(x.appels / 4), 'résumés en série');

  // Arguments d'outil : fin oubliée → complétée ; valeur coupée, limite atteinte ou argument obligatoire absent → refus
  const { parseArgs, fixImages } = require('../llama.js')._test;
  assert.deepStrictEqual(parseArgs('{"prompt":"A cute bunny"', ['prompt']), { prompt: 'A cute bunny' });
  assert.deepStrictEqual(parseArgs('{"a":{"b":[1,2', []), { a: { b: [1, 2] } });
  assert.deepStrictEqual(parseArgs('', []), {});
  for (const [s, req, cut] of [['{"command":"Remove-Item C:\\\\x', ['command']], ['{"file_path":"a.txt"', ['file_path', 'content']], ['{"command":"dir"', ['command'], true], ['pas du json', []]])
    assert.deepStrictEqual(parseArgs(s, req, cut), { brut: s });

  // Images : PNG gardé tel quel, AVIF converti, image abîmée remplacée par un texte
  const png = 'iVBORw0KGgoAAAA', avif = 'AAAAHGZ0eXBhdmlm', bad = 'AAAA';
  const [msg] = await fixImages([{ content: 'x', images: [png, avif, bad] }], async (b) => { if (b === avif) return 'iVBORw0KGgoCONV'; throw new Error('abîmée'); });
  assert.deepStrictEqual(msg.images, [png, 'iVBORw0KGgoCONV']); assert.match(msg.content, /image illisible/);
  console.log('conversation.test.js : tous les tests passent');
})().catch(e => { console.error(e.message); process.exit(1); });
