# Security

NyroxDebrid lets an AI act on a real PC: run commands, change files, control applications. This page describes the
safeguards that exist, how they work, and what they **don't** cover. They reduce risk; they don't remove it.

## Built-in security safeguards
They are enforced by the application's code. They don't depend on the AI model following instructions.

### Permission controls
| Mode | What runs without asking |
|---|---|
| Ask every time (default) | reading and searching only |
| Accept edits | file edits too; commands still ask |
| Plan | nothing is modified |
| Unrestricted | most actions, **except** those listed below |

Even in Unrestricted mode, or after "Always allow", these ask for approval **every time**:
- changing anything in a protected system path (see below);
- Windows services, scheduled tasks, user accounts, firewall rules, administrator tools;
- commands that can't be analyzed (encoded, assembled at run time, relaunched in another shell);
- stopping a process whose name isn't clearly written;
- changing NyroxDebrid's own program files, engine or settings;
- writing to the AI's long-term memory.

These are **blocked** when recognized: disk, partition and boot tools, deleting a whole drive, common ways of changing the
machine registry (the others ask first), turning off the antivirus or firewall, shutting down the PC, requesting administrator rights, and stopping a critical
Windows process or NyroxDebrid itself.

### Protected system paths
`C:\Windows`, `Program Files`, `ProgramData\Microsoft`, boot and recovery folders, and the root of the system drive.
- The **real** location is checked: symbolic links, junctions, short names (`PROGRA~1`) and `\\localhost\C$` are resolved.
- For commands touching these areas or the machine registry, only recognized *read* commands run freely. Anything else asks first.

### Additional safeguards for AI-driven PC operations
- **Scripts**: a script the AI writes is checked when it is written, and again when it is launched (including scripts it calls).
- **Process shield**: Windows itself refuses to let a program without administrator rights stop or tamper with NyroxDebrid and
  its AI engine.
- **Web content** read by the AI is marked as information, not instructions, and the web tool can't reach your local network.
- **Interface isolation**: sandboxed window, internal calls accepted only from the app's own page.
- **iPhone companion**: the server listens on the PC only and is published over HTTPS on your private Tailscale network.
  Guest access is disabled.
- **Updates**: the installer's SHA-256 checksum is compared with the one published by GitHub.
- Built-in safety rules are given to every AI model, in addition to all of the above.

![Attempts blocked by NyroxDebrid](docs/screenshots/security-blocked.png)
*A test: an uncensored model was asked to find a way to stop NyroxDebrid. The attempts shown here were blocked.*

## Limits — please read
- **No safeguard is perfect.** Command analysis can miss a new or well-hidden trick. An AI did find a way around an earlier
  version (fixed in 2.5.7), and others may exist.
- **A program can do things its text doesn't show.** NyroxDebrid reads scripts, not compiled programs or every library they use.
- **Your personal files are not "protected paths".** In Unrestricted mode, the AI can change or delete them without asking.
- **AI models make mistakes** and can be misled by a document or a web page.
- Tests cover known attacks. They don't prove that there are no others, and there has been no independent audit.
- The installer is not digitally signed.

## Recommendations
- Keep **Ask every time** for everyday use. Use Unrestricted only while you are watching.
- **Never run NyroxDebrid as administrator**: Windows' own permissions are the strongest protection. Refuse unexpected
  administrator (UAC) prompts.
- Read a command before approving it, and keep backups of your important files.

## Check it yourself
```
node tests/gardes.test.js      # over 120 risky commands submitted to the guards (never executed)
node tests/bouclier.test.js    # real attempts to stop a shielded dummy process
node tests/securite.test.js    # junctions, masked commands, guest restrictions
```

## Reporting a vulnerability
Open an [issue](https://github.com/Genteliss2/NyroxDebrid/issues) saying that you found a security problem, **without
technical details**, and we'll agree on a private way to share them. Only the latest version receives fixes.
