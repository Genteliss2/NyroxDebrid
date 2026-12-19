# NyroxDebrid

A Windows app to run **AI models locally**, right on your own computer.
NyroxDebrid works with **"abliterated"** and **"uncensored"** models.

> ⚠️ **Vibe-coded project**: the code was written with the help of an AI, then reviewed and checked by a
> human. It may still contain bugs or issues. Keep backups of your important data.

> 🌐 **Language**: the interface is in **English** by default, and also available in **French**
> (Settings → "Language / Langue").

## Features
- Chat with AI models running on your PC ([llama.cpp](https://github.com/ggml-org/llama.cpp) engine, CUDA or Vulkan).
- GGUF model library (Hugging Face): search, download, rename, move, delete.
- Automatic tuning for your hardware: split across several graphics cards and system RAM.
- Conversation memory with automatic summaries when the context fills up.
- Reads documents (PDF, etc.) and images (vision models).
- AI tools on your computer, with permission requests and safety guards.
- **Tools** button: optional free tools downloaded on request, e.g. **image generation** with FLUX.1 schnell or
  Stable Diffusion XL ([stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp) engine) — no account needed.
- **iPhone companion**: use NyroxDebrid from your iPhone over HTTPS through [Tailscale](https://tailscale.com) (free for
  personal use; Tailscale installed and signed in on the PC and the iPhone, "HTTPS Certificates" enabled in its console).
- Web search by the AI (DuckDuckGo), built-in terminal, 7 themes, Discord Rich Presence (off by default).

## Screenshots
| Home | Model library (abliterated / uncensored) |
|---|---|
| ![Home](docs/screenshots/welcome.png) | ![Model library](docs/screenshots/library-abliterated.png) |
| **Tools (image generation)** | **Settings** |
| ![Tools](docs/screenshots/tools.png) | ![Settings](docs/screenshots/settings.png) |

## Install
1. Download `NyroxDebrid-Setup-<version>.exe` from the [Releases](https://github.com/Genteliss2/NyroxDebrid/releases) page.
2. Run it, accept the license and choose the installation folder (no administrator rights needed).
3. On first launch, open the **AI** menu → **Model library** and install a model (see *Hardware* below to pick a size).
4. The first time each model loads, NyroxDebrid measures the fastest settings for your PC: this takes a few
   minutes, only once per model.

> ℹ️ **Windows "unknown publisher" warning**: the installer is not digitally signed, because a code-signing
> certificate costs around $200 per year, which isn't possible for software given away for free. Windows
> SmartScreen (or an antivirus) may therefore show a warning: it's a false positive caused by the missing
> signature, not a virus. Click "More info", then "Run anyway". The full source code is available here for review.

## Update
- In the app: click the **Check for updates** button (next to the Settings gear, bottom left). If a new version is
  available, accept: the installer is downloaded from this page (its SHA-256 checksum is verified), then opens.
- Or download the new `NyroxDebrid-Setup-<version>.exe` from the Releases page and run it: it detects the installed
  version and offers **Update**.
- Your settings, conversations, AI models and tools are kept.

## Uninstall
- Windows **Settings → Apps → Installed apps → NyroxDebrid → Uninstall** (or run the installer and choose **Uninstall**).
- You'll be asked whether to also delete your data and the downloaded models and tools. Choose **No** to keep them
  for a future reinstall. They are stored in:
  - `%APPDATA%\NyroxDebrid` — settings, conversations, AI instructions (IA.ma), memory;
  - `%LOCALAPPDATA%\NyroxDebrid` — downloaded AI models, the llama.cpp engine and the optional tools.

## Hardware
- **Required**: Windows 10 or 11, 64-bit, a 64-bit processor (AVX2 recommended), 16 GB of RAM or more recommended.
- **Graphics card**: NVIDIA (CUDA) recommended — RTX 50 series supported; AMD and Intel cards run through Vulkan.
  Without a suitable card, models run on the processor (much slower).
- **Disk space**: the size of the models you install (2 to 50 GB each), plus up to 10 GB per image tool.
- **Which model size?** NyroxDebrid fills the graphics card(s) first, then system RAM (slower). As a guide, for
  models in Q4 quantization:

| Model size | File size | Runs well with |
|---|---|---|
| 2–4B | 2–3 GB | any 4 GB graphics card, or the processor |
| 7–9B | 5–6 GB | 8 GB graphics card |
| 12–14B | 8–9 GB | 12 GB graphics card |
| 27–35B (MoE "A3B" models are much faster) | 17–20 GB | 16–24 GB graphics card, or 12 GB + 32 GB RAM |
| 70–80B MoE | 45–50 GB | two graphics cards + 32 GB RAM or more |

- **Image tools** (FLUX.1 schnell, Stable Diffusion XL): 8 GB of video memory or more recommended.
- *Example measured by the author*: RTX 5070 12 GB + RTX 3060 Ti 8 GB + 32 GB RAM → Ornith-1.5-35B-A3B Q4 about
  57 tokens/s, Qwen3-Next-80B-A3B Q4 about 26 tokens/s.

## Dependencies
- **Included in the installer**: [Electron](https://www.electronjs.org) (MIT), [llama.cpp](https://github.com/ggml-org/llama.cpp)
  (MIT, CUDA and Vulkan builds) with NVIDIA's redistributable CUDA libraries, and the JavaScript libraries listed in
  [MENTIONS-LEGALES.txt](MENTIONS-LEGALES.txt) (marked, DOMPurify, highlight.js, xterm.js, pdf.js, node-pty…).
- **Downloaded only if you ask**: AI models (Hugging Face), image tools from the **Tools** button
  ([stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp), FLUX.1 schnell, Stable Diffusion XL).
- No account, no telemetry, no cloud AI service.

## Build from source
Requirements: Windows 10/11 64-bit, [Node.js](https://nodejs.org) 20 or later (npm included), Git.
```
npm install        # installs Electron and the libraries listed in package.json
npm start          # runs the app in development mode
npm run setup      # builds the Windows installer into ..\installateur\
node tests/securite.test.js   # safety checks (junctions, masked commands, guest restrictions)
```
- `npm run setup` regenerates `MENTIONS-LEGALES.txt`, builds the app, then the installer. If llama.cpp builds are
  present in `..\cache-construction\llama-cuda` / `llama-vulkan`, they are embedded; otherwise the app downloads
  llama.cpp on first launch.
- `scripts/make_icon.py` (optional, needs Python and Pillow) regenerates the app icons.

## Data and privacy
Your conversations, documents and images stay on your computer. NyroxDebrid collects no data.
The only Internet connections are listed in [MENTIONS-LEGALES.txt](MENTIONS-LEGALES.txt).

## Responsibility
NyroxDebrid does not ship any AI model. **The user is solely responsible** for the models they install,
for complying with their licenses, for how they use the software and the content it generates, and for
complying with the laws of their country.

## License
[PolyForm Noncommercial 1.0.0](LICENSE.txt): free to use, modify and share for any **noncommercial**
purpose. Any commercial use is forbidden without the author's written permission.

Copyright (c) 2026 Genteliss2
