// Génère MENTIONS-LEGALES.txt : non-affiliation, composants tiers et texte complet de leurs licences.
// À relancer si une dépendance change (lancé automatiquement par « npm run setup »).
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const read = (p) => { try { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n').trim(); } catch { return null; } };
function licenseText(dir) {
  for (const n of fs.readdirSync(dir)) if (/^(licen[cs]e|copying)(\.(md|txt))?$/i.test(n)) return read(path.join(dir, n));
  return null;
}
const MIT = (who) => `MIT License\n\nCopyright (c) ${who}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.`;

const parts = [];
parts.push(`MENTIONS LÉGALES DE NYROXDEBRID ${pkg.version}

ÉDITEUR
NyroxDebrid est un projet indépendant et non commercial publié par Genteliss2
(https://github.com/Genteliss2), sous la licence PolyForm Noncommercial 1.0.0 (voir LICENSE.txt).

NON-AFFILIATION
NyroxDebrid n'est ni affilié, ni approuvé, ni sponsorisé par les auteurs des modèles d'IA (Alibaba Cloud,
NVIDIA, Meta, Mistral AI, Google, OpenAI, Anthropic…), par Hugging Face, par le projet llama.cpp, par
Discord ni par aucun auteur des composants ci-dessous. Les marques et noms cités appartiennent à leurs
propriétaires respectifs et ne servent qu'à décrire le fonctionnement du logiciel.

PROJET CRÉÉ AVEC L'INTELLIGENCE ARTIFICIELLE
Le code de NyroxDebrid a été écrit avec l'aide d'une IA (« vibe-coding »), puis relu et vérifié par un
humain. Il peut malgré tout contenir des bugs ou des erreurs. Il est fourni « tel quel », sans garantie.

FONCTIONNEMENT ET DONNÉES
- Les modèles d'IA fonctionnent entièrement sur votre ordinateur, avec le moteur llama.cpp.
  Vos conversations, documents et images restent sur votre ordinateur.
- NyroxDebrid ne collecte aucune donnée : pas de compte, pas de statistiques, pas de publicité.
- Connexions à Internet, uniquement dans ces cas :
  · téléchargement des modèles que vous choisissez (huggingface.co, registry.ollama.ai) ;
  · recherche de mises à jour du moteur llama.cpp (api.github.com) ;
  · outils de recherche Internet de l'IA, s'ils sont utilisés : la requête est envoyée à DuckDuckGo
    et les pages demandées sont lues sur leur site ;
  · « Discord Rich Presence » (désactivé par défaut, activable dans Paramètres → Plugins) : NyroxDebrid indique au
    logiciel Discord ouvert sur votre PC le nom du modèle utilisé, qui s'affiche dans votre statut.
- Les réponses d'une IA peuvent être fausses : vérifiez les informations importantes.

MODÈLES D'IA ET RESPONSABILITÉ DE L'UTILISATEUR
NyroxDebrid ne contient aucun modèle d'IA. Les modèles sont téléchargés par l'utilisateur depuis leur
source et restent soumis à leur propre licence, consultable sur leur page. NyroxDebrid accepte les
modèles dits « abliterated » ou « uncensored » (modèles dont les refus ont été retirés par leurs auteurs).
L'utilisateur est seul responsable du choix des modèles, du respect de leur licence, de l'usage qu'il
fait du logiciel et des contenus générés, ainsi que du respect des lois de son pays.

COMPOSANTS TIERS
NyroxDebrid inclut les composants suivants, chacun sous sa propre licence (texte complet plus bas) :`);

const comps = [];
// dépendances livrées avec l'application (voir scripts/build.js)
const shipped = [...Object.keys(pkg.dependencies || {}), '@lydell/node-pty-win32-x64'];
for (const d of shipped) {
  const dir = path.join(root, 'node_modules', d);
  const pj = JSON.parse(read(path.join(dir, 'package.json')) || '{}');
  let txt = licenseText(dir);
  if (!txt && d === '@lydell/node-pty-win32-x64') txt = licenseText(path.join(root, 'node_modules', '@lydell', 'node-pty'));
  comps.push({ name: `${d} ${pj.version || ''}`.trim(), lic: pj.license || 'voir texte', url: (pj.homepage || (pj.repository && (pj.repository.url || pj.repository)) || '').toString().replace(/^git\+/, ''), txt });
}
const electronVersion = JSON.parse(read(path.join(root, 'node_modules', 'electron', 'package.json'))).version;
comps.unshift({ name: `Electron ${electronVersion} (et Chromium)`, lic: 'MIT (Electron) ; licences de Chromium dans LICENSES.chromium.html, livré avec le programme', url: 'https://www.electronjs.org', txt: read(path.join(root, 'node_modules', 'electron', 'LICENSE')) || MIT('Electron contributors') });
const cache = path.join(root, '..', 'cache-construction', 'llama-cuda');
comps.push({ name: 'llama.cpp et ggml (moteur des IA locales, versions CUDA et Vulkan, livrées avec le programme)', lic: 'MIT', url: 'https://github.com/ggml-org/llama.cpp', txt: MIT('2023-2026 The ggml authors') });
comps.push({ name: 'LLVM OpenMP (libomp.dll, livré avec llama.cpp)', lic: 'Apache-2.0 WITH LLVM-exception', url: 'https://openmp.llvm.org', txt: read(path.join(cache, 'LICENSE-LLVM-OpenMP')) });
comps.push({ name: 'NVIDIA CUDA Runtime et cuBLAS (cudart64, cublas64, cublasLt64, livrés avec la version CUDA de llama.cpp)', lic: 'NVIDIA CUDA Toolkit End User License Agreement (composants redistribuables)', url: 'https://docs.nvidia.com/cuda/eula/', txt: 'Ces bibliothèques sont la propriété de NVIDIA Corporation et sont redistribuées sans modification,\nconformément au contrat de licence du CUDA Toolkit (Attachment A, composants redistribuables) :\nhttps://docs.nvidia.com/cuda/eula/' });
for (const c of comps) parts.push(`- ${c.name} : ${c.lic}${c.url ? ` (${c.url})` : ''}`);
parts.push('\n\nTEXTE DES LICENCES\n' + '='.repeat(70));
for (const c of comps) parts.push(`\n${'-'.repeat(70)}\n${c.name}\n${'-'.repeat(70)}\n${c.txt || '(texte de licence non fourni par le paquet : voir ' + c.url + ')'}`);
fs.writeFileSync(path.join(root, 'MENTIONS-LEGALES.txt'), '﻿' + parts.join('\n') + '\n', 'utf8');
console.log('MENTIONS-LEGALES.txt :', comps.length, 'composants');
