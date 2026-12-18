// Mémoire persistante de NyroxDebrid : des notes courtes que l'IA propose (l'utilisateur valide chacune),
// relues d'une session à l'autre. Trois mécanismes la rendent utile sans encombrer la conversation :
//  - le « socle » (erreurs à ne pas refaire + préférences) est donné à l'IA au début de chaque échange ;
//  - les notes de projets / savoirs sont rappelées automatiquement quand la demande en cours leur ressemble ;
//  - l'IA peut chercher, compléter (remplace) ou retirer une note ; les doublons sont détectés avant d'ennuyer l'utilisateur.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TYPES = {
  erreur: 'Erreurs à ne pas refaire',
  preference: "Préférences de l'utilisateur",
  projet: 'Projets et programmes',
  savoir: 'Savoirs utiles',
};
const CORE = ['erreur', 'preference'];
const MAX_NOTES = 120;
const MAX_LEN = 5000; // caractères par note (saisie, validation et stockage)
const CORE_BUDGET = 3500;   // caractères du socle donné à chaque échange
const RECALL_MIN = 2.4;     // score minimal pour qu'une note soit rappelée automatiquement

const STOP = new Set(('les des une est sont pour par sur dans avec cette ces qui que quoi quand comme mais plus pas tout tous toute ' +
  'faire fait fais peux peut veux veut dois doit etre avoir elle ils nous vous leur leurs mon mes ton tes son ses notre votre ' +
  'aussi alors donc bien tres trop encore deja juste meme chose truc stp merci oui non ici voila cela ceci celui celle').split(' '));

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// mots significatifs, ramenés à une racine grossière (pluriels, conjugaisons courantes) pour rapprocher « fichiers » et « fichier »
function tokens(s) {
  const out = new Set();
  for (let w of norm(s).split(/[^a-z0-9]+/)) {
    if (w.length < 3 || STOP.has(w)) continue;
    w = w.replace(/(ements|ement|ations|ation|ees|ee|es|s|x)$/, '');
    if (w.length >= 3) out.add(w.slice(0, 7));
  }
  return out;
}
const words = (n) => tokens(`${n.sujet || ''} ${n.texte}`);

