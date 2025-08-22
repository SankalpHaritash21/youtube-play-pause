# Auto Pause/Resume for YouTube (MV3)

**What it does**

- When you switch away from Chrome (VS Code, another app, etc.), all YouTube videos auto-pause.
- When you return to a YouTube tab, it auto-resumes **only if it was playing before** (respects manual pauses).
- When you switch between tabs, non-active YT tabs pause so you don't get multiple audios.

**Install (Dev)**

1. Put all files in a folder, e.g. `auto-youtube-pause/`.
2. Go to `chrome://extensions`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** → select the folder.
5. Open any YouTube video; switch tabs/windows to test.

**Controls**

- Popup to enable/disable and tweak behavior.
- Options page for the same.
- Keyboard shortcut: **Ctrl+Shift+Y** (Mac: Cmd+Shift+Y) to toggle enabled.

**Notes**

- Handles YouTube `watch`, `shorts`, and `embed` pages.
- If you manually pause a video, the extension won't auto-resume it.
- If Chrome loses focus (you jump to VS Code), videos pause if the option is on.

**Packaging**

- Update `icons/` with your own PNGs.
- Bump `version` in `manifest.json` when publishing to Chrome Web Store.

Features
Automatically pauses YouTube videos when the Chrome window loses focus.
Automatically resumes YouTube videos when the Chrome window gains focus.
Ability to pause/resume the extension via a popup.
Installation
