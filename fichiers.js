// NyroxDebrid — lecture de fichiers pour les IA locales : PDF, Word, Excel, PowerPoint, CSV/texte/code, images.
// Utilisé par main.js (pièces jointes du chat) et par moteur.js (outil « lire_fichier »).
// Sans Python ni Internet : les formats Office sont des archives ZIP de fichiers XML, lues directement ;
// les PDF sont lus avec pdf.js (Mozilla). Lecture seule : aucun fichier n'est modifié.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const IMAGE_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' };
const DOC_EXTS = ['pdf', 'docx', 'xlsx', 'xlsm', 'pptx', 'csv', 'tsv', 'txt', 'md', 'json', 'xml', 'html', 'htm', 'log', 'ini', 'yaml', 'yml',
  'js', 'ts', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'sh', 'ps1', 'bat', 'cmd', 'css', 'sql', 'ma'];
const MAX_FILE = 200 * 1048576; // au-delà : refusé (lecture trop longue)

// ---------- Archives ZIP (formats Office) ----------
function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("fichier abîmé ou qui n'est pas un document Office");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let n = 0; n < count && buf.readUInt32LE(p) === 0x02014b50; n++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nlen).toString('utf8');
    entries.set(name, { method, csize, local });
    p += 46 + nlen + xlen + clen;
  }
  const data = (n) => {
    const e = entries.get(n);
    if (!e) return null;
    const start = e.local + 30 + buf.readUInt16LE(e.local + 26) + buf.readUInt16LE(e.local + 28);
    const raw = buf.slice(start, start + e.csize);
    return e.method === 8 ? zlib.inflateRawSync(raw) : raw;
  };
  return {
    names: () => [...entries.keys()],
    has: (n) => entries.has(n),
    data,
    text: (n) => { const d = data(n); return d ? d.toString('utf8') : null; },
  };
}
const unxml = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const attr = (tag, name) => { const m = new RegExp(`\\b${name}="([^"]*)"`).exec(tag); return m ? unxml(m[1]) : null; };