class Memoire {
  constructor(file) { this.file = file; this.data = null; }
  load() {
    if (this.data) return this.data;
    try { this.data = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { this.data = {}; }
    if (!Array.isArray(this.data.notes)) this.data.notes = [];
    return this.data;
  }
  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file); // écriture atomique : jamais de fichier à moitié écrit
  }
  list() { return this.load().notes; }
  get(id) { return this.list().find(n => n.id === id); }

  // Vérifie une note proposée par l'IA avant de déranger l'utilisateur. Renvoie un message d'erreur pour l'IA, ou null.
  check(i) {
    const type = String(i.type || ''), texte = String(i.texte || '').trim();
    if (!TYPES[type]) return `Type inconnu : « ${type} ». Types possibles : ${Object.keys(TYPES).join(', ')}.`;
    if (texte.length < 8) return 'Note trop courte : écris une phrase complète et utile.';
    if (texte.length > MAX_LEN) return `Note trop longue (${texte.length} caractères, ${MAX_LEN} au maximum) : garde l'essentiel.`;
    if (/(mot de passe|password|passwd|\bpin\b|iban|carte bancaire|seed|phrase de recuperation|cle privee|private key)/i.test(norm(texte)))
      return 'Cette note ressemble à une information secrète (mot de passe, code, clé…) : elle ne doit pas être enregistrée dans la mémoire.';
    if (i.remplace) {
      if (!this.get(i.remplace)) return `Aucune note avec l'identifiant « ${i.remplace} » : utilise memoire_chercher pour retrouver le bon.`;
      return null;
    }
    const dup = this.similar(texte, i.sujet);
    if (dup) return `Une note très proche existe déjà (id ${dup.id}, ${dup.type}) : « ${dup.texte} ». ` +
      `Si c'est la même idée, ne crée pas de doublon : rappelle memoire_noter avec remplace: "${dup.id}" et un texte qui fusionne les deux. Sinon, reformule pour que la différence soit claire.`;
    if (this.list().length >= MAX_NOTES) return `Mémoire pleine (${MAX_NOTES} notes) : fusionne des notes proches (remplace) ou propose d'en oublier une dépassée (memoire_oublier) avant d'en ajouter.`;
    return null;
  }
  similar(texte, sujet) {
    const a = tokens(`${sujet || ''} ${texte}`);
    let best = null, bs = 0;
    for (const n of this.list()) {
      const b = words(n);
      let inter = 0; for (const t of a) if (b.has(t)) inter++;
      const j = inter / (a.size + b.size - inter || 1);
      if (j > bs) { bs = j; best = n; }
    }
    return bs >= 0.55 ? best : null;
  }
  // Ajoute ou met à jour (remplace) une note validée par l'utilisateur
  put(i, source) {
    const d = this.load(), now = new Date().toISOString();
    const fields = { type: i.type, texte: String(i.texte).trim().slice(0, MAX_LEN), sujet: String(i.sujet || '').trim().slice(0, 60) };
    let n = i.remplace && this.get(i.remplace);
    if (n) Object.assign(n, fields, { maj: now });
    else { n = { id: crypto.randomBytes(3).toString('hex'), ...fields, cree: now, maj: now, utilisations: 0, source: source || null }; d.notes.push(n); }
    this.save();
    return n;
  }
  remove(id) {
    const d = this.load(), n = this.get(id);
    if (!n) return null;
    d.notes = d.notes.filter(x => x.id !== id);
    this.save();
    return n;
  }
  touch(notes) {
    if (!notes.length) return;
    const now = new Date().toISOString();
    for (const n of notes) { n.utilisations = (n.utilisations || 0) + 1; n.vu = now; }
    try { this.save(); } catch {}
  }

  // Classement par pertinence (pondération façon BM25 simplifiée : un mot rare compte plus qu'un mot fréquent)
  rank(query, notes = this.list()) {
    const q = tokens(query);
    if (!q.size || !notes.length) return [];
    const all = this.list(), df = new Map();
    const bags = new Map(all.map(n => [n.id, words(n)]));
    for (const b of bags.values()) for (const t of b) df.set(t, (df.get(t) || 0) + 1);
    const N = all.length;
    const out = [];
    for (const n of notes) {
      const b = bags.get(n.id) || words(n);
      let s = 0, hits = 0;
      for (const t of q) if (b.has(t)) { hits++; s += Math.log(1 + (N - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5)); }
      if (n.sujet && norm(query).includes(norm(n.sujet))) s += 2.5; // le sujet est cité tel quel dans la demande
      if (hits) out.push({ n, s: s * (hits > 1 ? 1.15 : 1) });
    }
    return out.sort((a, b) => b.s - a.s);
  }
  search(query, max = 8) {
    const r = this.rank(query).slice(0, max).map(x => x.n);
    this.touch(r);
    return r;
  }
  // Notes de projets / savoirs à rappeler pour la demande en cours (hors socle, hors notes déjà rappelées)
  recall(query, exclude, max = 4) {
    const pool = this.list().filter(n => !CORE.includes(n.type) && !exclude.has(n.id));
    const r = this.rank(query, pool).filter(x => x.s >= RECALL_MIN).slice(0, max).map(x => x.n);
    this.touch(r);
    return r;
  }

  // Bloc ajouté aux instructions de l'IA à chaque échange
  prompt(recalled, canWrite) {
    const notes = this.list();
    const line = (n) => `- [${n.id}] ${n.sujet ? n.sujet + ' : ' : ''}${n.texte}`;
    const parts = ['', '', '# Mémoire de NyroxDebrid (persistante d\'une session à l\'autre)'];
    let budget = CORE_BUDGET;
    for (const t of CORE) {
      const list = notes.filter(n => n.type === t).sort((a, b) => (b.utilisations || 0) - (a.utilisations || 0) || String(b.maj).localeCompare(String(a.maj)));
      if (!list.length) continue;
      parts.push(`## ${TYPES[t]}`);
      for (const n of list) { const l = line(n); if (budget - l.length < 0) { parts.push('- (… d\'autres notes : utilise memoire_chercher)'); break; } budget -= l.length; parts.push(l); }
    }
    const subjects = new Map();
    for (const n of notes) if (!CORE.includes(n.type)) { const k = n.sujet || TYPES[n.type]; subjects.set(k, (subjects.get(k) || 0) + 1); }
    if (subjects.size) parts.push(`Autres notes disponibles (memoire_chercher pour les lire) : ${[...subjects].map(([k, c]) => `${k} (${c})`).join(', ')}.`);
    if (!notes.length) parts.push('La mémoire est vide pour l\'instant.');
    if (recalled.length) { parts.push('## Souvenirs liés à la demande en cours'); for (const n of recalled) parts.push(line(n)); }
    parts.push('', 'Comment utiliser ta mémoire :',
      '- Avant de travailler sur un projet ou un programme, cherche ce que tu en sais déjà avec memoire_chercher.',
      '- Applique les « erreurs à ne pas refaire » : elles viennent de tes propres erreurs passées.');
    if (canWrite) parts.push(
      '- Quand l\'utilisateur te corrige, ou quand tu fais une erreur puis la répares, propose une note « erreur » avec memoire_noter :',
      '  ce qui s\'est mal passé et comment bien faire la prochaine fois, en une ou deux phrases.',
      '- Quand il exprime une préférence durable (façon de travailler, de répondre), propose une note « preference ».',
      '- Quand tu apprends une info durable sur un projet (dossier, commande de lancement, particularité), propose une note « projet » avec un sujet court (le nom du projet).',
      '- Une note = une idée, courte, utile dans plusieurs semaines. Ne note jamais un secret (mot de passe, code, clé), ni un détail qui ne sert qu\'aujourd\'hui, ni ce qui est déjà dans IA.ma.',
      '- Si une note est fausse ou dépassée, corrige-la (memoire_noter avec remplace) ou propose de l\'oublier (memoire_oublier).',
      '- L\'utilisateur valide chaque note : s\'il refuse, n\'insiste pas.');
    return parts.join('\n');
  }
}

module.exports = { Memoire, TYPES, tokens, MAX_NOTES, MAX_LEN };
