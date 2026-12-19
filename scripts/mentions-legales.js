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
parts.push(`NYROXDEBRID ${pkg.version} — LEGAL NOTICES

PUBLISHER
NyroxDebrid is an independent, noncommercial project published by Genteliss2
(https://github.com/Genteliss2), under the PolyForm Noncommercial License 1.0.0 (see LICENSE.txt).

NON-AFFILIATION
NyroxDebrid is not affiliated with, endorsed or sponsored by the authors of AI models (Alibaba Cloud,
NVIDIA, Meta, Mistral AI, Google, OpenAI, Anthropic…), Hugging Face, the llama.cpp project, Ollama (whose public model catalog is used by the "Originals" library), Discord,
or any author of the components listed below. All trademarks and names belong to their respective
owners and are only used to describe how the software works.

A PROJECT MADE WITH ARTIFICIAL INTELLIGENCE
NyroxDebrid's code was written with the help of an AI ("vibe-coding"), then reviewed and checked by a
human. It may still contain bugs or errors. It is provided "as is", without warranty.

HOW IT WORKS AND YOUR DATA
- AI models run entirely on your computer, with the llama.cpp engine.
  Your conversations, documents and images stay on your computer.
- NyroxDebrid collects no data: no account, no analytics, no ads.
- Internet connections, only in these cases:
  · downloading the models you choose (huggingface.co, registry.ollama.ai);
  · checking for llama.cpp engine updates (api.github.com);
  · downloading the optional tools you choose with the "Tools" button (github.com, huggingface.co);
  · the iPhone companion, if you turn it on: it is published on your private Tailscale network with "tailscale serve"
    (HTTPS); traffic between your iPhone and your PC is end-to-end encrypted;
  · checking for updates, only when you click "Check for updates" (api.github.com), and downloading
    the new installer if you accept (github.com);
  · the AI's web search tools, if used: the query is sent to DuckDuckGo
    and the requested pages are read from their websites;
  · "Discord Rich Presence" (off by default, can be enabled in Settings → Plugins): NyroxDebrid tells
    the Discord app running on your PC the name of the model in use, which then appears in your status.
- AI answers can be wrong: check important information.

AI MODELS AND USER RESPONSIBILITY
NyroxDebrid does not include any AI model. Models are downloaded by the user from their source and
remain subject to their own license, available on their page. NyroxDebrid works with so-called
"abliterated" or "uncensored" models (models whose refusals were removed by their authors).
The user is solely responsible for the models they install, for complying with their licenses, for
how they use the software and the content it generates, and for complying with the laws of their country.

OPTIONAL TOOLS (downloaded only on request, never included in the installer)
Each tool is downloaded from its official source (or an official copy published under the same license),
without any account, and remains subject to its own license:
- stable-diffusion.cpp (image generation engine, Vulkan build): MIT — https://github.com/leejet/stable-diffusion.cpp
- FLUX.1 schnell (Black Forest Labs), GGUF copy by second-state: Apache 2.0 —
  https://huggingface.co/black-forest-labs/FLUX.1-schnell
- Stable Diffusion XL base 1.0 (Stability AI): CreativeML OpenRAIL++-M —
  https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0 — this license includes use-based
  restrictions (Attachment A) that the user must respect; SDXL VAE fp16 fix (madebyollin): MIT.
The user is solely responsible for the images they generate and for how they use them.

THIRD-PARTY COMPONENTS
NyroxDebrid includes the following components, each under its own license (full text below):`);

const comps = [];
// dépendances livrées avec l'application (voir scripts/build.js)
const shipped = [...Object.keys(pkg.dependencies || {}), '@lydell/node-pty-win32-x64'];
for (const d of shipped) {
  const dir = path.join(root, 'node_modules', d);
  const pj = JSON.parse(read(path.join(dir, 'package.json')) || '{}');
  let txt = licenseText(dir);
  if (!txt && d === '@lydell/node-pty-win32-x64') txt = licenseText(path.join(root, 'node_modules', '@lydell', 'node-pty'));
  comps.push({ name: `${d} ${pj.version || ''}`.trim(), lic: pj.license || 'see text', url: (pj.homepage || (pj.repository && (pj.repository.url || pj.repository)) || '').toString().replace(/^git\+/, ''), txt });
}
const electronVersion = JSON.parse(read(path.join(root, 'node_modules', 'electron', 'package.json'))).version;
comps.unshift({ name: `Electron ${electronVersion} (and Chromium)`, lic: 'MIT (Electron); Chromium licenses in LICENSES.chromium.html, shipped with the program', url: 'https://www.electronjs.org', txt: read(path.join(root, 'node_modules', 'electron', 'LICENSE')) || MIT('Electron contributors') });
const cache = path.join(root, '..', 'cache-construction', 'llama-cuda');
comps.push({ name: 'llama.cpp and ggml (local AI engine, CUDA and Vulkan builds, shipped with the program)', lic: 'MIT', url: 'https://github.com/ggml-org/llama.cpp', txt: MIT('2023-2026 The ggml authors') });
comps.push({ name: 'LLVM OpenMP (libomp.dll, shipped with llama.cpp)', lic: 'Apache-2.0 WITH LLVM-exception', url: 'https://openmp.llvm.org', txt: read(path.join(cache, 'LICENSE-LLVM-OpenMP')) });
comps.push({ name: 'NVIDIA CUDA Runtime and cuBLAS (cudart64, cublas64, cublasLt64, shipped with the CUDA build of llama.cpp)', lic: 'NVIDIA CUDA Toolkit End User License Agreement (redistributable components)', url: 'https://docs.nvidia.com/cuda/eula/', txt: 'These libraries are the property of NVIDIA Corporation and are redistributed unmodified,\nunder the CUDA Toolkit license agreement (Attachment A, redistributable components):\nhttps://docs.nvidia.com/cuda/eula/' });
for (const c of comps) parts.push(`- ${c.name} : ${c.lic}${c.url ? ` (${c.url})` : ''}`);
parts.push('\n\nLICENSE TEXTS\n' + '='.repeat(70));
for (const c of comps) parts.push(`\n${'-'.repeat(70)}\n${c.name}\n${'-'.repeat(70)}\n${c.txt || '(license text not provided by the package: see ' + c.url + ')'}`);
fs.writeFileSync(path.join(root, 'MENTIONS-LEGALES.txt'), '﻿' + parts.join('\n') + '\n', 'utf8');
console.log('MENTIONS-LEGALES.txt:', comps.length, 'components');
