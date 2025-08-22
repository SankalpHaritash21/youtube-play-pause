const DEFAULTS = {
  enabled: true,
  pauseOnWindowBlur: true,
  pauseOnTabSwitch: true
};

async function load() {
  const res = await chrome.storage.local.get({ appSettings: DEFAULTS });
  return res.appSettings || DEFAULTS;
}

async function save(settings) {
  await chrome.storage.local.set({ appSettings: settings });
  // also notify background
  await new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "SET_SETTINGS", payload: settings }, () => resolve());
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const enabled = document.getElementById("enabled");
  const pauseOnWindowBlur = document.getElementById("pauseOnWindowBlur");
  const pauseOnTabSwitch = document.getElementById("pauseOnTabSwitch");

  const s = await load();
  enabled.checked = s.enabled;
  pauseOnWindowBlur.checked = s.pauseOnWindowBlur;
  pauseOnTabSwitch.checked = s.pauseOnTabSwitch;

  function update() {
    const next = {
      enabled: enabled.checked,
      pauseOnWindowBlur: pauseOnWindowBlur.checked,
      pauseOnTabSwitch: pauseOnTabSwitch.checked
    };
    save(next);
  }

  enabled.addEventListener("change", update);
  pauseOnWindowBlur.addEventListener("change", update);
  pauseOnTabSwitch.addEventListener("change", update);
});
