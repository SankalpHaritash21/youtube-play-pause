function getSettings() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (res) =>
      resolve(res?.settings)
    );
  });
}

function setSettings(patch) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: "SET_SETTINGS", payload: patch },
      (res) => resolve(res?.settings)
    );
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const enabled = document.getElementById("enabled");
  const pauseOnWindowBlur = document.getElementById("pauseOnWindowBlur");
  const pauseOnTabSwitch = document.getElementById("pauseOnTabSwitch");
  const openOptions = document.getElementById("openOptions");

  const s = await getSettings();
  if (s) {
    enabled.checked = !!s.enabled;
    pauseOnWindowBlur.checked = !!s.pauseOnWindowBlur;
    pauseOnTabSwitch.checked = !!s.pauseOnTabSwitch;
  }

  // // 🔑 control disabling of sub-options
  // function updateSubOptionsState() {
  //   const on = enabled.checked;
  //   pauseOnWindowBlur.disabled = !on;
  //   pauseOnTabSwitch.disabled = !on;
  // }

  // updateSubOptionsState();

  enabled.addEventListener("change", () =>
    setSettings({ enabled: enabled.checked })
  );

  pauseOnWindowBlur.addEventListener("change", () =>
    setSettings({ pauseOnWindowBlur: pauseOnWindowBlur.checked })
  );

  pauseOnTabSwitch.addEventListener("change", () =>
    setSettings({ pauseOnTabSwitch: pauseOnTabSwitch.checked })
  );

  openOptions.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
});
