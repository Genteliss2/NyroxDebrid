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
- Web search by the AI (DuckDuckGo), built-in terminal, 7 themes, Discord Rich Presence (off by default).

## Installation
Download `NyroxDebrid-Setup-<version>.exe` from the [Releases](https://github.com/Genteliss2/NyroxDebrid/releases) page and run it.

> ℹ️ **Windows "unknown publisher" warning**: the installer is not digitally signed, because a code-signing
> certificate costs around $200 per year, which isn't possible for software given away for free. Windows
> SmartScreen (or an antivirus) may therefore show a warning: it's a false positive caused by the missing
> signature, not a virus. Click "More info", then "Run anyway". The full source code is available here for review.

## Recommended setup
- Windows 10 or 11, 64-bit.
- NVIDIA graphics card (CUDA) recommended; other cards use Vulkan.
- Enough memory (GPU + RAM) for the model you choose.

## Build from source
```
npm install
npm start          # run in development mode
npm run setup      # build the Windows installer
```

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
