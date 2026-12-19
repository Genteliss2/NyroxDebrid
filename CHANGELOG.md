# Changelog

All notable changes to NyroxDebrid. Versions follow `major.minor.patch`: patch = fixes, minor = new features.

## [2.5.6] — 2026-12-19
### Fixed
- First launch of a model: when it slightly overflowed the graphics cards, the context was reduced one step at a time,
  with a full reload for each step. The right size is now computed from the measured overflow (one reload), and a model
  that cannot fit anyway is no longer reloaded at all (remembered for the next launches).

## [2.5.5] — 2026-12-19
### Changed
- Generation settings (temperature, top_p, top_k, min_p) adapted to each model, taken from the source: the model file,
  the parameters of an Ollama-format model, or the official `generation_config.json` of the original model on Hugging Face
  (read once, then cached). Without any recommendation, a sensible value for thinking models (0.6) replaces llama.cpp's
  generic one (0.8).

## [2.5.4] — 2026-12-19
### Fixed
- Accented characters could be corrupted ("�") when they fell between two pieces of the engine's stream, in answers and
  in tool arguments (file paths…). The stream is now decoded correctly.
- A tool call with unreadable arguments (invalid JSON) was still run with garbage input; the AI now gets a clear error
  and redoes the call.
- When a model thought without answering, the answer was asked for without its reasoning (answering blind); the
  reasoning is now given back for that answer.
- Deep / expert thinking levels no longer force a low temperature on models that ship their own recommended settings
  (a low temperature degrades the reasoning of models tuned otherwise); the fallback only applies when there are none.

## [2.5.3] — 2026-12-19
### Fixed
- Reliability with thinking models (Qwen…): their reasoning was dropped between two tool calls, so they lost track of the
  task and could believe something was done when it wasn't. The reasoning of the current task is now sent back to the
  model (older turns are still left out to save context).
- N-gram speculative decoding is no longer enabled for models split between the graphics cards and RAM: suspected of
  hurting answer quality, it will only come back after a side-by-side comparison.

## [2.5.2] — 2026-12-19
### Changed
- Memory is no longer recalled automatically: the AI reads it only when it asks to (`memoire_chercher`), and you accept
  each lookup. Notes unrelated to the request no longer show up in answers.
### Fixed
- Slow replies: the AI instructions changed with every message (recalled memories), forcing the engine to re-read the
  whole conversation each time. They now stay the same, so the conversation already read is reused.

