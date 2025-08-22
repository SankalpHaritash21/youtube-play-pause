const YT_HOST_RE = /(^|\.)youtube\.com$/i;
const DEFAULT_SETTINGS = {
  enabled: true, // master toggle
  pauseOnWindowBlur: true, // Chrome window loses focus (e.g., VS Code) -> pause all YT
  pauseOnTabSwitch: true, // Active tab not YouTube -> pause YT; back to YT -> resume-if-was-playing
};

// In-memory cache of settings for quick reads
let settings = { ...DEFAULT_SETTINGS };

// Track known YouTube video tabs (Set of tabIds)
const ytTabs = new Set();

// Helper: load settings from storage
async function loadSettings() {
  const res = await chrome.storage.local.get({ appSettings: DEFAULT_SETTINGS });
  settings = { ...DEFAULT_SETTINGS, ...(res.appSettings || {}) };
}

// Helper: save settings
async function saveSettings() {
  await chrome.storage.local.set({ appSettings: settings });
}

// Inject content script into a tab if not yet injected
async function ensureContentScript(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["contentScript.js"],
    });
  } catch (e) {
    // ignore if cannot inject (tab closed, etc.)
  }
}

// Tell a YT tab to PAUSE
function pauseTab(tabId) {
  chrome.tabs.sendMessage(tabId, { type: "PAUSE" }).catch(() => {});
}

// Tell a YT tab to RESUME if it was playing before we paused
function resumeIfWasPlaying(tabId) {
  chrome.tabs
    .sendMessage(tabId, { type: "RESUME_IF_WAS_PLAYING" })
    .catch(() => {});
}

// Determine if URL is a YouTube watch/short/clip/embed page
function isYouTubeVideoUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    if (!YT_HOST_RE.test(u.hostname)) return false;
    // watch, shorts, embed live as "video contexts"
    return (
      u.pathname.startsWith("/watch") ||
      u.pathname.startsWith("/shorts") ||
      u.pathname.startsWith("/embed/") ||
      u.searchParams.has("list") || // playlists
      true // many YT pages still host <video>, keep broad for reliability
    );
  } catch {
    return false;
  }
}

// Scan current tabs and register YT ones
async function bootstrapScan() {
  const tabs = await chrome.tabs.query({});
  for (const t of tabs) {
    if (isYouTubeVideoUrl(t.url)) {
      ytTabs.add(t.id);
      await ensureContentScript(t.id);
    }
  }
}

// Core logic: apply rules based on focus/active tab
async function applyAutoPauseLogic(reason = "unknown") {
  if (!settings.enabled) return;

  // Active tab
  const [activeTab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  // Find focused window
  const focusedWin = await chrome.windows
    .getLastFocused({ populate: false })
    .catch(() => null);

  const chromeFocused = focusedWin && focusedWin.focused;

  if (settings.pauseOnWindowBlur && !chromeFocused) {
    // Chrome lost focus (e.g., switched to VS Code) -> pause all YT
    for (const id of ytTabs) pauseTab(id);
    return;
  }

  if (!activeTab) return;

  const activeIsYT = isYouTubeVideoUrl(activeTab.url);

  if (settings.pauseOnTabSwitch) {
    if (activeIsYT) {
      // Resume only the active YT tab (if we paused it earlier)
      if (ytTabs.has(activeTab.id)) resumeIfWasPlaying(activeTab.id);
      // Pause other YT tabs (avoid multiple audios)
      for (const id of ytTabs) {
        if (id !== activeTab.id) pauseTab(id);
      }
    } else {
      // Not on YT -> pause all YT tabs
      for (const id of ytTabs) pauseTab(id);
    }
  }
}

// EVENTS
chrome.runtime.onInstalled.addListener(async () => {
  await loadSettings();
  await bootstrapScan();
});

chrome.runtime.onStartup.addListener(async () => {
  await loadSettings();
  await bootstrapScan();
});

// Track tab activation (switching tabs)
chrome.tabs.onActivated.addListener(() => {
  applyAutoPauseLogic("tab-activated");
});

// Track window focus change (switching out of Chrome)
chrome.windows.onFocusChanged.addListener(() => {
  applyAutoPauseLogic("window-focus-changed");
});

// Track URL changes/new tabs -> register YT tabs & inject
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === "loading" || changeInfo.url) {
    if (isYouTubeVideoUrl(changeInfo.url || tab.url)) {
      ytTabs.add(tabId);
      await ensureContentScript(tabId);
    } else {
      ytTabs.delete(tabId);
    }
  }
});

// Clean up on tab removal
chrome.tabs.onRemoved.addListener((tabId) => {
  ytTabs.delete(tabId);
});

// Receive status pings (optional, for future)
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "GET_SETTINGS") {
    sendResponse({ settings });
    return true;
  }
  if (msg?.type === "SET_SETTINGS") {
    settings = { ...settings, ...(msg.payload || {}) };
    saveSettings();
    applyAutoPauseLogic("settings-changed");
    sendResponse({ ok: true, settings });
    return true;
  }
});

// Keyboard shortcut toggle
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "toggle-extension-enabled") {
    settings.enabled = !settings.enabled;
    await saveSettings();
    if (!settings.enabled) {
      // If turning off, do nothing further
      return;
    }
    applyAutoPauseLogic("shortcut-toggle");
  }
});
