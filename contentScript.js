(function () {
  let wasPlayingBeforePause = false;
  let lastUserActionPause = false; // if user paused manually, we won't auto-resume

  function getVideos() {
    const vids = Array.from(document.querySelectorAll("video"));
    if (vids.length) return vids;
    return [];
  }

  function isActuallyPlaying(v) {
    return !!(v && !v.paused && !v.ended && v.readyState > 2);
  }

  function anyPlaying() {
    return getVideos().some(isActuallyPlaying);
  }

  function pauseAll() {
    const vids = getVideos();
    let anyonePlaying = false;
    for (const v of vids) {
      if (isActuallyPlaying(v)) {
        anyonePlaying = true;
      }
    }
    if (anyonePlaying) {
      wasPlayingBeforePause = true;
    } else {
      wasPlayingBeforePause = false;
    }
    for (const v of vids) {
      try {
        v.pause();
      } catch {}
    }
  }

  function resumeIfWasPlaying() {
    if (!wasPlayingBeforePause) return;
    const vids = getVideos();
    // If user manually paused after we paused, skip resume
    if (lastUserActionPause) return;

    for (const v of vids) {
      try {
        v.play().catch(() => {});
      } catch {}
    }
    // After attempt, assume resumed; reset memory
    wasPlayingBeforePause = false;
  }

  // Track user's explicit pause/play actions to respect intent
  function hookUserIntent() {
    const root = document;
    root.addEventListener(
      "pause",
      (e) => {
        if (e.target && e.target.tagName === "VIDEO") {
          // If user pauses while visible/active, mark as user intent
          if (document.visibilityState === "visible") {
            lastUserActionPause = true;
            // Also clear wasPlaying so we don't auto-resume wrongly
            wasPlayingBeforePause = false;
            setTimeout(() => (lastUserActionPause = false), 3000); // intent decays
          }
        }
      },
      true
    );

    root.addEventListener(
      "play",
      (e) => {
        if (e.target && e.target.tagName === "VIDEO") {
          lastUserActionPause = false;
        }
      },
      true
    );
  }

  hookUserIntent();

  // Listen to background commands
  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg || !msg.type) return;
    if (msg.type === "PAUSE") {
      pauseAll();
    } else if (msg.type === "RESUME_IF_WAS_PLAYING") {
      resumeIfWasPlaying();
    }
  });

  // In case YouTube swaps video elements (SPA nav), observe DOM and keep hooks alive
  const obs = new MutationObserver(() => {
    // Touch videos so autoplay policies don't break resume later
    getVideos();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
})();
