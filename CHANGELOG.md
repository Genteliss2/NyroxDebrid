# Changelog

All notable changes to NyroxDebrid. Versions follow `major.minor.patch`: patch = fixes, minor = new features.

## [2.5.10] — 2026-12-22
### Fixed
- The download progress bar in the conversation now shows up for downloads made by the AI, whatever the method:
  PowerShell (Invoke-WebRequest, BITS, WebClient), curl or wget with any options, winget, pip, git clone, or a web browser
  opened by the AI. Instead of guessing the destination from the command, NyroxDebrid follows the files that actually grow
  (working folder, Downloads, Desktop and any folder named in the command, with $env:, %VAR% and $HOME understood).
- Downloads that keep going after the command ends (background job, Start-Process, browser) are followed to the real end
  (".crdownload" and ".part" files are recognized) instead of being shown as finished right away.
- No more empty progress bar for small web requests.

## [2.5.9] — 2026-12-21
### Added
- Click a generated image or a screenshot in the conversation to enlarge it (Enter also works).
### Changed
- Image generation: the lava lamp now uses the colors of the current theme (and follows a theme change live), its space
  opens smoothly instead of popping up, and its edges melt lightly into the conversation. The finished image keeps its
  normal edges.

## [2.5.7] — 2026-12-21
### Fixed
- Automatic conversation summaries no longer run over and over. In a simulated session with large files (32k context),
  28 summaries for 16 AI calls went down to 4, and tokens re-read for summaries from about 269,000 to 8,500. The current
  request is kept word for word, and a single tool result can no longer fill more than about a fifth of the context.
- Generated images and screenshots disappeared when a session was reopened (they were saved, but removed from the display
  before being decoded). They are shown again, including in existing sessions.
- "Failed to load image or audio file": a file that isn't a real image (a web page saved as .jpg, a cut download) blocked
  the whole conversation. It is now replaced by a note for the AI; formats the engine can't read are converted to PNG.
- Tool calls with a missing closing brace (for example image generation: "invalid JSON") are completed when every value is
  whole and all required arguments are present. Cut values are still refused, so a truncated command or file is never used.
### Changed
- Image generation: a random lava lamp in the theme's colors while the image is being made, then a real, slower crossfade
  into the image (the loading view used to be erased first, so the image seemed to pop up).
### Security
- Safety guards reversed: as soon as a command touches a system area (Windows, Program Files, machine registry, drive root),
  only recognized read commands run freely; everything else requires approval, even in "Unrestricted" mode. Before, a list of
  dangerous verbs was used, and 53 of 79 attack commands got through. Services, scheduled tasks, accounts, firewall and
  administrator rights always require approval too, and so does changing NyroxDebrid's own program files.
- Windows-level shield: NyroxDebrid and its engine can no longer be stopped, suspended or modified by a program without
  administrator rights, whatever the method (command, script, other program). Task Manager still can.
- The AI's Write/Edit tools could write anywhere in NyroxDebrid's data folder without approval, including the app's settings.
  Now only its instructions file (IA.ma) and its session folders; settings and engine files always require approval.
- The AI can no longer write a script or program that would stop NyroxDebrid or bypass its protections (Write and Edit), and
  scripts launched by other scripts are checked too.
- Built-in safety rules given to every AI, short and in English, so there is less text to read at the start of a session.
- Scripts run by the AI (.ps1, .bat, .py, .js…) are read and checked before running.
- The AI could still stop NyroxDebrid, its engine or a critical Windows process in roundabout ways (piping `Get-Process`
  into `Stop-Process`, process number, `.Kill()`, `wmic`, `--quit`). These are now blocked in every mode. Stopping a process
  whose name isn't clearly written (number, variable, filter, wildcard) always requires approval.
### Added
- `tests/bouclier.test.js`: real attempts to stop a shielded dummy process.
- `tests/gardes.test.js`: more than 120 attack commands checked against the guards (never executed).
- `tests/conversation.test.js`: summaries, tool arguments and images, with a fake AI engine.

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