// ---------- Word (.docx) ----------
function wordParagraph(p) {
  const style = /<w:pStyle w:val="([^"]+)"/.exec(p);
  // tabulations et retours à la ligne transformés en morceaux de texte, puis seul le texte (<w:t>) est gardé
  const text = unxml((p.replace(/<w:tab\/>/g, '<w:t>\t</w:t>').replace(/<w:(?:br|cr)\b[^>]*\/>/g, '<w:t>\n</w:t>')
    .match(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join(''));
  if (!text.trim()) return '';
  const lvl = style && /(?:heading|titre)\s*(\d)/i.exec(style[1]);
  if (lvl) return '#'.repeat(Math.min(6, +lvl[1])) + ' ' + text.trim();
  if (style && /^(title|titre)$/i.test(style[1])) return '# ' + text.trim();
  if (/<w:numPr>/.test(p)) return '- ' + text.trim();
  return text;
}
function readDocx(buf) {
  const z = readZip(buf);
  const xml = z.text('word/document.xml');
  if (!xml) throw new Error('document Word sans contenu lisible');
  const body = (/<w:body>([\s\S]*)<\/w:body>/.exec(xml) || [, xml])[1];
  const out = [];
  // paragraphes et tableaux, dans l'ordre du document
  const re = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>/g;
  let m;
  while ((m = re.exec(body))) {
    const block = m[0];
    if (block.startsWith('<w:tbl>')) {
      const rows = (block.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || []).map(tr =>
        (tr.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(tc => (tc.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).map(wordParagraph).join(' ').replace(/\|/g, '/').trim()));
      if (rows.length) out.push(mdTable(rows));
    } else {
      const t = wordParagraph(block);
      if (t) out.push(t);
    }
  }
  return { type: 'Word', text: out.join('\n\n') };
}
function mdTable(rows) {
  const w = Math.max(...rows.map(r => r.length));
  const line = (r) => '| ' + Array.from({ length: w }, (_, i) => (r[i] || '').replace(/\n/g, ' ')).join(' | ') + ' |';
  return [line(rows[0]), '|' + ' --- |'.repeat(w), ...rows.slice(1).map(line)].join('\n');
}

// ---------- Excel (.xlsx) ----------
function colIndex(ref) { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; }
function readXlsx(buf, { feuille, maxRows = 500 } = {}) {
  const z = readZip(buf);
  const shared = [];
  const ss = z.text('xl/sharedStrings.xml');
  if (ss) for (const si of ss.match(/<si>[\s\S]*?<\/si>/g) || []) shared.push(unxml((si.match(/<t(?:\s[^>]*)?>[\s\S]*?<\/t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join('')));
  const wb = z.text('xl/workbook.xml') || '';
  const rels = z.text('xl/_rels/workbook.xml.rels') || '';
  const target = {};
  for (const r of rels.match(/<Relationship\b[^>]*>/g) || []) target[attr(r, 'Id')] = attr(r, 'Target');
  let sheets = (wb.match(/<sheet\b[^>]*>/g) || []).map(s => ({ name: attr(s, 'name'), file: 'xl/' + String(target[attr(s, 'r:id')] || '').replace(/^\/?xl\//, '') }));
  const all = sheets.map(s => s.name);
  if (feuille) {
    const f = String(feuille).toLowerCase();
    const pick = sheets.filter(s => s.name.toLowerCase() === f || String(sheets.indexOf(s) + 1) === f);
    if (!pick.length) throw new Error(`feuille « ${feuille} » introuvable (feuilles : ${all.join(', ')})`);
    sheets = pick;
  }
  const out = [`Feuilles du classeur : ${all.join(', ')}`];
  for (const s of sheets) {
    const xml = z.text(s.file);
    if (!xml) continue;
    const rows = [];
    let total = 0;
    for (const row of xml.match(/<row\b[^>]*>[\s\S]*?<\/row>|<row\b[^>]*\/>/g) || []) {
      total++;
      if (rows.length >= maxRows) continue;
      const cells = [];
      for (const c of row.match(/<c\b[^>]*(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
        const tag = /<c\b[^>]*>/.exec(c)[0], t = attr(tag, 't'), ref = attr(tag, 'r');
        const v = /<v>([\s\S]*?)<\/v>/.exec(c), is = /<is>([\s\S]*?)<\/is>/.exec(c);
        let val = '';
        if (t === 's' && v) val = shared[+v[1]] ?? '';
        else if (t === 'inlineStr' && is) val = unxml(is[1].replace(/<[^>]+>/g, ''));
        else if (t === 'b' && v) val = v[1] === '1' ? 'VRAI' : 'FAUX';
        else if (v) val = unxml(v[1]);
        cells[ref ? colIndex(ref) : cells.length] = String(val).replace(/\|/g, '/').replace(/\n/g, ' ');
      }
      if (cells.some(x => x)) rows.push(Array.from(cells, x => x || ''));
    }
    out.push(`## Feuille « ${s.name} » (${total} lignes${total > maxRows ? `, ${maxRows} premières affichées` : ''})`);
    out.push(rows.length ? mdTable(rows) : '(vide)');
  }
  return { type: 'Excel', text: out.join('\n\n') };
}

// ---------- PowerPoint (.pptx) ----------
function readPptx(buf, { pages } = {}) {
  const z = readZip(buf);
  const slides = z.names().filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +/(\d+)\.xml/.exec(a)[1] - +/(\d+)\.xml/.exec(b)[1]);
  const want = pageSet(pages, slides.length);
  const out = [];
  slides.forEach((n, i) => {
    if (want && !want.has(i + 1)) return;
    const xml = z.text(n) || '';
    const paras = (xml.match(/<a:p>[\s\S]*?<\/a:p>/g) || []).map(p => unxml((p.match(/<a:t>[\s\S]*?<\/a:t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join(''))).filter(t => t.trim());
    const notesFile = `ppt/notesSlides/notesSlide${/(\d+)\.xml/.exec(n)[1]}.xml`;
    const notes = z.has(notesFile) ? (z.text(notesFile).match(/<a:t>[\s\S]*?<\/a:t>/g) || []).map(t => unxml(t.replace(/<[^>]+>/g, ''))).join(' ').trim() : '';
    out.push(`## Diapositive ${i + 1}\n${paras.join('\n') || '(sans texte)'}${notes ? `\n_Notes : ${notes}_` : ''}`);
  });
  return { type: 'PowerPoint', text: `${slides.length} diapositives.\n\n` + out.join('\n\n') };
}

// ---------- Pages demandées (« 3 », « 2-5 », « 1,4,7-9 ») ----------
function pageSet(pages, max) {
  if (pages === undefined || pages === null || pages === '') return null;
  const set = new Set();
  for (const part of String(pages).split(/[,;\s]+/)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
    if (!m) continue;
    const a = +m[1], b = Math.min(max, +(m[2] || m[1]));
    for (let i = a; i <= b; i++) set.add(i);
  }
  return set.size ? set : null;
}

// ---------- PNG (pour les pages scannées des PDF) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(width, height, channels, pixels) {
  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) { raw[y * (stride + 1)] = 0; Buffer.from(pixels.buffer, pixels.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = channels === 4 ? 6 : channels === 3 ? 2 : 0; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
// image décodée par pdf.js → PNG (base64) ; les images 1 bit (noir et blanc) sont converties en niveaux de gris
function pdfImageToPng(img) {
  const { width, height, kind, data } = img;
  if (!width || !height || !data) return null;
  let ch, px;
  if (kind === 3) { ch = 4; px = data; }
  else if (kind === 2) { ch = 3; px = data; }
  else if (kind === 1) {
    ch = 1; px = new Uint8Array(width * height);
    const rowBytes = (width + 7) >> 3;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) px[y * width + x] = (data[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0;
  } else return null;
  // réduction (moyenne par blocs) : plus grand côté ≤ 1600 px, comme les images jointes au chat
  const f = Math.ceil(Math.max(width, height) / MAX_SIDE);
  if (f > 1) {
    const w2 = Math.floor(width / f), h2 = Math.floor(height / f), out = new Uint8Array(w2 * h2 * ch), n = f * f;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let c = 0; c < ch; c++) {
      let s = 0;
      for (let dy = 0; dy < f; dy++) { const row = ((y * f + dy) * width + x * f) * ch + c; for (let dx = 0; dx < f; dx++) s += px[row + dx * ch]; }
      out[(y * w2 + x) * ch + c] = s / n;
    }
    return encodePng(w2, h2, ch, out).toString('base64');
  }
  return encodePng(width, height, ch, px).toString('base64');
}
const MAX_SIDE = 1600;

// ---------- PDF ----------
let pdfjs = null;
async function loadPdfjs() {
  if (pdfjs) return pdfjs;
  const { pathToFileURL } = require('url');
  pdfjs = await import(pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href);
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
  return pdfjs;
}
async function readPdf(buf, { pages, maxScans = 4 } = {}) {
  const lib = await loadPdfjs();
  // décodeurs d'images des PDF scannés (JPEG 2000, JBIG2) et des couleurs : fournis par pdf.js (dossiers wasm, iccs)
  const { pathToFileURL } = require('url');
  const dir = path.dirname(require.resolve('pdfjs-dist/package.json'));
  const task = lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0,
    wasmUrl: pathToFileURL(path.join(dir, 'wasm') + path.sep).href, iccUrl: pathToFileURL(path.join(dir, 'iccs') + path.sep).href,
    cMapUrl: pathToFileURL(path.join(dir, 'cmaps') + path.sep).href, cMapPacked: true });
  const doc = await task.promise;
  try { return await readPdfDoc(lib, doc, { pages, maxScans }); } finally { task.destroy().catch?.(() => {}); }
}
async function readPdfDoc(lib, doc, { pages, maxScans }) {
  const want = pageSet(pages, doc.numPages);
  const out = [], images = [];
  let scanned = 0;
  for (let i = 1; i <= doc.numPages; i++) {
    if (want && !want.has(i)) continue;
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    let text = '';
    for (const it of tc.items) { text += it.str || ''; if (it.hasEOL) text += '\n'; else if (it.str && !/\s$/.test(it.str)) text += ' '; }
    text = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (text.replace(/\s/g, '').length >= 30) { out.push(`## Page ${i}\n${text}`); page.cleanup(); continue; }
    // page sans texte (scannée / photo) : on récupère sa plus grande image pour la faire lire par une IA qui voit
    scanned++;
    let best = null;
    if (images.length < maxScans) {
      try {
        const ops = await page.getOperatorList();
        for (let k = 0; k < ops.fnArray.length; k++) {
          const fn = ops.fnArray[k];
          let img = null;
          if (fn === lib.OPS.paintInlineImageXObject) img = ops.argsArray[k][0]; // petite image intégrée à la page
          else if (fn === lib.OPS.paintImageXObject || fn === lib.OPS.paintImageXObjectRepeat) {
            const name = ops.argsArray[k][0];
            img = await new Promise((res) => {
              const t = setTimeout(() => res(null), 8000);
              try { (String(name).startsWith('g_') ? page.commonObjs : page.objs).get(name, (v) => { clearTimeout(t); res(v); }); } catch { clearTimeout(t); res(null); }
            });
          } else continue;
          if (img && img.data && img.width * img.height > (best ? best.width * best.height : 0)) best = img;
        }
      } catch {}
    }
    const png = best && pdfImageToPng(best);
    if (png) { images.push({ mime: 'image/png', data: png, label: `page ${i} (scannée)` }); out.push(`## Page ${i}\n[page scannée : son image est jointe ou décrite ci-dessous]${text ? '\n' + text : ''}`); }
    else out.push(`## Page ${i}\n${text || '[page sans texte lisible]'}`);
    page.cleanup();
  }
  const info = `${doc.numPages} page${doc.numPages > 1 ? 's' : ''}${scanned ? `, dont ${scanned} scannée${scanned > 1 ? 's' : ''}` : ''}`;
  return { type: 'PDF', text: `${info}.\n\n${out.join('\n\n')}`, images };
}

// ---------- Texte ----------
function readText(buf) {
  if (buf.subarray(0, 8000).includes(0)) throw new Error('fichier binaire : ce format ne peut pas être lu comme du texte');
  let s;
  try { s = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { s = new TextDecoder('windows-1252').decode(buf); }
  return { type: 'texte', text: s.replace(/^﻿/, '') };
}

// ---------- Point d'entrée ----------
// Retour : { type, name, text, images: [{ mime, data (base64), label }], truncated, size }
async function lireFichier(file, { pages, feuille, maxChars = 60000 } = {}) {
  file = String(file || '').trim().replace(/^@/, '').replace(/^"(.*)"$/, '$1');
  if (!file) throw new Error('chemin du fichier manquant');
  const st = await fs.promises.stat(file).catch(() => null);
  if (!st) throw new Error(`fichier introuvable : ${file}`);
  if (st.isDirectory()) throw new Error(`« ${file} » est un dossier, pas un fichier`);
  if (st.size > MAX_FILE) throw new Error(`fichier trop gros (${Math.round(st.size / 1048576)} Mo)`);
  const ext = path.extname(file).slice(1).toLowerCase();
  const buf = await fs.promises.readFile(file);
  let r;
  if (IMAGE_MIME[ext]) r = { type: 'image', text: '', images: [{ mime: IMAGE_MIME[ext], data: buf.toString('base64'), label: path.basename(file) }] };
  else if (ext === 'pdf') r = await readPdf(buf, { pages });
  else if (ext === 'docx') r = readDocx(buf);
  else if (ext === 'xlsx' || ext === 'xlsm') r = readXlsx(buf, { feuille });
  else if (ext === 'pptx') r = readPptx(buf, { pages });
  else if (['doc', 'xls', 'ppt'].includes(ext)) throw new Error(`ancien format Office (.${ext}) non pris en charge : enregistrez-le en .${ext}x`);
  else r = readText(buf);
  r.images = r.images || [];
  r.name = path.basename(file);
  r.size = st.size;
  r.truncated = false;
  if (r.text.length > maxChars) { r.text = r.text.slice(0, maxChars); r.truncated = true; }
  return r;
}

// ---------- Description d'image par une IA locale qui voit (pour les IA qui ne voient pas) ----------
const ENGINE_URL = 'http://127.0.0.1:11436'; // moteur propre à NyroxDebrid
async function decrireImage(b64, { reader, question, timeout = 300000, engineUrl = ENGINE_URL } = {}) {
  const prompt = 'Décris cette image dans la langue du message de l’utilisateur ci-dessous (en anglais s’il n’y en a pas), de façon précise et complète, pour quelqu’un qui ne peut pas la voir : ' +
    'ce qu’elle montre, les éléments importants et leur disposition, les couleurs, et recopie mot pour mot tout texte visible ' +
    '(code, messages d’erreur, chiffres, tableaux…).' + (question ? `\nL’utilisateur l’accompagne de ce message (à prendre en compte pour savoir quoi détailler) : « ${String(question).slice(0, 500)} »` : '');
  const r = await fetch(engineUrl + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(timeout), body: JSON.stringify({
    model: reader, stream: false, think: false, keep_alive: '2m', options: { num_ctx: 8192, temperature: 0.2 },
    messages: [{ role: 'user', content: prompt, images: [b64] }],
  }) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return ((j.message && j.message.content) || '').trim();
}

module.exports = { lireFichier, decrireImage, readZip, IMAGE_MIME, DOC_EXTS };
