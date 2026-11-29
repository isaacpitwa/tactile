// Platform tabs. Choosing a platform in one tab group switches every group on the page, and is remembered.
(() => {
  const KEY = "tactile:platform";
  const groups = [...document.querySelectorAll(".tabs")];
  const select = (platform, persist) => {
    for (const group of groups) {
      const tab = group.querySelector(`[role="tab"][data-platform="${platform}"]`);
      if (!tab) continue;
      for (const t of group.querySelectorAll('[role="tab"]')) {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        group.querySelector(`#${t.getAttribute("aria-controls")}`).hidden = !on;
      }
    }
    if (persist) {
      try { localStorage.setItem(KEY, platform); } catch { /* storage unavailable */ }
    }
  };
  for (const group of groups) {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    group.addEventListener("click", (e) => {
      const tab = e.target.closest('[role="tab"]');
      if (tab) select(tab.dataset.platform, true);
    });
    group.addEventListener("keydown", (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0 || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      select(next.dataset.platform, true);
      next.focus();
    });
  }
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage unavailable */ }
  if (saved) select(saved, false);
})();