## [2.5.1] — 2026-12-19
### Changed
- Generated images and screenshots are kept in the session (in the app's own files) and shown again when the session
  is reopened; a small download button saves them wherever you choose.
- Live PC/iPhone sync, now complete: changing the AI, the permission mode or answering a permission on one screen
  applies to every screen showing the session; a screen joining a session gets its AI, its commands and any pending
  permission request; a session started on one screen is followed live by the others that show it.
- Check for updates: a clear message when the installed version is newer than the latest published release.

## [2.5.0] — 2026-12-19
### Added
- **Live sync between the PC and the iPhone companion**: a session open on several screens shares one AI engine, so
  messages, thinking and replies appear live on every screen; new and deleted sessions update everywhere at once.
- **Screenshot tool for the AI** (`capture_ecran`): the whole screen, one window (by its title), an area, or the list of
  open windows and screens. The screenshot is shown in the chat (not saved), and the AI looks at it to do what you asked.
- Image generation: an animated blurred preview while the image is being created.
### Changed
- Generated images are shown in the chat and **no longer saved on the PC**: a **Save** button lets you keep them.
- Recommended model: always a **MoE** model suited to the hardware, favouring prompt reading speed — the largest one
  that fits entirely in the graphics memory, otherwise a light MoE whose experts go to RAM.
- Image generation auto-optimization: work spread over the graphics cards of the PC (drawing model on the largest card,
  or on two if it is too small; text encoder on a second card or the processor), 1 GB of graphics memory always kept
  free so Windows doesn't freeze, lighter settings on small cards.

## [2.4.3] — 2026-12-19
### Changed
- The AI no longer receives any information about the device you write from (PC or iPhone): it works as if you were at the PC.
- Saving "on the desktop": the AI is given the exact desktop folder, and a new file aimed at a guessed desktop path
  (for example `Desktop` instead of a OneDrive-redirected desktop) is saved to the real desktop.
- Performance window refreshes about three times faster.
- Requirements: the graphics driver card is now a simple message (no links to vendor sites).
### Fixed
- iPhone companion: the AI model menu was hidden behind the conversation.
- Opening the model library from Requirements could show an empty list.
- Tools window flickered during downloads (progress is now updated in place).

## [2.4.2] — 2026-12-19
### Added
- **Requirements** button (next to Tools): what the installer can't include, with its live status — AI engine, AI model,
  graphics card driver, Tailscale for the iPhone companion (including whether the iPhone is online), image tools.
### Changed
- iPhone companion: an **owner** device now sees and uses exactly the same sessions, history and folders as the PC
  (no separate space); changes sync both ways. Only guests (still disabled) will get their own sessions.
- Clearer iPhone companion window: the Tailscale app is needed on the iPhone too, signed in to the same account and turned on.
### Fixed
- The guest role and address selectors were still visible in the pairing screen (guest mode is in development).

## [2.4.1] — 2026-12-18
(2.4.0 was an internal build and was not published.)
### Added
- **Tools** button (top of the sidebar): optional free tools downloaded on request, never included in the installer.
  First tools: image generation with **FLUX.1 schnell** (Apache 2.0) and **Stable Diffusion XL** (OpenRAIL++-M), run by
  stable-diffusion.cpp (Vulkan). The AI's image tool is offered only once an image tool is installed.
- **Check for updates** button (next to the Settings gear): compares the app version with the latest GitHub release,
  downloads the new installer if you accept (SHA-256 checksum verified), then opens it.
- First-launch message explaining that the first load of each model takes a few minutes (auto-optimization).
- `tests/securite.test.js`: automated safety checks.
### Changed
- The installer is now in **English only**; a new install starts with the English interface and English AI instructions.
- More of the interface translated (performance panel, model button, library tags, step counter, session titles).
### Fixed
- New installs created French settings and French AI instructions (English is the default).
- The AI was offered an image tool that wasn't installed (FLUX.1-dev via Python).
### Removed
- Dead code left over from the Ollama engine (used before 2.0): `fetch-ollama.js`, old server cleanup, unused
  checks and messages. The "Originals" library still uses Ollama's public catalog, and older Ollama-format models on disk
  are still read.
### Security
- System folder protection now follows **symbolic links and junctions** (a junction to `C:\Windows` was not protected).
- Commands that can't be analyzed (encoded, assembled, `Invoke-Expression`, relaunched in another shell) always require
  approval, even in "Unrestricted" mode.
- IPC requests are accepted only from the app's own page; the window renderer now runs in Electron's **sandbox**.
- iPhone companion: now **HTTPS only, through Tailscale** (`tailscale serve`, real certificate, end-to-end encrypted);
  the app only listens on the PC itself, the plain-HTTP "Same Wi-Fi" mode is removed. A window explains what is needed
  (free Tailscale account, HTTPS certificates enabled) when the companion is turned on. **Guest sharing disabled**
  server-side (owner devices only), the device key no longer appears in URLs (HttpOnly + Secure cookie), cookie parsing fixed. Guests can never use a permission mode or rule that skips confirmations.

## [2.3.0] — 2026-12-18
### Added
- English interface by default, with a **Language / Langue** setting (English, Français). Existing installs stay in French.
### Changed
- Smarter auto-optimizer, the same rules for every model: the engine's RAM limit adjusts every 10 seconds to the
  memory actually free, instead of being frozen at load time; the "spills to SSD" decision is re-evaluated at each load.
- License, legal notices and developer guide in English.

## [2.2.2] — 2026-12-18
- First public release: local AI app for Windows (llama.cpp engine, CUDA and Vulkan), GGUF model library,
  automatic hardware tuning, conversation memory, document and image reading, AI tools with permission requests.
